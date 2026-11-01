/**
 * scripts/sync-from-markdown-books.mjs
 * Synchronizes all 159 Markdown (.md) books from the `books/` folder into:
 * - public/books-data/manifest.json
 * - public/books-data/books/{bookId}.json
 * - public/books-data/rag-chunks.json
 * - public/books-data/concordance.json
 *
 * Also strips Markdown asterisks (** / *), HTML page comments (<!-- PDF page N -->),
 * copyright/Smashwords headers, and Table of Contents underscore/dot-leader blocks.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const rootDir = process.cwd();
const mdBooksRoot = path.join(rootDir, 'books');
const outRoot = path.join(rootDir, 'public', 'books-data');
const booksOutDir = path.join(outRoot, 'books');

fs.mkdirSync(booksOutDir, { recursive: true });

function findAllMdFiles(dir, list = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      findAllMdFiles(full, list);
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
      list.push({
        fullPath: full,
        relativePath: path.relative(mdBooksRoot, full),
        fileName: entry.name,
      });
    }
  }
  return list;
}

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

const MANUAL_OVERRIDES = {
  1: { title: 'All About Fornication', author: 'Dag Heward-Mills' },
  5: { title: 'Porn-Again Christian: A Frank Discussion', author: 'Mark Driscoll' },
  8: { title: 'Sex Is Not the Problem (Lust Is)', author: 'Joshua Harris' },
  10: { title: 'The Life & Ministry of the Apostle Paul', author: 'Ministry Study Guide' },
  12: { title: 'David: Developing a Heart for God', author: 'Jack Kuhatschek' },
  14: { title: 'Every Day with Jesus', author: 'Selwyn Hughes' },
  21: { title: 'Lessons From The Christmas Story', author: 'Andrew Wommack' },
  36: { title: 'Straight Talk: Overcoming Emotional Battles', author: 'Joyce Meyer' },
  38: { title: '40 Days to a Joy-Filled Life', author: 'Tommy Newberry' },
  40: { title: 'The Beloved Disciple', author: 'Beth Moore' },
  42: { title: 'Evangelism by Fire', author: 'Reinhard Bonnke' },
  48: { title: 'A Living Faith', author: 'Kenneth E. Hagin' },
  49: { title: 'A New Threshold', author: 'Andrew Wommack' },
  50: { title: 'Living in the Balance of Grace and Faith', author: 'Andrew Wommack' },
  55: { title: 'The Faith of Our Fathers', author: 'A.W. Tozer' },
  63: { title: 'Exceedingly Growing Faith', author: 'Kenneth E. Hagin' },
  64: { title: 'Feeding Your Faith', author: 'Kenneth E. Hagin' },
  69: { title: 'Mountain-Moving Faith', author: 'Kenneth E. Hagin' },
  70: { title: 'Now Faith Is', author: 'Kenneth E. Hagin' },
  74: { title: 'God’s Generals: Why They Succeeded and Why Some Failed (Vol. 1)', author: 'Roberts Liardon' },
  76: { title: 'God’s Generals: The Healing Evangelists', author: 'Roberts Liardon' },
  77: { title: 'God’s Generals: The Martyrs', author: 'Roberts Liardon' },
  78: { title: 'God’s Generals: The Missionaries', author: 'Roberts Liardon' },
  79: { title: 'God’s Generals: The Revivalists', author: 'Roberts Liardon' },
  81: { title: 'God’s Generals: The Martyrs (Study Edition)', author: 'Roberts Liardon' },
  82: { title: 'God’s Generals: The Roaring Reformers', author: 'Roberts Liardon' },
  83: { title: 'God’s Generals: Why They Succeeded and Why Some Failed', author: 'Roberts Liardon' },
  88: { title: 'Christ the Healer', author: 'F.F. Bosworth' },
  89: { title: 'Handbook For Healing', author: 'Charles & Frances Hunter' },
  92: { title: 'Healing the Sick', author: 'T.L. Osborn' },
  98: { title: 'Lord, I Want To Be Whole', author: 'Stormie Omartian' },
  99: { title: '23 Minutes in Hell', author: 'Bill Wiese' },
  101: { title: 'You Can Have What You Say', author: 'Kenneth E. Hagin' },
  107: { title: 'How You Can Be Led By The Spirit of God', author: 'Kenneth E. Hagin' },
  113: { title: 'Good Morning, Holy Spirit', author: 'Benny Hinn' },
  115: { title: '7 Vital Steps to Receiving the Holy Spirit', author: 'Kenneth E. Hagin' },
  117: { title: 'The Fruits of the Spirit', author: 'Pastor E.A. Adeboye' },
  119: { title: 'Heirs Together of the Grace of Life', author: 'Watchman Nee' },
  120: { title: 'The Holy Spirit, My Senior Partner', author: 'David Yonggi Cho' },
  122: { title: 'The Baptism in the Holy Ghost', author: 'John G. Lake' },
  123: { title: 'The Holy Ghost Made Manifest', author: 'John G. Lake' },
  124: { title: 'filled with the Holy Spirit', author: 'Derek Prince' },
  125: { title: 'Follow the Cloud: Moving in the Power of the Holy Spirit', author: 'John G. Lake' },
  126: { title: 'The Bible Evidence of the Baptism of the Holy Spirit', author: 'Kenneth E. Hagin' },
  127: { title: 'Help! Try Praying in Tongues', author: 'Kenneth E. Hagin' },
  128: { title: 'Why Tongues?', author: 'Kenneth E. Hagin' },
  133: { title: 'Living a Life of Fire', author: 'Reinhard Bonnke' },
  147: { title: 'The Most Important Person on Earth', author: 'Dr. Myles Munroe' },
  154: { title: 'Tongues: Beyond the Upper Room', author: 'Kenneth E. Hagin' },
};

function parseMeta(fileName, relativePath, bookNumber) {
  const rawBase = fileName
    .replace(/\.md$/i, '')
    .replace(/\s*\(Naijasermons\.com\.ng\)\s*/gi, '')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  let detectedAuthor = '';
  let cleanTitle = rawBase;

  for (const author of KNOWN_AUTHORS) {
    const idx = rawBase.toLowerCase().indexOf(author.toLowerCase());
    if (idx !== -1) {
      detectedAuthor = author
        .replace('John G Lake', 'John G. Lake')
        .replace('T. L. Osborn', 'T.L. Osborn')
        .replace('Kenneth Hagin', 'Kenneth E. Hagin');
      cleanTitle = rawBase
        .replace(new RegExp(`\\bby\\s+${author}`, 'i'), '')
        .replace(new RegExp(author, 'i'), '')
        .replace(/^[\s\-–—_]+|[\s\-–—_]+$/g, '')
        .trim();
      break;
    }
  }

  if (!detectedAuthor && rawBase.includes(' - ')) {
    const parts = rawBase.split(' - ').map((s) => s.trim());
    if (parts.length >= 2) {
      cleanTitle = parts[0];
      detectedAuthor = parts[parts.length - 1];
    }
  }

  if (MANUAL_OVERRIDES[bookNumber]) {
    cleanTitle = MANUAL_OVERRIDES[bookNumber].title;
    detectedAuthor = MANUAL_OVERRIDES[bookNumber].author;
  }

  const pathUpper = (relativePath + ' ' + fileName).toUpperCase();
  let category = 'other';
  if (pathUpper.includes('HOLY SPIRIT') || pathUpper.includes('TONGUES')) {
    category = 'holy-spirit';
  } else if (pathUpper.includes('FAITH')) {
    category = 'faith';
  } else if (
    pathUpper.includes('BIBLE CHARACTER') ||
    pathUpper.includes('COMMENTARY')
  ) {
    category = 'bible-commentary';
  } else if (pathUpper.includes('HEALING')) {
    category = 'healing';
  } else if (pathUpper.includes('GENERALS')) {
    category = 'gods-generals';
  } else if (pathUpper.includes('EVANGELISM') || pathUpper.includes('SOUL')) {
    category = 'evangelism';
  } else if (pathUpper.includes('HEARING FROM GOD') || pathUpper.includes('WILL')) {
    category = 'hearing-from-god';
  } else if (pathUpper.includes('ADDICTION')) {
    category = 'addiction';
  } else if (pathUpper.includes('TEMPERAMENT') || pathUpper.includes('EMOTION')) {
    category = 'character-emotions';
  } else if (pathUpper.includes('DISCIPLESHIP')) {
    category = 'discipleship';
  }

  return {
    title: cleanTitle || rawBase,
    author: detectedAuthor || 'Ministry Classic',
    category,
  };
}

