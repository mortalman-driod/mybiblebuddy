import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();
const manifest = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'public', 'books-data', 'manifest.json'), 'utf8')
);
const pdfUrls = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'public', 'books-data', 'pdf-urls.json'), 'utf8')
);

console.log('Checking for title/fileName mismatches in currently mapped books:');
const mismatches = [];

for (const b of manifest.books) {
  const p = pdfUrls[b.id];
  if (!p) {
    console.log(`NO PDF-URL ENTRY FOR BOOK: [${b.id}] ${b.title}`);
    continue;
  }
  const bt = b.title.toLowerCase().replace(/[^a-z0-9]/g, ' ');
  const fn = p.fileName.toLowerCase().replace(/[^a-z0-9]/g, ' ');
  const words = bt
    .split(' ')
    .filter(
      (w) =>
        w.length > 3 &&
        !['with', 'from', 'that', 'this', 'some', 'they', 'holy', 'spirit', 'bible', 'life', 'today'].includes(w)
    );
  const matched = words.filter((w) => fn.includes(w));
  if (words.length > 0 && matched.length === 0) {
    mismatches.push({
      id: b.id,
      title: b.title,
      author: b.author,
      mappedFileName: p.fileName,
      relativePath: p.relativePath,
    });
  }
}

console.log(`Total severe mismatches: ${mismatches.length}`);
for (const m of mismatches) {
  console.log(`Book: [${m.id}] "${m.title}" by ${m.author}`);
  console.log(`  -> Currently mapped to: ${m.mappedFileName}`);
}
