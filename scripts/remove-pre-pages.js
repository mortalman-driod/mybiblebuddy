const fs = require('fs');
const path = require('path');

const BOOKS_DIR = path.join(__dirname, '..', 'public', 'books-data', 'books');
const MANIFEST_PATH = path.join(__dirname, '..', 'public', 'books-data', 'manifest.json');
const RAG_CHUNKS_PATH = path.join(__dirname, '..', 'public', 'books-data', 'rag-chunks.json');

const FRONT_MATTER_TITLE_REGEX = /^(title\s*page|preface|foreword|introduction|contents|table\s*of\s*contents|dedication|acknowledg|copyright|about\s*the\s*author|edition\b|.*printing\s*\d{4}|disclaimer|publisher|presents\b|credo\b|credits\b|prologue\b)/i;

const BOILERPLATE_PARA_REGEX = /(smashwords\s*edition|all\s*rights\s*reserved|isbn[\s:-]*\d|unless\s*otherwise\s*indicated|published\s*by|printed\s*in\s*the|p\.?o\.?\s*box\s*\d|library\s*of\s*congress|cataloging-in-publication|e-?mail\s*:|cover\s*design|typeset\s*in|first\s*printing|second\s*printing|tenth\s*printing|all\s*scripture\s*quotations|permission\s*of\s*the\s*publisher|table\s*of\s*contents|previously\s*published\s*in|for\s*more\s*information\s*write)/i;

function isPreChapter(ch, chIndex, totalChapters) {
  if (totalChapters <= 1) return false;
  const title = (ch.title || '').trim();
  const paras = ch.paragraphs || [];

  // Empty chapter
  if (paras.length === 0) return true;

  // Title clearly indicates front matter
  if (FRONT_MATTER_TITLE_REGEX.test(title)) return true;

  // Very short chapter dominated by publishing boilerplate
  if (paras.length <= 12) {
    const combined = paras.join(' ');
    if (BOILERPLATE_PARA_REGEX.test(combined)) {
      const hasCoreGospel = /salvation|righteousness|scripture|holy\s*spirit|repentance|atonement|covenant|redemption/i.test(combined);
      if (!hasCoreGospel) {
        return true;
      }
    }
  }

  // Author names or single words used as title with only publishing info
  if (paras.length <= 5 && /^[A-Z][a-z]+\s+[A-Z]\.?$/i.test(title)) {
    return true;
  }

  return false;
}

function cleanLeadingParas(paras, bookTitle, author) {
  let p = [...paras];

  // 1. Strip standalone single-word heading like "Introduction", "Foreword", "Preface"
  while (p.length > 1) {
    const first = p[0].trim();
    if (/^(introduction|preface|foreword|title\s*page|prologue|dedication|contents)$/i.test(first)) {
      p.shift();
      continue;
    }
    if (
      BOILERPLATE_PARA_REGEX.test(first) ||
      (first.length < 250 && /copyright|all\s*rights\s*reserved|isbn|smashwords|printed\s*in|published\s*by|library\s*of\s*congress/i.test(first)) ||
      (first.length < 160 && /^(by\s+[a-z\s]+|contents:|\bchapter\s*1\b.*\bchapter\s*2\b)/i.test(first))
    ) {
      p.shift();
      continue;
    }
    break;
  }

  // 2. In paragraph 0, clean leading title / banner / OCR noise if present
  if (p.length > 0) {
    let p0 = p[0].trim();

    // Specific cleanups for known cover banner artifacts:
    if (p0.includes('A Message from After you have made Jesus')) {
      p0 = p0.slice(p0.indexOf('After you have made Jesus'));
    } else if (p0.includes('In writing this sequel to his powerful book, God\'s Generals')) {
      p0 = p0.slice(p0.indexOf('In writing this sequel to his powerful book'));
    }

    // Strip leading "Chapter 1" or "Chapter 1:" if repeated at the start of paragraph text
    p0 = p0.replace(/^chapter\s*1\s*[:–—\-.]*\s*(?=[A-Z])/i, '').trim();

    // Fix drop-caps or leading stray letters: "2Man: An Eternal Spirit" -> "Man: An Eternal Spirit"
    p0 = p0.replace(/^\d+([A-Z][a-z]+)/, '$1');

    p[0] = p0;
  }

  return p;
}

