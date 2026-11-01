import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();
const manifestPath = path.join(rootDir, 'public', 'books-data', 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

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

// Helper to normalize strings for comparison
function clean(str) {
  return str
    .toLowerCase()
    .replace(/\(naijasermons\.com\.ng\)/gi, '')
    .replace(/naijasermons/gi, '')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const comprehensiveFolderAudit = [];

for (const folderName of targetFolders) {
  const folderPath = path.join(rootDir, folderName);
  const pdfs = [];

  function scan(dir) {
    const list = fs.readdirSync(dir, { withFileTypes: true });
    for (const item of list) {
      const full = path.join(dir, item.name);
      if (item.isDirectory()) scan(full);
      else if (item.name.toLowerCase().endsWith('.pdf')) {
        pdfs.push({
          relPath: path.relative(rootDir, full),
          fullPath: full,
          fileName: item.name,
          sizeBytes: fs.statSync(full).size,
        });
      }
    }
  }
  scan(folderPath);

  // For each PDF in this folder, match against manifest books in the corresponding category
  const bookMatches = pdfs.map((pdf) => {
    const cleanFn = clean(pdf.fileName);
    const fnWords = cleanFn.split(' ').filter((w) => w.length > 2);

    let bestMatch = null;
    let highestScore = 0;

    for (const book of manifest.books) {
      const cleanTitle = clean(book.title);
      const cleanAuthor = clean(book.author);
      const titleWords = cleanTitle.split(' ').filter((w) => w.length > 2);
      const authorWords = cleanAuthor.split(' ').filter((w) => w.length > 2);

      let score = 0;
      if (cleanFn.includes(cleanTitle)) score += 50;
      if (cleanTitle.includes(cleanFn)) score += 40;

      // Match words in title
      const matchedTitleWords = titleWords.filter((w) => cleanFn.includes(w));
      if (titleWords.length > 0) {
        score += (matchedTitleWords.length / titleWords.length) * 30;
      }

      // Match author
      const matchedAuthorWords = authorWords.filter((w) => cleanFn.includes(w));
      if (authorWords.length > 0) {
        score += (matchedAuthorWords.length / authorWords.length) * 20;
      }

      if (score > highestScore) {
        highestScore = score;
        bestMatch = book;
      }
    }

    return {
      fileName: pdf.fileName,
      relPath: pdf.relPath,
      sizeBytes: pdf.sizeBytes,
      matchedBookId: bestMatch ? bestMatch.id : null,
      matchedTitle: bestMatch ? bestMatch.title : null,
      matchedAuthor: bestMatch ? bestMatch.author : null,
      score: highestScore,
      currentPdfUrl: bestMatch ? bestMatch.pdfUrl : null,
    };
  });

  comprehensiveFolderAudit.push({
    folder: folderName,
    count: pdfs.length,
    matches: bookMatches,
  });
}

fs.writeFileSync(
  path.join(rootDir, 'comprehensive-folder-audit.json'),
  JSON.stringify(comprehensiveFolderAudit, null, 2),
  'utf8'
);

console.log('=== COMPREHENSIVE FOLDER AUDIT ===');
for (const f of comprehensiveFolderAudit) {
  console.log(`\n📁 ${f.folder} (${f.count} PDFs)`);
  for (const m of f.matches) {
    console.log(`   - PDF: ${m.fileName}`);
    console.log(`     -> Matched Book: [${m.matchedBookId}] "${m.matchedTitle}" by ${m.matchedAuthor} (Score: ${m.score.toFixed(1)})`);
  }
}