function cleanTextLine(str) {
  return String(str || '')
    .replace(/\x03/g, "'")
    .replace(/\x04/g, '“')
    .replace(/\x05/g, '”')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, ' ')
    .replace(/\*\*+/g, '')
    .replace(/(^|\s)\*([^\s*][^*]*?)\*(?=\s|$|[.,!?;:])/g, '$1$2')
    .replace(/^#+\s*/, '')
    .replace(/^>\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const NOISE_OR_TOC_RE =
  /smashwords edition|copyright\s*©?|©\s*\d{4}|all rights reserved|no part of this publication may be reproduced|isbn[\s:-]*[\d-x]+|library of congress|printed in the united states|prior written permission|international copyright secured|used by permission|table of contents|^contents$|_{4,}|\.{4,}|e-?mail\s+.*@|www\.[a-z0-9.-]+\.[a-z]{2,}/i;

function isNoiseOrTocBlock(text, indexInBook) {
  if (!text || text.length < 3) return true;
  if (/^(?:page\s*)?\d+\s*$/i.test(text)) return true;
  if (/^[*_\-=•·\s]+$/.test(text)) return true;
  // Filter underscore or dot-leader TOC blocks anywhere in the book
  if (/_{3,}|\.{4,}/.test(text)) return true;
  if (
    /\bcontents\b/i.test(text) &&
    /\bchapter\s+1\b/i.test(text) &&
    /\bchapter\s+2\b/i.test(text)
  ) {
    return true;
  }
  if (indexInBook < 25 && NOISE_OR_TOC_RE.test(text) && text.length < 650) {
    return true;
  }
  return false;
}

function parseMdIntoChapters(mdContent, bookTitle) {
  const pageMatches = mdContent.match(/<!--\s*PDF page\s+\d+\s*-->/gi);
  const pageCount = pageMatches ? pageMatches.length : 1;

  // Remove HTML page comments and top # file heading
  const withoutComments = mdContent
    .replace(/^#\s+[^\n]+\n+/m, '')
    .replace(/<!--\s*PDF page\s+\d+\s*-->/gi, '\n');

  const rawBlocks = withoutComments
    .split(/\n\s*\n+/)
    .map((b) => cleanTextLine(b))
    .filter(Boolean);

  // Merge consecutive short lines into coherent paragraphs unless they are chapter headings
  const headingRegex =
    /^(?:CHAPTER\s+(?:\d+|[A-Z]+)|Chapter\s+(?:\d+|[A-Z]+)|PART\s+(?:ONE|TWO|THREE|FOUR|FIVE|SIX|I+|V+|\d+)|LESSON\s+\d+|Lesson\s+\d+|PREFACE|Preface|INTRODUCTION|Introduction|FOREWORD|Foreword)(?:\s*[:.—–-]\s*.{1,70})?$/;

  const stream = [];
  let currentPara = '';
  let blockIdx = 0;

  for (const block of rawBlocks) {
    if (isNoiseOrTocBlock(block, blockIdx)) {
      blockIdx++;
      continue;
    }
    blockIdx++;

    if (block.length < 85 && headingRegex.test(block)) {
      if (currentPara) {
        stream.push({ type: 'para', text: currentPara.trim() });
        currentPara = '';
      }
      stream.push({ type: 'heading', title: block });
      continue;
    }

    if (!currentPara) {
      currentPara = block;
    } else if (/[a-zA-Z]-$/.test(currentPara) && /^[a-z]/.test(block)) {
      currentPara = currentPara.slice(0, -1) + block;
    } else {
      currentPara += ' ' + block;
    }

    if (/[.!?]["'”’)]?$/.test(block) && currentPara.length >= 220) {
      stream.push({ type: 'para', text: currentPara.trim() });
      currentPara = '';
    }
  }

  if (currentPara.trim()) {
    stream.push({ type: 'para', text: currentPara.trim() });
  }

  const totalParasCount = stream.filter((x) => x.type === 'para').length;
  // Cap large books (like The Everyday Life Bible Commentary) to 1,500 paragraphs per JSON so browser loads in <30ms
  const maxParas = 1600;
  const targetParasPerChapter =
    totalParasCount > 600 ? 40 : totalParasCount > 250 ? 28 : 20;
  const minParasBeforeSplit = Math.min(10, Math.floor(totalParasCount / 3));

  const chapters = [];
  let currentTitle = 'Chapter 1';
  let currentParas = [];
  let keptParas = 0;

  for (const item of stream) {
    if (keptParas >= maxParas) break;
    if (item.type === 'heading') {
      if (currentParas.length >= minParasBeforeSplit) {
        chapters.push({ title: currentTitle, paragraphs: currentParas });
        currentTitle = item.title;
        currentParas = [];
      } else if (currentParas.length === 0) {
        currentTitle = item.title;
      } else {
        currentParas.push(item.title);
      }
    } else {
      currentParas.push(item.text);
      keptParas++;
      if (currentParas.length >= targetParasPerChapter) {
        chapters.push({ title: currentTitle, paragraphs: currentParas });
        currentTitle = `Chapter ${chapters.length + 1}`;
        currentParas = [];
      }
    }
  }

  if (currentParas.length > 0) {
    if (chapters.length > 0 && currentParas.length < 5 && totalParasCount > 15) {
      chapters[chapters.length - 1].paragraphs.push(...currentParas);
    } else {
      chapters.push({ title: currentTitle, paragraphs: currentParas });
    }
  }

  if (chapters.length === 0) {
    chapters.push({
      title: 'Chapter 1',
      paragraphs: [bookTitle],
    });
  }

  const normalizedChapters = chapters.map((ch, idx) => {
    let t = ch.title.replace(/\*\*+/g, '').trim();
    if (!/^(?:chapter|part|lesson|introduction|preface|foreword)/i.test(t)) {
      t = `Chapter ${idx + 1}: ${t}`;
    }
    return {
      index: idx,
      title: t,
      paragraphs: ch.paragraphs,
    };
  });

  return { pageCount, chapters: normalizedChapters };
}

async function main() {
  // Load existing manifest to preserve exact book IDs where possible
  const manifestPath = path.join(outRoot, 'manifest.json');
  const oldFilesInBooksDir = fs
    .readdirSync(booksOutDir)
    .filter((f) => f.endsWith('.json'));
  const existingIdByNumber = new Map();
  for (const f of oldFilesInBooksDir) {
    const m = f.match(/^bk-(\d+)-([a-f0-9]+)\.json$/);
    if (m) {
      existingIdByNumber.set(Number(m[1]), `bk-${m[1]}-${m[2]}`);
    }
  }

  // Known legacy IDs so no bookmarks or featured book links ever break
  const KNOWN_IDS = {
    1: 'bk-1-46158780be',
    2: 'bk-2-ba306ced6a',
    3: 'bk-3-4dabb09a6d',
    13: 'bk-13-12e20d0cd8',
    33: 'bk-33-bdd3a7a465',
    39: 'bk-39-b2e1b04354',
    47: 'bk-47-13899cecc0',
    50: 'bk-50-94a7c2c9bf',
    57: 'bk-57-a5938c5dfd',
    61: 'bk-61-126784f7e1',
    77: 'bk-77-c2ba946cbb',
    83: 'bk-83-3c7c927192',
    94: 'bk-94-4cca45a62f',
    100: 'bk-100-16c4023d06',
    107: 'bk-107-859e213b15',
    112: 'bk-112-0c3a906a47',
    113: 'bk-113-8514da266c',
    117: 'bk-117-7119045126',
    120: 'bk-120-8fb542de35',
  };

  const mdFiles = findAllMdFiles(mdBooksRoot);
  console.log(`Synchronizing ${mdFiles.length} Markdown (.md) books from books/...`);

  const manifestBooks = [];
  const allRagChunks = [];

  for (let i = 0; i < mdFiles.length; i++) {
    const bookNum = i + 1;
    const entry = mdFiles[i];
    const { title, author, category } = parseMeta(
      entry.fileName,
      entry.relativePath,
      bookNum
    );

    const fallbackHash = crypto
      .createHash('sha1')
      .update(entry.relativePath)
      .digest('hex')
      .slice(0, 10);
    const bookId =
      KNOWN_IDS[bookNum] ||
      existingIdByNumber.get(bookNum) ||
      `bk-${bookNum}-${fallbackHash}`;
    const contentHash = bookId.split('-').pop() || fallbackHash;

    const mdContent = fs.readFileSync(entry.fullPath, 'utf8');
    const { pageCount, chapters } = parseMdIntoChapters(mdContent, title);

    const totalParas = chapters.reduce(
      (sum, c) => sum + c.paragraphs.length,
      0
    );

    const summarySnippet = (
      chapters[0]?.paragraphs.find((p) => p.length > 60) ||
      chapters[0]?.paragraphs[0] ||
      `${title} by ${author}`
    ).slice(0, 220);

    const meta = {
      id: bookId,
      title,
      author,
      category,
      pageCount,
      chapterCount: chapters.length,
      paragraphCount: totalParas,
      contentHash,
      summarySnippet,
      topScriptures: [],
    };

    fs.writeFileSync(
      path.join(booksOutDir, `${bookId}.json`),
      JSON.stringify({ ...meta, chapters }),
      'utf8'
    );

    manifestBooks.push(meta);

    // Build clean, TOC-free RAG chunks for the AI Companion
    let bookChunksAdded = 0;
    for (const ch of chapters) {
      for (let pIdx = 0; pIdx < ch.paragraphs.length; pIdx++) {
        if (bookChunksAdded >= 16) break;
        const p = ch.paragraphs[pIdx];
        if (
          p.length >= 120 &&
          p.length <= 650 &&
          !NOISE_OR_TOC_RE.test(p) &&
          !/\bchapter\s+1\b.*\bchapter\s+2\b/i.test(p)
        ) {
          allRagChunks.push({
            id: `${bookId}:${ch.index}:${pIdx}`,
            bookId,
            bookTitle: title,
            author,
            category,
            chapterIndex: ch.index,
            chapterTitle: ch.title,
            paragraphIndex: pIdx,
            text: p.slice(0, 480),
            scriptures: [],
          });
          bookChunksAdded++;
        }
      }
      if (bookChunksAdded >= 16) break;
    }
  }

  fs.writeFileSync(
    manifestPath,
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
    path.join(outRoot, 'rag-chunks.json'),
    JSON.stringify(allRagChunks),
    'utf8'
  );

  console.log(
    `Synchronized all ${manifestBooks.length} Markdown books and ${allRagChunks.length} clean AI chunks into public/books-data/!`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