function formatCleanChapterTitle(oldTitle, newIndex) {
  let t = (oldTitle || '').trim();

  // Strip leading "Chapter X" or "Chapter X:" or "Part X" or "Section X"
  t = t.replace(/^(chapter|part|section)\s*(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|[\divxlcdm]+)\s*[:–—\-.]*\s*/i, '');

  // Strip leading numbering or stray punctuation
  t = t.replace(/^[\d.–—\-.:\s]+/, '').replace(/[–—\-.:\s]+$/, '').trim();

  const chapterNum = newIndex + 1;

  if (!t || /^chapter\s*\d+$/i.test(t)) {
    return `Chapter ${chapterNum}`;
  }

  // Capitalize first letter of subtitle
  t = t.charAt(0).toUpperCase() + t.slice(1);
  return `Chapter ${chapterNum}: ${t}`;
}

function run() {
  const files = fs.readdirSync(BOOKS_DIR).filter(f => f.endsWith('.json'));
  console.log(`Processing ${files.length} books in ${BOOKS_DIR}...`);

  let modifiedCount = 0;
  let totalPreChaptersRemoved = 0;
  const manifestBooks = [];
  const allRagChunks = [];

  files.forEach(file => {
    const filePath = path.join(BOOKS_DIR, file);
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

    let chs = [...data.chapters];
    const removedTitles = [];

    // 1. Remove pre-chapters
    while (chs.length > 1 && isPreChapter(chs[0], 0, chs.length)) {
      removedTitles.push(chs[0].title);
      chs.shift();
    }

    if (removedTitles.length > 0) {
      totalPreChaptersRemoved += removedTitles.length;
      modifiedCount++;
    }

    // 2. Clean leading boilerplate paragraphs in chapter 1
    if (chs.length > 0) {
      chs[0].paragraphs = cleanLeadingParas(chs[0].paragraphs, data.title, data.author);
    }

    // 3. Renumber all chapters to start directly from Chapter 1
    const cleanedChapters = chs.map((ch, idx) => {
      const cleanTitle = formatCleanChapterTitle(ch.title, idx);
      return {
        id: `${data.id}:${idx}`,
        bookId: data.id,
        index: idx,
        title: cleanTitle,
        paragraphs: ch.paragraphs || [],
      };
    });

    const totalParas = cleanedChapters.reduce((sum, c) => sum + c.paragraphs.length, 0);

    data.chapters = cleanedChapters;
    data.chapterCount = cleanedChapters.length;
    data.paragraphCount = totalParas;

    // Save updated book JSON
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');

    // Build manifest entry
    manifestBooks.push({
      id: data.id,
      title: data.title,
      author: data.author,
      category: data.category,
      pageCount: data.pageCount || Math.ceil(totalParas / 4),
      chapterCount: cleanedChapters.length,
      paragraphCount: totalParas,
      contentHash: data.contentHash || `hash-${data.id}`,
      summarySnippet: data.summarySnippet || cleanedChapters[0]?.paragraphs?.[0]?.slice(0, 200) || '',
      topScriptures: data.topScriptures || [],
    });

    // Build RAG chunks for study companion
    cleanedChapters.forEach((ch, chIdx) => {
      ch.paragraphs.forEach((para, pIdx) => {
        if (para && para.length >= 70 && !BOILERPLATE_PARA_REGEX.test(para)) {
          allRagChunks.push({
            id: `${data.id}:${chIdx}:${pIdx}`,
            bookId: data.id,
            bookTitle: data.title,
            author: data.author,
            category: data.category,
            chapterIndex: chIdx,
            chapterTitle: ch.title,
            paragraphIndex: pIdx,
            text: para,
            scriptures: [],
          });
        }
      });
    });
  });

  // Update manifest.json
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify({ books: manifestBooks }, null, 2), 'utf8');
  console.log(`Updated manifest.json with ${manifestBooks.length} books.`);

  // Update rag-chunks.json (sample up to 4000 highest quality substantive chunks)
  const sampledChunks = allRagChunks.slice(0, 4000);
  fs.writeFileSync(RAG_CHUNKS_PATH, JSON.stringify(sampledChunks, null, 2), 'utf8');
  console.log(`Updated rag-chunks.json with ${sampledChunks.length} chunks.`);

  console.log(`\nDONE! Summary:`);
  console.log(`- Total Books: ${files.length}`);
  console.log(`- Books with pre-chapters removed: ${modifiedCount}`);
  console.log(`- Total pre-chapters removed: ${totalPreChaptersRemoved}`);
  console.log(`- Every book now starts directly with Chapter 1.`);
}

run();
