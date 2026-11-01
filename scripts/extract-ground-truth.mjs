import fs from 'fs';
import path from 'path';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const rootDir = process.cwd();

const targetFolders = [
  'Books on ADDICTION',
  'Books on BIBLE CHARACTERS and COMMENTARY',
  'Books on CHARACTER, TEMPERAMENT and EMOTIONS',
  'Books on DISCIPLESHIP',
  'Books on EVANGELISM and SOUL WINNING',
  'Books on FAITH',
  "Books on GOD'S GENERALS",
  'Books on HEALING',
  "Books on HEARING FROM GOD AND GOD'S WILL",
  'Books on the HOLY SPIRIT',
];

const allPdfs = [];
for (const folder of targetFolders) {
  function scan(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) scan(full);
      else if (e.name.toLowerCase().endsWith('.pdf')) {
        allPdfs.push({
          folder,
          rel: path.relative(rootDir, full),
          full,
          name: e.name,
          size: fs.statSync(full).size,
        });
      }
    }
  }
  scan(path.join(rootDir, folder));
}

console.log(`Analyzing ${allPdfs.length} total PDFs across all 10 folders...\n`);

const results = [];

for (let i = 0; i < allPdfs.length; i++) {
  const p = allPdfs[i];
  let pageText = '';
  try {
    const buf = fs.readFileSync(p.full);
    const doc = await pdfjsLib.getDocument({
      data: new Uint8Array(buf),
      disableFontFace: true,
      verbosity: 0,
    }).promise;

    // Get text from first 2 pages
    for (let pNum = 1; pNum <= Math.min(2, doc.numPages); pNum++) {
      const page = await doc.getPage(pNum);
      const textContent = await page.getTextContent();
      const str = textContent.items.map((it) => it.str).join(' ');
      pageText += str + ' ';
    }
    await doc.destroy();
  } catch (err) {
    pageText = `[error reading text: ${err.message}]`;
  }

  // Clean snippet
  const snippet = pageText.replace(/\s+/g, ' ').trim().slice(0, 150);

  results.push({
    index: i + 1,
    folder: p.folder,
    fileName: p.name,
    relPath: p.rel,
    sizeBytes: p.size,
    sizeMb: (p.size / 1024 / 1024).toFixed(2),
    snippet,
  });
}

fs.writeFileSync(
  path.join(rootDir, 'all-159-pdfs-ground-truth.json'),
  JSON.stringify(results, null, 2),
  'utf8'
);

console.log('Saved all-159-pdfs-ground-truth.json');
