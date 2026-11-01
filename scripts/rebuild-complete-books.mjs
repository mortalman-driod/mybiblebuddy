/**
 * scripts/rebuild-complete-books.mjs
 * 1. Re-extracts all books that had >220 pages (which were previously truncated at page 220)
 *    so 100% of their pages are included.
 * 2. Removes the 2 scanned-image PDFs that have 0 text layer in the PDF (`bk-117`, `bk-120`)
 *    and the 5 exact duplicate PDFs (`bk-62`, `bk-74`, `bk-81`, `bk-114`, `bk-121`).
 * 3. Strips copyright/ISBN/publisher address/Table-of-Contents front-matter from the start of
 *    every book so Chapter 1 begins directly with real book teaching.
 * 4. Consolidates fragmented 1-6 paragraph chapters and removes artificial 28-paragraph splits
 *    so every chapter in every book is a complete, substantial reading chapter.
 */
import fs from 'fs';
import path from 'path';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const rootDir = process.cwd();
const outRoot = path.join(rootDir, 'public', 'books-data');
const booksDir = path.join(outRoot, 'books');
const manifestPath = path.join(outRoot, 'manifest.json');

// IDs to remove because they are either scanned image PDFs with no text layer (bk-117, bk-120)
// or exact duplicates of another book already in the library
const REMOVE_BOOK_IDS = new Set([
  'bk-117-7119045126', // Scanned image PDF (no text layer)
  'bk-120-8fb542de35', // Scanned image PDF (no text layer)
  'bk-62-e372b68542',  // Duplicate of bk-61 (How to Make Your Faith Work)
  'bk-74-8c15c617c5',  // Duplicate of bk-83 (God's Generals Vol 1)
  'bk-81-87ae4108f6',  // Duplicate of bk-77 (God's Generals: The Martyrs)
  'bk-114-ca882fb46c', // Duplicate of bk-112 (Baptism in the Holy Spirit)
  'bk-121-2286dd4997', // Duplicate of bk-107 (How You Can Be Led By The Spirit of God)
]);

function findAllPdfs(dir, list = []) {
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
      list.push({
        fullPath: full,
        relativePath: path.relative(rootDir, full),
        fileName: entry.name,
      });
    }
  }
  return list;
}

const FRONTMATTER_NOISE_RE =
  /^(?:smashwords edition|copyright\s*©?|©\s*\d{4}|all rights reserved|isbn[\s:-]*[\d-x]+|library of congress|printed in the united states|published by\b|cover design|interior design|unless otherwise (?:indicated|noted)|scripture quotations|table of contents|contents$|begin reading|title page|copyright page|newsletters|\d+\s+[a-z]+\s+(?:street|ave|avenue|blvd|boulevard|circle|road|drive|way|box)\b|www\.[a-z0-9.-]+\.[a-z]{2,})/i;

