import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();

// Find all PDFs in the 10 book folders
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
    const list = fs.readdirSync(dir, { withFileTypes: true });
    for (const item of list) {
      const full = path.join(dir, item.name);
      if (item.isDirectory()) scan(full);
      else if (item.name.toLowerCase().endsWith('.pdf')) {
        allPdfs.push({
          folder,
          relPath: path.relative(rootDir, full),
          name: item.name,
          size: fs.statSync(full).size,
        });
      }
    }
  }
  scan(path.join(rootDir, folder));
}

console.log(`Total PDFs found in the 10 book folders: ${allPdfs.length}`);

// Load current manifest and pdf-urls
const manifest = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'public', 'books-data', 'manifest.json'), 'utf8')
);
const pdfUrls = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'public', 'books-data', 'pdf-urls.json'), 'utf8')
);

// Map each PDF file to its best manifest book
const pdfAudit = [];

for (const pdf of allPdfs) {
  const normFn = pdf.name
    .toLowerCase()
    .replace(/\(naijasermons\.com\.ng\)/gi, '')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Find exact or closest manifest book
  let bestBook = null;
  let bestScore = 0;

  for (const b of manifest.books) {
    const bTitle = b.title.toLowerCase().replace(/[^a-z0-9]/g, ' ').replace(/\s+/g, ' ').trim();
    const bAuthor = b.author.toLowerCase().replace(/[^a-z0-9]/g, ' ').replace(/\s+/g, ' ').trim();
    
    // Check if filename contains title
    let score = 0;
    if (normFn.includes(bTitle)) score += 50;
    if (bTitle.includes(normFn)) score += 40;
    
    // Check word matches
    const bWords = bTitle.split(' ').filter(w => w.length > 2);
    const matchedWords = bWords.filter(w => normFn.includes(w));
    if (bWords.length > 0 && matchedWords.length === bWords.length) score += 30;
    else score += (matchedWords.length / Math.max(1, bWords.length)) * 25;

    // Author match
    const authorLast = bAuthor.split(' ').pop();
    if (authorLast && normFn.includes(authorLast)) score += 20;

    if (score > bestScore) {
      bestScore = score;
      bestBook = b;
    }
  }

  // Check if currently in pdfUrls
  let currentMappedId = null;
  for (const [id, entry] of Object.entries(pdfUrls)) {
    if (
      entry.fileName === pdf.name ||
      path.normalize(entry.relativePath || '').toLowerCase() === path.normalize(pdf.relPath).toLowerCase()
    ) {
      currentMappedId = id;
      break;
    }
  }

  pdfAudit.push({
    folder: pdf.folder,
    relPath: pdf.relPath,
    fileName: pdf.name,
    sizeBytes: pdf.size,
    currentMappedId,
    bestManifestBook: bestBook ? { id: bestBook.id, title: bestBook.title, author: bestBook.author } : null,
    matchScore: bestScore,
  });
}

fs.writeFileSync(
  path.join(rootDir, 'all-159-pdfs-matched.json'),
  JSON.stringify(pdfAudit, null, 2),
  'utf8'
);

console.log('Saved all-159-pdfs-matched.json');

// Summarize
const unmapped = pdfAudit.filter(p => !p.currentMappedId);
console.log(`PDFs without currentMappedId: ${unmapped.length}`);
unmapped.forEach(p => {
  console.log(`- [${p.folder}] ${p.fileName}`);
  console.log(`  Best Candidate:`, p.bestManifestBook, `(score: ${p.matchScore})`);
});
