const fs = require('fs');
const path = require('path');

const booksDir = path.join(__dirname, '..', 'public', 'books-data', 'books');
const ragChunksPath = path.join(__dirname, '..', 'public', 'books-data', 'rag-chunks.json');

const BOILERPLATE_RE =
  /smashwords edition|copyright act|all rights reserved|isbn[\s:-]*\d|table of contents|^1?\s*contents\b|_{3,}|\.{4,}|used by permission|printed in the united states|project gutenberg|unless otherwise indicated, all scripture|e-?mail .*@|p\.?o\.?\s*box\s*\d|library of congress|cataloging-in-publication/i;

function isNoise(text) {
  if (!text) return true;
  const trimmed = text.trim();
  if (trimmed.length < 75) return true;

  // 1. Boilerplate or TOC
  if (BOILERPLATE_RE.test(trimmed)) return true;
  if (/\bchapter\s+1\b/i.test(trimmed) && /\bchapter\s+2\b/i.test(trimmed)) return true;

  // 2. Low alphanumeric ratio (diagrams, tables, ASCII art)
  const letters = trimmed.replace(/[^a-zA-Z]/g, '').length;
  if (letters / trimmed.length < 0.68) return true;

  // 3. Repeated symbols, dashes, and ASCII line artifacts
  if (/[-=_~|<>/\\]{3,}/.test(trimmed)) return true;
  if (/—\s*—/.test(trimmed)) return true;
  if (/(?:—|\-|\.){2,}\s+(?:—|\-|\.){2,}/.test(trimmed)) return true;
  if (/(?:[—=\-_~]\s*){4,}/.test(trimmed)) return true;

  // 4. Stray single letters & OCR garbage tokens (e.g. 'a — - _ ws bees aS N')
  const tokens = trimmed.split(/\s+/);
  let singleLetterCount = 0;
  let strangeShortCount = 0;
  for (const t of tokens) {
    if (t.length === 1 && !/^[aAI]$/.test(t)) {
      singleLetterCount++;
    }
    if (
      t.length <= 2 &&
      /^[a-zA-Z]+$/.test(t) &&
      !/^(in|on|at|to|by|is|it|as|be|we|he|my|or|if|so|no|up|do|me|us|an|am|go|of)$/i.test(t)
    ) {
      strangeShortCount++;
    }
  }
  if (singleLetterCount > 3 || (tokens.length > 8 && singleLetterCount / tokens.length > 0.06)) {
    return true;
  }
  if (tokens.length > 10 && strangeShortCount / tokens.length > 0.12) {
    return true;
  }

  // 5. Maps, travel itineraries, geographical scale tables
  if (
    /\b(Distance in Miles|scale\s+\d+\s*(?:miles|km)|Pauls Itinerary|Mission Strategy of Paul|Second Missionary Journey|Third Missionary Journey)\b/i.test(
      trimmed
    ) &&
    /MEDITERRANEAN|AEGEAN|JERUSALEM|EPHESUS/i.test(trimmed)
  ) {
    return true;
  }

  // 6. Merchandising, audio album order catalogs, endnote dumps
  if (
    /Item Code:\s*\d+|4-CD album|Audio Cassette|Cassette Tape|Office Addresses|Harrisonhouse\s+E\s*ndno\s*tes/i.test(
      trimmed
    )
  ) {
    return true;
  }

  return false;
}

function extractScriptures(text) {
  const matches = [];
  const re = /\b([1-3]?\s?[A-Z][a-z]+)\s+(\d+):(\d+(?:-\d+)?)\b/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    matches.push(m[0]);
  }
  return Array.from(new Set(matches)).slice(0, 4);
}

function cleanText(text) {
  return text
    .replace(/\*\*+/g, '')
    .replace(/(^|\s)\*([^\s*][^*]*?)\*(?=\s|$|[.,!?;:)])/g, '$1$2')
    .replace(/^\s*>\s?/gm, '')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/_{3,}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function run() {
  const files = fs.readdirSync(booksDir).filter((f) => f.endsWith('.json'));
  console.log(`Processing ${files.length} books in ${booksDir}...`);

  const allChunks = [];
  let totalParagraphsEvaluated = 0;
  let totalChunksRetained = 0;

  files.forEach((file) => {
    const fullPath = path.join(booksDir, file);
    const bk = JSON.parse(fs.readFileSync(fullPath, 'utf8'));

    const bookChunks = [];

    (bk.chapters || []).forEach((ch, chIdx) => {
      (ch.paragraphs || []).forEach((p, pIdx) => {
        totalParagraphsEvaluated++;
        if (isNoise(p)) return;

        const cleaned = cleanText(p);
        if (cleaned.length < 75) return;

        bookChunks.push({
          id: `${bk.id}:${chIdx}:${pIdx}`,
          bookId: bk.id,
          bookTitle: bk.title,
          author: bk.author || 'Ministry Classic',
          category: bk.category || 'faith',
          chapterIndex: chIdx,
          chapterTitle: cleanText(ch.title || `Chapter ${chIdx + 1}`),
          paragraphIndex: pIdx,
          text: cleaned,
          scriptures: extractScriptures(cleaned),
        });
      });
    });

    // Sample up to 36 top high-quality paragraphs per book so all 157 books are well-represented
    // Prioritize paragraphs that contain Scripture references or rich spiritual substance
    bookChunks.sort((a, b) => {
      const aScore = (a.scriptures.length > 0 ? 50 : 0) + Math.min(a.text.length / 10, 40);
      const bScore = (b.scriptures.length > 0 ? 50 : 0) + Math.min(b.text.length / 10, 40);
      return bScore - aScore;
    });

    const selectedForBook = bookChunks.slice(0, 36);
    allChunks.push(...selectedForBook);
    totalChunksRetained += selectedForBook.length;
  });

  console.log(
    `Evaluated ${totalParagraphsEvaluated} total paragraphs. Retained ${totalChunksRetained} pristine RAG chunks across all ${files.length} books.`
  );

  fs.writeFileSync(ragChunksPath, JSON.stringify(allChunks, null, 2), 'utf8');
  console.log(`Saved pristine index to ${ragChunksPath} (${(fs.statSync(ragChunksPath).size / 1024 / 1024).toFixed(2)} MB).`);
}

run();