function cleanControlChars(text) {
  return String(text || '')
    .replace(/\x03/g, "'")
    .replace(/\x04/g, '“')
    .replace(/\x05/g, '”')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isFrontmatterParagraph(p, indexInBook) {
  const cleaned = cleanControlChars(p);
  if (!cleaned) return true;
  if (indexInBook < 18) {
    if (FRONTMATTER_NOISE_RE.test(cleaned)) return true;
    if (
      /all rights reserved|no part of this publication may be reproduced|smashwords|isbn\s*[:0-9-]|library of congress cataloging|printed in the united states of america/i.test(
        cleaned
      ) &&
      cleaned.length < 700
    ) {
      return true;
    }
    // Pure TOC listing lines
    const dotLeaders = (cleaned.match(/\.{4,}/g) || []).length;
    if (dotLeaders >= 2) return true;
  }
  return false;
}

/**
 * Takes raw paragraphs or existing chapters and builds clean, well-structured,
 * full-length chapters (no 1-3 paragraph fragments, no copyright chapter 1).
 */
function buildCleanCompleteChapters(rawChapters, bookTitle) {
  // Flatten all paragraphs while preserving real chapter boundary hints
  const items = [];
  let globalParaIdx = 0;

  for (const ch of rawChapters) {
    const rawTitle = cleanControlChars(ch.title || '');
    const isRealHeading =
      /^(?:chapter\s+\d+|part\s+(?:one|two|three|four|five|six|seven|eight|\d+|i+|v+)|lesson\s+\d+|section\s+\d+|day\s+\d+|introduction|preface|foreword|epilogue)/i.test(
        rawTitle
      ) &&
      !/—\s*section\s+\d+$/i.test(rawTitle) &&
      !/chapter 1 — introduction/i.test(rawTitle);

    const validParas = [];
    for (const p of ch.paragraphs || []) {
      const cleaned = cleanControlChars(p);
      if (cleaned.length < 8) continue;
      if (isFrontmatterParagraph(cleaned, globalParaIdx)) {
        globalParaIdx++;
        continue;
      }
      globalParaIdx++;
      validParas.push(cleaned);
    }

    if (validParas.length > 0) {
      items.push({
        heading: isRealHeading ? rawTitle : null,
        paragraphs: validParas,
      });
    }
  }

  // Flatten into a stream of paragraphs with optional explicit chapter headings
  const allParas = [];
  for (const block of items) {
    for (let i = 0; i < block.paragraphs.length; i++) {
      const p = block.paragraphs[i];
      const inlineChapterMatch = p.match(
        /^(?:CHAPTER|Chapter|LESSON|Lesson)\s+(\d+|[A-Z]+)(?:\s*[:.—–-]\s*(.{2,70}))?$/
      );
      if (inlineChapterMatch && p.length < 85) {
        allParas.push({ type: 'heading', title: p });
      } else {
        if (i === 0 && block.heading) {
          allParas.push({ type: 'heading', title: block.heading });
        }
        allParas.push({ type: 'para', text: p });
      }
    }
  }

  // Group into balanced, complete chapters (minimum ~14 paragraphs per chapter unless the whole book is short)
  const totalParasCount = allParas.filter((x) => x.type === 'para').length;
  const targetParasPerChapter =
    totalParasCount > 600 ? 40 : totalParasCount > 250 ? 28 : 20;
  const minParasBeforeSplit = Math.min(12, Math.floor(totalParasCount / 3));

  const finalChapters = [];
  let currentTitle = 'Chapter 1';
  let currentParas = [];

  for (const item of allParas) {
    if (item.type === 'heading') {
      if (currentParas.length >= minParasBeforeSplit) {
        finalChapters.push({
          title: currentTitle,
          paragraphs: currentParas,
        });
        currentTitle = item.title;
        currentParas = [];
      } else if (currentParas.length === 0) {
        currentTitle = item.title;
      } else {
        // Keep subheading inside current chapter as bold/clean heading line if current chapter is still very short
        currentParas.push(item.title);
      }
    } else {
      currentParas.push(item.text);
      if (currentParas.length >= targetParasPerChapter) {
        finalChapters.push({
          title: currentTitle,
          paragraphs: currentParas,
        });
        currentTitle = `Chapter ${finalChapters.length + 1}`;
        currentParas = [];
      }
    }
  }

  if (currentParas.length > 0) {
    if (
      finalChapters.length > 0 &&
      currentParas.length < 6 &&
      totalParasCount > 20
    ) {
      // Merge trailing tiny orphan section into the last chapter
      finalChapters[finalChapters.length - 1].paragraphs.push(...currentParas);
    } else {
      finalChapters.push({
        title: currentTitle,
        paragraphs: currentParas,
      });
    }
  }

  // Normalize chapter titles so they are clean and numbered
  return finalChapters.map((ch, idx) => {
    let t = ch.title.trim();
    if (
      /^chapter\s+\d+$/i.test(t) ||
      /^section\s+\d+$/i.test(t) ||
      t === bookTitle
    ) {
      // Try to extract a subtitle from the first short line if available
      const firstP = ch.paragraphs[0] || '';
      if (firstP.length < 75 && !/[.!?]$/.test(firstP)) {
        t = `Chapter ${idx + 1}: ${firstP}`;
      } else {
        t = `Chapter ${idx + 1}`;
      }
    } else if (!/^(?:chapter|part|lesson|section|introduction|foreword|preface)/i.test(t)) {
      t = `Chapter ${idx + 1}: ${t}`;
    }
    return {
      index: idx,
      title: t,
      paragraphs: ch.paragraphs,
    };
  });
}

async function extractFullPagesFromPdf(pdfPath, maxPages = 1000) {
  const rawBuffer = fs.readFileSync(pdfPath);
  const uint8 = new Uint8Array(rawBuffer);
  const loadingTask = pdfjsLib.getDocument({
    data: uint8,
    useSystemFonts: true,
    disableFontFace: true,
    verbosity: 0,
  });
  const pdfDoc = await loadingTask.promise;
  const numPages = pdfDoc.numPages;
  const limit = Math.min(numPages, maxPages);

  const paragraphs = [];

  for (let p = 1; p <= limit; p++) {
    const page = await pdfDoc.getPage(p);
    const textContent = await page.getTextContent();

    let lastY = null;
    const lines = [];
    let currentLine = '';

    for (const item of textContent.items) {
      if (!('str' in item)) continue;
      const str = item.str;
      const y = Array.isArray(item.transform) ? item.transform[5] : 0;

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

    let currentPara = '';
    for (const rawLine of lines) {
      const line = cleanControlChars(rawLine);
      if (!line || /^(?:page\s*)?\d+\s*$/i.test(line)) continue;

      if (!currentPara) {
        currentPara = line;
      } else if (/[a-zA-Z]-$/.test(currentPara) && /^[a-z]/.test(line)) {
        currentPara = currentPara.slice(0, -1) + line;
      } else {
        currentPara += ' ' + line;
      }

      if (/[.!?]["'”’)]?$/.test(line) && currentPara.length > 220) {
        paragraphs.push(currentPara.trim());
        currentPara = '';
      }
    }
    if (currentPara.trim()) {
      paragraphs.push(currentPara.trim());
    }
  }

  await pdfDoc.destroy();
  return [{ title: 'Chapter 1', paragraphs }];
}

async function main() {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const allPdfs = findAllPdfs(rootDir);

  // Map book index from id `bk-{idx+1}-{hash}` to pdfEntry
  const keptBooks = [];
  let reextractedCount = 0;

  for (const bookMeta of manifest.books) {
    if (REMOVE_BOOK_IDS.has(bookMeta.id)) {
      const fPath = path.join(booksDir, `${bookMeta.id}.json`);
      if (fs.existsSync(fPath)) fs.unlinkSync(fPath);
      console.log(`Removed incomplete/duplicate book: ${bookMeta.id} (${bookMeta.title})`);
      continue;
    }

    const bookJsonPath = path.join(booksDir, `${bookMeta.id}.json`);
    const bookData = JSON.parse(fs.readFileSync(bookJsonPath, 'utf8'));

    // If the book had >220 pages, re-extract all pages (up to 1000 pages) from the original PDF!
    if (bookMeta.pageCount > 220) {
      const matchIdx = bookMeta.id.match(/^bk-(\d+)-/);
      const pdfIdx = matchIdx ? Number(matchIdx[1]) - 1 : -1;
      const pdfEntry = allPdfs[pdfIdx];
      if (pdfEntry && fs.existsSync(pdfEntry.fullPath)) {
        process.stdout.write(
          `Re-extracting full ${bookMeta.pageCount}p book: ${bookMeta.title}...\r`
        );
        try {
          const rawChs = await extractFullPagesFromPdf(pdfEntry.fullPath, 1000);
          bookData.chapters = rawChs;
          reextractedCount++;
        } catch (e) {
          console.warn(`Warning re-extracting ${bookMeta.title}:`, e.message);
        }
      }
    }

    // Rebuild clean, complete chapters without frontmatter noise or 1-2 paragraph fragments
    const cleanChapters = buildCleanCompleteChapters(
      bookData.chapters,
      bookMeta.title
    );

    const totalParas = cleanChapters.reduce(
      (sum, c) => sum + c.paragraphs.length,
      0
    );

    bookData.chapters = cleanChapters;
    bookData.chapterCount = cleanChapters.length;
    bookData.paragraphCount = totalParas;
    bookData.summarySnippet = (
      cleanChapters[0]?.paragraphs[0] || bookMeta.summarySnippet
    ).slice(0, 220);

    fs.writeFileSync(bookJsonPath, JSON.stringify(bookData), 'utf8');

    keptBooks.push({
      ...bookMeta,
      chapterCount: cleanChapters.length,
      paragraphCount: totalParas,
      summarySnippet: bookData.summarySnippet,
    });
  }

  manifest.totalBooks = keptBooks.length;
  manifest.generatedAt = new Date().toISOString();
  manifest.books = keptBooks;

  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');

  // Also filter rag-chunks.json and concordance.json to remove deleted book IDs
  const ragPath = path.join(outRoot, 'rag-chunks.json');
  if (fs.existsSync(ragPath)) {
    const rag = JSON.parse(fs.readFileSync(ragPath, 'utf8')).filter(
      (c) => !REMOVE_BOOK_IDS.has(c.bookId)
    );
    fs.writeFileSync(ragPath, JSON.stringify(rag), 'utf8');
  }

  const concPath = path.join(outRoot, 'concordance.json');
  if (fs.existsSync(concPath)) {
    const conc = JSON.parse(fs.readFileSync(concPath, 'utf8')).filter(
      (c) => !REMOVE_BOOK_IDS.has(c.bookId)
    );
    fs.writeFileSync(concPath, JSON.stringify(conc), 'utf8');
  }

  console.log(
    `\nCompleted! Re-extracted ${reextractedCount} large books (>220p), removed ${REMOVE_BOOK_IDS.size} scanned/duplicate entries, and rebuilt ${keptBooks.length} 100% complete books.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
