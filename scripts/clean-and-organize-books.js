const fs = require('fs');
const path = require('path');

const BOOKS_DIR = path.join(__dirname, '..', 'public', 'books-data', 'books');
const MANIFEST_PATH = path.join(__dirname, '..', 'public', 'books-data', 'manifest.json');

// Title Case helper
function toTitleCase(str) {
  if (!str) return '';
  const minorWords = new Set(['and', 'or', 'the', 'a', 'an', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by']);
  return str
    .toLowerCase()
    .split(' ')
    .map((word, index) => {
      if (index > 0 && minorWords.has(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ')
    .replace(/\b&/g, 'and')
    .replace(/\s+/g, ' ')
    .trim();
}

// Clean and fix grammar, typography, and OCR artifacts in a single paragraph
function cleanParagraph(text) {
  if (!text) return '';

  let t = text;

  // 1. Remove isolated stray page number lines: e.g. "45" or "Page 12"
  if (/^(\d{1,4}|Page\s+\d+|[A-Z\s]{4,}\s+\d+)$/i.test(t.trim())) {
    return '';
  }

  // 2. Remove Smashwords and publisher license boilerplate
  t = t.replace(/This ebook is licensed for your personal enjoyment only[\s\S]*?Thank you for respecting the hard work of this author\./gi, '');
  t = t.replace(/Smashwords Edition, License Notes[\s\S]*?purchase your own copy\./gi, '');
  t = t.replace(/E\s*mail\s+[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}/gi, '');
  t = t.replace(/info@daghewardmillsbooks\.org/gi, '');
  t = t.replace(/evangelist@daghewardmills\.org/gi, '');

  // 3. Fix broken hyphenated words across line wraps: e.g. "forni- cation" -> "fornication"
  t = t.replace(/\b([a-zA-Z]{2,})-\s+([a-zA-Z]{2,})\b/g, '$1$2');

  // 4. Fix missing space after punctuation: e.g. "word.Next" -> "word. Next", "Jesus,the" -> "Jesus, the"
  t = t.replace(/([a-z])\.([A-Z])/g, '$1. $2');
  t = t.replace(/([a-z]),([a-zA-Z])/g, '$1, $2');
  t = t.replace(/([a-z]):([A-Z0-9])/g, '$1: $2');
  t = t.replace(/([a-z]);([A-Z])/g, '$1; $2');
  t = t.replace(/([?!])([A-Z])/g, '$1 $2');

  // 5. Fix numbered lists without spaces: e.g. "1.Fornication" -> "1. Fornication"
  t = t.replace(/(\d+)\.([A-Za-z])/g, '$1. $2');

  // 6. Fix broken ellipses and dash spacing
  t = t.replace(/\.\s*\.\s*\.\s*/g, '... ');
  t = t.replace(/\s*—\s*/g, ' — ');
  t = t.replace(/\s*--\s*/g, ' — ');

  // 7. Fix OCR artifacts and garbled character clusters
  t = t.replace(/â€™/g, "'");
  t = t.replace(/â€œ/g, '"');
  t = t.replace(/â€\x9d/g, '"');
  t = t.replace(/â€”/g, '—');
  t = t.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  t = t.replace(/peliveranc®groomRicoh!\s*dothese\s*\{hinsi¢\s*at\s*P\s*#\s*a\s*\.\s*Fe\s*=\s*/gi, '');

  // 8. Collapse whitespace and trim
  t = t.replace(/[ \t]+/g, ' ').trim();

  // If the paragraph is now just punctuation or empty, discard
  if (/^[^a-zA-Z0-9]+$/.test(t)) {
    return '';
  }

  return t;
}

// Extract a clean, meaningful chapter title from chapter paragraphs if generic
function deriveChapterTitle(chapter, chapterIndex, bookTitle) {
  const currentTitle = chapter.title ? chapter.title.trim() : '';

  // If already specific and not just "Chapter X", keep it
  if (currentTitle && !/^Chapter \d+$/i.test(currentTitle)) {
    return toTitleCase(currentTitle);
  }

  // If chapter 0 is front matter, label it appropriately
  if (chapterIndex === 0) {
    const p0 = (chapter.paragraphs[0] || '').slice(0, 150).toLowerCase();
    if (p0.includes('preface') || p0.includes('foreword') || p0.includes('introduction')) {
      return 'Introduction & Preface';
    }
    if (p0.includes('publish') || p0.includes('copyright') || p0.includes('contents') || p0.includes('edition')) {
      return 'Title Page & Preface';
    }
  }

  // Look through the first 3 paragraphs for an embedded title or heading
  for (let i = 0; i < Math.min(3, chapter.paragraphs.length); i++) {
    const p = chapter.paragraphs[i].trim();

    // Pattern 1: Starts with "Chapter X: Title" or "Chapter X - Title"
    const matchCh = p.match(/^Chapter\s+\d+[:\-—\s]+([^\.\n]{3,60})/i);
    if (matchCh && matchCh[1]) {
      return toTitleCase(matchCh[1]);
    }

    // Pattern 2: Short first line that is a title (3-50 chars, doesn't end with period or comma)
    if (p.length >= 3 && p.length <= 50 && !/[\.,;]$/.test(p) && !p.toLowerCase().includes('scripture quotations')) {
      return toTitleCase(p);
    }

    // Pattern 3: Heading followed by text: "Fifteen Reasons Why You Should Not Commit Fornication 1. Fornication is..."
    const matchHeading = p.match(/^([A-Z][A-Za-z0-9\s,'\?!—\-]{4,55})(?:\s+\d+\.|\s+But\s|\s+When\s|\s+In\s|\.\s)/);
    if (matchHeading && matchHeading[1] && !matchHeading[1].toLowerCase().includes('scripture')) {
      const candidate = matchHeading[1].trim();
      if (candidate.length >= 5 && candidate.length <= 50) {
        return toTitleCase(candidate);
      }
    }
  }

  // Fallback to Chapter X if no specific heading found
  return `Chapter ${chapterIndex + 1}`;
}

async function run() {
  console.log('Starting grammatical and e-book organization pipeline across 159 books...');

  if (!fs.existsSync(BOOKS_DIR)) {
    console.error('Books directory not found:', BOOKS_DIR);
    process.exit(1);
  }

  const bookFiles = fs.readdirSync(BOOKS_DIR).filter((f) => f.endsWith('.json'));
  console.log(`Found ${bookFiles.length} book files to organize.`);

  let totalBrokenHyphensFixed = 0;
  let totalParagraphsProcessed = 0;
  let totalChaptersOrganized = 0;
  let totalTitlesEnhanced = 0;

  const manifest = fs.existsSync(MANIFEST_PATH)
    ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
    : { books: [] };

  const manifestMap = new Map();
  if (Array.isArray(manifest.books)) {
    manifest.books.forEach((b) => manifestMap.set(b.id, b));
  }

  for (const filename of bookFiles) {
    const filePath = path.join(BOOKS_DIR, filename);
    const raw = fs.readFileSync(filePath, 'utf8');
    const bookData = JSON.parse(raw);

    // Title normalization
    const originalTitle = bookData.title;
    const cleanTitle = toTitleCase(bookData.title);
    bookData.title = cleanTitle;

    // Author normalization
    if (bookData.author) {
      bookData.author = toTitleCase(bookData.author);
    }

    // Process chapters
    if (Array.isArray(bookData.chapters)) {
      bookData.chapters = bookData.chapters.map((ch, idx) => {
        totalChaptersOrganized++;

        // Clean paragraphs
        const cleanedParagraphs = [];
        for (const p of ch.paragraphs || []) {
          totalParagraphsProcessed++;
          if (/\b[a-zA-Z]{2,}-\s+[a-zA-Z]{2,}\b/.test(p)) {
            totalBrokenHyphensFixed++;
          }
          const cleaned = cleanParagraph(p);
          if (cleaned.length > 0) {
            cleanedParagraphs.push(cleaned);
          }
        }

        // Determine meaningful chapter title
        const enhancedTitle = deriveChapterTitle(ch, idx, cleanTitle);
        if (enhancedTitle !== ch.title) {
          totalTitlesEnhanced++;
        }

        return {
          index: idx,
          title: enhancedTitle,
          paragraphs: cleanedParagraphs,
        };
      });
    }

    // Update paragraph count and clean summary snippet
    const totalP = bookData.chapters.reduce((acc, c) => acc + c.paragraphs.length, 0);
    bookData.paragraphCount = totalP;
    bookData.chapterCount = bookData.chapters.length;

    // Find the best summary snippet from the first chapter that has substantial body text
    let summary = '';
    for (const ch of bookData.chapters) {
      for (const p of ch.paragraphs) {
        if (
          p.length > 80 &&
          !p.toLowerCase().includes('copyright') &&
          !p.toLowerCase().includes('published') &&
          !p.toLowerCase().includes('all rights reserved')
        ) {
          summary = p.slice(0, 240).trim() + '...';
          break;
        }
      }
      if (summary) break;
    }

    if (summary) {
      bookData.summarySnippet = summary;
    }

    // Write back cleaned book JSON
    fs.writeFileSync(filePath, JSON.stringify(bookData, null, 2), 'utf8');

    // Update manifest entry
    if (manifestMap.has(bookData.id)) {
      const entry = manifestMap.get(bookData.id);
      entry.title = cleanTitle;
      entry.author = bookData.author;
      entry.chapterCount = bookData.chapterCount;
      entry.paragraphCount = bookData.paragraphCount;
      if (summary) {
        entry.summarySnippet = summary;
      }
    }
  }

  // Save updated manifest
  if (manifest.books) {
    fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
  }

  console.log('=== Book Organization Summary ===');
  console.log(`Total Books Cleaned & Formatted: ${bookFiles.length}`);
  console.log(`Total Chapters Organized: ${totalChaptersOrganized}`);
  console.log(`Chapter Titles Enhanced: ${totalTitlesEnhanced}`);
  console.log(`Total Paragraphs Processed: ${totalParagraphsProcessed}`);
  console.log(`Broken Hyphens Repaired: ${totalBrokenHyphensFixed}`);
  console.log('Books are now clean, grammatically corrected, and professionally organized for e-book reading!');
}

run().catch((err) => {
  console.error('Error running book organization script:', err);
  process.exit(1);
});
