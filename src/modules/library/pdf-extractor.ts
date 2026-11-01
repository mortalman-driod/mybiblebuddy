import {
  db,
  type Book,
  type BookCategory,
  type ChapterText,
  type ScriptureCitation,
} from '@/db/schema';
import { extractScriptureCitationsFromText } from '@/modules/concordance/citation-scanner';

const KNOWN_AUTHORS = [
  'Kenneth E. Hagin',
  'Kenneth Hagin',
  'Kenneth Copeland',
  'Andrew Wommack',
  'Roberts Liardon',
  'Reinhard Bonnke',
  'Oral Roberts',
  'Joyce Meyer',
  'Watchman Nee',
  'T.L. Osborn',
  'T. L. Osborn',
  'Chris Oyakhilome',
  'Derek Prince',
  'John G. Lake',
  'John G Lake',
  'Smith Wigglesworth',
  'Dag Heward-Mills',
  'David O. Oyedepo',
  'David Oyedepo',
  'Myles Munroe',
  'Benny Hinn',
  'Zac Poonen',
  'Kathryn Kuhlman',
  'A.W. Tozer',
  'Tim LaHaye',
  'Max Lucado',
  'Stormie Omartian',
  'Charles and Frances Hunter',
  'Charles Hunter',
  'Benson Idahosa',
  'Yonggi Cho',
  'Billy Graham',
  'Dietrich Bonhoeffer',
  'Beth Moore',
  'Morris Cerullo',
  'Colin Urquhart',
  'Mike Murdock',
  'Bill Hamon',
  'Arthur Wallis',
  'Jim Cymbala',
  'E. A. Adeboye',
  'Mark Driscoll',
  'Joshua Harris',
];

/**
 * Cleans raw PDF filenames from the workspace (removing "(Naijasermons.com.ng)", "%20",
 * underscores, and extension) and extracts clean Title, Author, and Category.
 */
export function parseBookFilenameAndCategory(
  rawFileName: string,
  relativePath = ''
): {
  title: string;
  author: string;
  category: BookCategory;
} {
  const decoded = decodeURIComponent(rawFileName.replace(/\+/g, ' '))
    .replace(/\.pdf$/i, '')
    .replace(/\s*\(Naijasermons\.com\.ng\)\s*/gi, '')
    .replace(/^\[([^\]]+)\]\s*/, '$1 - ')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  let detectedAuthor = '';
  let cleanTitle = decoded;

  for (const author of KNOWN_AUTHORS) {
    const idx = decoded.toLowerCase().indexOf(author.toLowerCase());
    if (idx !== -1) {
      detectedAuthor = author
        .replace('John G Lake', 'John G. Lake')
        .replace('T. L. Osborn', 'T.L. Osborn')
        .replace('Kenneth Hagin', 'Kenneth E. Hagin');
      cleanTitle = decoded
        .replace(new RegExp(`\\bby\\s+${author}`, 'i'), '')
        .replace(new RegExp(author, 'i'), '')
        .replace(/^[\s\-–—_]+|[\s\-–—_]+$/g, '')
        .trim();
      break;
    }
  }

  if (!detectedAuthor && decoded.includes(' - ')) {
    const parts = decoded.split(' - ').map((s) => s.trim());
    if (parts.length >= 2) {
      cleanTitle = parts[0];
      detectedAuthor = parts[parts.length - 1];
    }
  }

  const pathUpper = (relativePath + ' ' + rawFileName).toUpperCase();
  let category: BookCategory = 'other';
  if (pathUpper.includes('HOLY SPIRIT') || pathUpper.includes('TONGUES')) {
    category = 'holy-spirit';
  } else if (pathUpper.includes('FAITH')) {
    category = 'faith';
  } else if (
    pathUpper.includes('BIBLE CHARACTER') ||
    pathUpper.includes('COMMENTARY') ||
    pathUpper.includes('REVELATION')
  ) {
    category = 'bible-commentary';
  } else if (pathUpper.includes('HEALING') || pathUpper.includes('HEALTH')) {
    category = 'healing';
  } else if (pathUpper.includes('GENERALS') || pathUpper.includes('REVIVAL')) {
    category = 'gods-generals';
  } else if (pathUpper.includes('EVANGELISM') || pathUpper.includes('SOUL')) {
    category = 'evangelism';
  } else if (pathUpper.includes('HEARING FROM GOD') || pathUpper.includes('WILL')) {
    category = 'hearing-from-god';
  } else if (pathUpper.includes('ADDICTION') || pathUpper.includes('HABIT')) {
    category = 'addiction';
  } else if (pathUpper.includes('TEMPERAMENT') || pathUpper.includes('EMOTION')) {
    category = 'character-emotions';
  } else if (pathUpper.includes('DISCIPLESHIP') || pathUpper.includes('DISCIPLE')) {
    category = 'discipleship';
  }

  return {
    title: cleanTitle || decoded,
    author: detectedAuthor || 'Ministry Classic',
    category,
  };
}

