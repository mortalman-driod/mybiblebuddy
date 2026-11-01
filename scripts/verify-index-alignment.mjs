import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();
const groundTruth = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'all-159-pdfs-ground-truth.json'), 'utf8')
);
const files = fs.readdirSync(path.join(rootDir, 'public', 'books-data', 'books'));

const byIndex = {};
for (const f of files) {
  const match = f.match(/^bk-(\d+)-([a-f0-9]+)\.json$/);
  if (match) {
    const idx = parseInt(match[1]);
    const data = JSON.parse(
      fs.readFileSync(path.join(rootDir, 'public', 'books-data', 'books', f), 'utf8')
    );
    byIndex[idx] = { file: f, title: data.title, author: data.author, id: data.id };
  }
}

console.log('Comparing all 159 PDFs on disk with book indices 1 to 159:');
let alignedCount = 0;
let misaligned = [];

for (let i = 1; i <= 159; i++) {
  const pdf = groundTruth[i - 1];
  const bk = byIndex[i];

  if (!bk) {
    misaligned.push({ index: i, pdf: pdf?.fileName, reason: 'No JSON in books/' });
    continue;
  }

  // Check if title or author match
  const pNorm = (pdf?.fileName || '').toLowerCase().replace(/[^a-z0-9]/g, ' ');
  const tNorm = bk.title.toLowerCase().replace(/[^a-z0-9]/g, ' ');
  const aNorm = bk.author.toLowerCase().replace(/[^a-z0-9]/g, ' ');

  const tWords = tNorm.split(' ').filter((w) => w.length > 3);
  const matchedWords = tWords.filter((w) => pNorm.includes(w));

  const isMatch =
    matchedWords.length > 0 ||
    pNorm.includes(tNorm) ||
    tNorm.includes(pNorm) ||
    pNorm.includes(aNorm.split(' ').pop());

  if (isMatch) {
    alignedCount++;
  } else {
    misaligned.push({
      index: i,
      pdf: pdf?.fileName,
      bkId: bk.id,
      bkTitle: bk.title,
      bkAuthor: bk.author,
    });
  }
}

console.log(`Aligned: ${alignedCount} / 159`);
console.log(`Misaligned / Missing: ${misaligned.length}`);
console.log(JSON.stringify(misaligned, null, 2));
