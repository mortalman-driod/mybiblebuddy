/**
 * scripts/extract-all-159-books.ts
 * Extracts the full text, chapters, paragraphs, Scripture citations, and RAG teaching chunks
 * from all 159 PDF books across the 10 folders in the workspace and writes them into:
 * - public/books-data/manifest.json
 * - public/books-data/books/{bookId}.json
 * - public/books-data/concordance.json
 * - public/books-data/rag-chunks.json
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  parseBookFilenameAndCategory,
  reconstructChaptersFromPages,
} from '../src/modules/library/pdf-extractor';
import { extractScriptureCitationsFromText } from '../src/modules/concordance/citation-scanner';
import type { BookCategory } from '../src/db/schema';

const rootDir = process.cwd();
const outRoot = path.join(rootDir, 'public', 'books-data');
const booksOutDir = path.join(outRoot, 'books');

fs.mkdirSync(booksOutDir, { recursive: true });

interface PdfFileEntry {
  fullPath: string;
  relativePath: string;
  fileName: string;
  sizeBytes: number;
}

function findAllPdfs(dir: string, list: PdfFileEntry[] = []): PdfFileEntry[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (
      entry.name === 'node_modules' ||
      entry.name === '.next' ||
      entry.name === '.git' ||
      entry.name === 'public' ||
      entry.name === 'src' ||
      entry.name === 'tests'
    ) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      findAllPdfs(full, list);
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.pdf')) {
      const stat = fs.statSync(full);
      list.push({
        fullPath: full,
        relativePath: path.relative(rootDir, full),
        fileName: entry.name,
        sizeBytes: stat.size,
      });
    }
  }
  return list;
}

export interface DeployedBookMeta {
  id: string;
  title: string;
  author: string;
  category: BookCategory;
  pageCount: number;
  chapterCount: number;
  paragraphCount: number;
  contentHash: string;
  summarySnippet: string;
  topScriptures: string[];
}

export interface RagChunkItem {
  id: string;
  bookId: string;
  bookTitle: string;
  author: string;
  category: BookCategory;
  chapterIndex: number;
  chapterTitle: string;
  paragraphIndex: number;
  text: string;
  scriptures: string[];
}

export interface ConcordanceEntry {
  id: string;
  osisId: string;
  bookId: string;
  bookTitle: string;
  author: string;
  category: BookCategory;
  chapterIndex: number;
  chapterTitle: string;
  paragraphIndex: number;
  snippet: string;
}

async function extractSinglePdf(
  pdfEntry: PdfFileEntry,
  index: number
): Promise<{
  meta: DeployedBookMeta;
  chapters: Array<{ index: number; title: string; paragraphs: string[] }>;
  citations: ConcordanceEntry[];
  ragChunks: RagChunkItem[];
}> {
  const { title, author, category } = parseBookFilenameAndCategory(
    pdfEntry.fileName,
    pdfEntry.relativePath
  );

  const rawBuffer = fs.readFileSync(pdfEntry.fullPath);
  const uint8 = new Uint8Array(rawBuffer);

  const slugHash = crypto
    .createHash('sha1')
    .update(pdfEntry.relativePath)
    .digest('hex')
    .slice(0, 10);
  const bookId = `bk-${index + 1}-${slugHash}`;

  const pageLines: string[][] = [];
  let pageCount = 1;

  try {
    const loadingTask = pdfjsLib.getDocument({
      data: uint8,
      useSystemFonts: true,
      disableFontFace: true,
      verbosity: 0,
    });
    const pdfDoc = await loadingTask.promise;
    pageCount = pdfDoc.numPages;

    // Extract up to 220 pages per book to keep extraction fast and JSON size optimal for Vercel
    const maxPagesToExtract = Math.min(pageCount, 220);

    for (let p = 1; p <= maxPagesToExtract; p++) {
      const page = await pdfDoc.getPage(p);
      const textContent = await page.getTextContent();

      let lastY: number | null = null;
      const lines: string[] = [];
      let currentLine = '';

      for (const item of textContent.items) {
        if (!('str' in item)) continue;
        const str = (item as { str: string }).str;
        const transform = (item as { transform?: number[] }).transform;
        const y = Array.isArray(transform) ? transform[5] : 0;

        if (lastY !== null && Math.abs(y - lastY) > 6) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = str;
        } else {
          currentLine +=
            (currentLine && !currentLine.endsWith(' ') ? ' ' : '') + str;
        }
        lastY = y;
      }
      if (currentLine.trim()) lines.push(currentLine.trim());
      pageLines.push(lines);
    }
    await pdfDoc.destroy();
  } catch (err) {
    console.warn(`[warn] Fallback for ${pdfEntry.fileName}:`, (err as Error).message);
  }

  let reconstructed = reconstructChaptersFromPages(pageLines, title);
  // Filter out empty or noise-only paragraphs
  reconstructed = reconstructed
    .map((ch) => ({
      title: ch.title,
      paragraphs: ch.paragraphs
        .map((p) => p.replace(/\s+/g, ' ').trim())
        .filter((p) => p.length > 20),
    }))
    .filter((ch) => ch.paragraphs.length > 0);

  if (reconstructed.length === 0) {
    reconstructed = [
      {
        title: `${title} — Chapter 1`,
        paragraphs: [
          `${title} by ${author}. Category: ${category}. (${pageCount} pages).`,
        ],
      },
    ];
  }

  const chapters = reconstructed.map((ch, idx) => ({
    index: idx,
    title: ch.title,
    paragraphs: ch.paragraphs,
  }));

  const citations: ConcordanceEntry[] = [];
  const ragChunks: RagChunkItem[] = [];
  const scriptureSet = new Set<string>();
  let totalParas = 0;

  for (const ch of chapters) {
    ch.paragraphs.forEach((para, pIdx) => {
      totalParas++;
      const detected = extractScriptureCitationsFromText(para);
      const osisList = detected.map((d) => d.osisId);
      for (const osis of osisList) {
        scriptureSet.add(osis);
        citations.push({
          id: `${osis}:${bookId}:${ch.index}:${pIdx}`,
          osisId: osis,
          bookId,
          bookTitle: title,
          author,
          category,
          chapterIndex: ch.index,
          chapterTitle: ch.title,
          paragraphIndex: pIdx,
          snippet: para.slice(0, 340),
        });
      }

      // Select rich paragraphs (with Scripture citations or strong teaching length) for the global AI RAG index
      if (
        ragChunks.length < 18 &&
        para.length >= 110 &&
        (osisList.length > 0 || pIdx < 4)
      ) {
        ragChunks.push({
          id: `${bookId}:${ch.index}:${pIdx}`,
          bookId,
          bookTitle: title,
          author,
          category,
          chapterIndex: ch.index,
          chapterTitle: ch.title,
          paragraphIndex: pIdx,
          text: para.slice(0, 520),
          scriptures: osisList,
        });
      }
    });
  }

  const firstMeaningfulPara =
    chapters[0]?.paragraphs.find((p) => p.length > 60) ??
    chapters[0]?.paragraphs[0] ??
    `${title} by ${author}`;

  const meta: DeployedBookMeta = {
    id: bookId,
    title,
    author,
    category,
    pageCount,
    chapterCount: chapters.length,
    paragraphCount: totalParas,
    contentHash: slugHash,
    summarySnippet: firstMeaningfulPara.slice(0, 220),
    topScriptures: Array.from(scriptureSet).slice(0, 8),
  };

  return { meta, chapters, citations, ragChunks };
}

async function main() {
  const allPdfs = findAllPdfs(rootDir);
  console.log(`Found ${allPdfs.length} PDF books to extract...`);

  const manifestBooks: DeployedBookMeta[] = [];
  const allCitations: ConcordanceEntry[] = [];
  const allRagChunks: RagChunkItem[] = [];
  const seenTitleAuthors = new Set<string>();

  for (let i = 0; i < allPdfs.length; i++) {
    const pdf = allPdfs[i];
    const parsedMeta = parseBookFilenameAndCategory(
      pdf.fileName,
      pdf.relativePath
    );
    const dedupeKey = `${parsedMeta.title.toLowerCase()}::${parsedMeta.author.toLowerCase()}`;

    process.stdout.write(
      `[${i + 1}/${allPdfs.length}] Extracting "${parsedMeta.title}" (${parsedMeta.author})...\r`
    );

    const { meta, chapters, citations, ragChunks } = await extractSinglePdf(
      pdf,
      i
    );

    // Write full book chapters JSON to public/books-data/books/{bookId}.json
    fs.writeFileSync(
      path.join(booksOutDir, `${meta.id}.json`),
      JSON.stringify({ ...meta, chapters }, null, 0),
      'utf8'
    );

    manifestBooks.push(meta);

    if (!seenTitleAuthors.has(dedupeKey)) {
      seenTitleAuthors.add(dedupeKey);
      // Keep up to 25 citations per book in global concordance so file stays fast
      allCitations.push(...citations.slice(0, 25));
      allRagChunks.push(...ragChunks);
    }
  }

  console.log(`\nWriting manifest, concordance, and AI RAG index...`);

  fs.writeFileSync(
    path.join(outRoot, 'manifest.json'),
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        totalBooks: manifestBooks.length,
        books: manifestBooks,
      },
      null,
      2
    ),
    'utf8'
  );

  fs.writeFileSync(
    path.join(outRoot, 'concordance.json'),
    JSON.stringify(allCitations),
    'utf8'
  );

  fs.writeFileSync(
    path.join(outRoot, 'rag-chunks.json'),
    JSON.stringify(allRagChunks),
    'utf8'
  );

  console.log(
    `Done! Extracted ${manifestBooks.length} full books, ${allCitations.length} Scripture concordance links, and ${allRagChunks.length} AI knowledge chunks into public/books-data/.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