/**
 * Pure function that reconstructs clean paragraphs and chapters from raw page lines,
 * joining hyphenated line-wraps and removing repeating headers/footers.
 */
export function reconstructChaptersFromPages(
  pageLines: string[][],
  bookTitle: string
): Array<{ title: string; paragraphs: string[] }> {
  // Detect lines that repeat at top/bottom of >35% of pages (headers/footers/page numbers)
  const edgeCounts = new Map<string, number>();
  for (const lines of pageLines) {
    if (lines.length === 0) continue;
    const first = lines[0].trim();
    const last = lines[lines.length - 1].trim();
    if (first) edgeCounts.set(first, (edgeCounts.get(first) ?? 0) + 1);
    if (last && last !== first) edgeCounts.set(last, (edgeCounts.get(last) ?? 0) + 1);
  }

  const repeatThreshold = Math.max(3, Math.floor(pageLines.length * 0.35));
  const isHeaderOrFooter = (line: string): boolean => {
    const trimmed = line.trim();
    if (/^(?:page\s*)?\d+\s*$/i.test(trimmed)) return true;
    if ((edgeCounts.get(trimmed) ?? 0) >= repeatThreshold) return true;
    return false;
  };

  const allParagraphs: string[] = [];
  for (const lines of pageLines) {
    const filtered = lines.filter((l, idx) => {
      if (idx === 0 || idx === lines.length - 1) {
        return !isHeaderOrFooter(l);
      }
      return true;
    });

    const lineHeadingRegex =
      /^(?:CHAPTER\s+\d+|Chapter\s+\d+|\d+\s+[A-Z][A-Za-z\s—–-]{3,60}|[A-Z][A-Z\s,'-]{5,50})$/;

    let currentPara = '';
    for (const rawLine of filtered) {
      const line = rawLine.trim();
      if (!line) {
        if (currentPara) {
          allParagraphs.push(currentPara.trim());
          currentPara = '';
        }
        continue;
      }

      if (line.length < 75 && lineHeadingRegex.test(line)) {
        if (currentPara) {
          allParagraphs.push(currentPara.trim());
          currentPara = '';
        }
        allParagraphs.push(line);
        continue;
      }

      if (!currentPara) {
        currentPara = line;
      } else if (/[a-zA-Z]-$/.test(currentPara) && /^[a-z]/.test(line)) {
        // Rejoin hyphenated word across line break
        currentPara = currentPara.slice(0, -1) + line;
      } else {
        currentPara += ' ' + line;
      }

      // If line ends with terminal punctuation and is reasonably long, break paragraph
      if (/[.!?]["'”’)]?$/.test(line) && currentPara.length > 260) {
        allParagraphs.push(currentPara.trim());
        currentPara = '';
      }
    }

    if (currentPara.trim()) {
      allParagraphs.push(currentPara.trim());
    }
  }

  // Group paragraphs into chapters by detecting heading patterns
  const chapters: Array<{ title: string; paragraphs: string[] }> = [];
  let currentChapter: { title: string; paragraphs: string[] } = {
    title: 'Chapter 1 — Introduction',
    paragraphs: [],
  };

  const headingRegex =
    /^(?:CHAPTER\s+\d+|Chapter\s+\d+|\d+\s+[A-Z][A-Za-z\s—–-]{3,60}|[A-Z][A-Z\s,'-]{5,50})$/;

  for (const para of allParagraphs) {
    if (para.length < 75 && headingRegex.test(para.trim())) {
      if (currentChapter.paragraphs.length > 0) {
        chapters.push(currentChapter);
      }
      currentChapter = {
        title: para.trim(),
        paragraphs: [],
      };
    } else {
      currentChapter.paragraphs.push(para);
      // Keep chapters readable if no explicit headings exist (~25 paragraphs per section)
      if (currentChapter.paragraphs.length >= 28 && chapters.length < 30) {
        chapters.push(currentChapter);
        currentChapter = {
          title: `${bookTitle} — Section ${chapters.length + 1}`,
          paragraphs: [],
        };
      }
    }
  }

  if (currentChapter.paragraphs.length > 0) {
    chapters.push(currentChapter);
  }

  if (chapters.length === 0) {
    chapters.push({
      title: bookTitle,
      paragraphs: ['No extractable text found in this document.'],
    });
  }

  return chapters;
}

export async function computeContentHash(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 32);
  }
  // Fallback hash
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv-${(h >>> 0).toString(16)}`;
}

/**
 * Extracts text from a user-selected PDF file on-device using pdfjs-dist,
 * saves the Book, ChapterText, and Reverse Scripture Concordance citations in Dexie.
 */
export async function importPdfFileToDexie(
  file: File,
  options?: {
    keepOriginalPdf?: boolean;
    onProgress?: (page: number, totalPages: number) => void;
  }
): Promise<Book> {
  const relativePath =
    (file as File & { webkitRelativePath?: string }).webkitRelativePath || '';
  const { title, author, category } = parseBookFilenameAndCategory(
    file.name,
    relativePath
  );

  const arrayBuffer = await file.arrayBuffer();
  const pdfjs = await import('pdfjs-dist');

  if (typeof window !== 'undefined' && pdfjs.GlobalWorkerOptions) {
    pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;
  }

  const loadingTask = pdfjs.getDocument({ data: arrayBuffer.slice(0) });
  const pdfDoc = await loadingTask.promise;
  const numPages = pdfDoc.numPages;

  const pageLines: string[][] = [];

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    options?.onProgress?.(pageNum, numPages);
    const page = await pdfDoc.getPage(pageNum);
    const textContent = await page.getTextContent();

    let lastY: number | null = null;
    const lines: string[] = [];
    let currentLine = '';

    for (const item of textContent.items) {
      if (!('str' in item)) continue;
      const y = Array.isArray(item.transform) ? (item.transform[5] as number) : 0;
      if (lastY !== null && Math.abs(y - lastY) > 6) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = item.str;
      } else {
        currentLine += (currentLine && !currentLine.endsWith(' ') ? ' ' : '') + item.str;
      }
      lastY = y;
    }
    if (currentLine.trim()) lines.push(currentLine.trim());
    pageLines.push(lines);
  }

  const chapters = reconstructChaptersFromPages(pageLines, title);
  const fullTextSample = chapters
    .map((c) => c.paragraphs.join(' '))
    .join('\n')
    .slice(0, 20000);
  const contentHash = await computeContentHash(`${title}:${author}:${fullTextSample}`);
  const bookId = `book-${contentHash.slice(0, 16)}`;

  const now = Date.now();
  const bookRecord: Book = {
    id: bookId,
    title,
    author,
    category,
    language: 'en',
    pageCount: numPages,
    chapterCount: chapters.length,
    ocr: false,
    hasOriginalPdf: Boolean(options?.keepOriginalPdf),
    contentHash,
    storageBytes: fullTextSample.length * 2 + (options?.keepOriginalPdf ? file.size : 0),
    createdAt: now,
    updatedAt: now,
  };

  const chapterRecords: ChapterText[] = chapters.map((ch, idx) => ({
    id: `${bookId}:${idx}`,
    bookId,
    index: idx,
    title: ch.title,
    paragraphs: ch.paragraphs,
  }));

  // Extract Reverse Scripture Concordance citations across all paragraphs
  const citations: ScriptureCitation[] = [];
  chapters.forEach((ch, chIdx) => {
    ch.paragraphs.forEach((para, pIdx) => {
      const detected = extractScriptureCitationsFromText(para);
      for (const hit of detected) {
        citations.push({
          id: `${hit.osisId}:${bookId}:${chIdx}:${pIdx}`,
          osisId: hit.osisId,
          bookId,
          bookTitle: title,
          author,
          category,
          chapterIndex: chIdx,
          chapterTitle: ch.title,
          paragraphIndex: pIdx,
          snippet: para.slice(0, 360),
        });
      }
    });
  });

  await db.transaction(
    'rw',
    [db.books, db.chapterText, db.scriptureCitations, db.bookFiles],
    async () => {
      await db.books.put(bookRecord);
      await db.chapterText.bulkPut(chapterRecords);
      if (citations.length > 0) {
        await db.scriptureCitations.bulkPut(citations);
      }
      if (options?.keepOriginalPdf) {
        await db.bookFiles.put({
          bookId,
          pdfBuffer: arrayBuffer,
          sizeBytes: file.size,
          createdAt: now,
        });
      }
    }
  );

  return bookRecord;
}
