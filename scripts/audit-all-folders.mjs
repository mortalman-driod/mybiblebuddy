import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();
const manifestPath = path.join(rootDir, 'public', 'books-data', 'manifest.json');
const pdfUrlsPath = path.join(rootDir, 'public', 'books-data', 'pdf-urls.json');

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const pdfUrls = JSON.parse(fs.readFileSync(pdfUrlsPath, 'utf8'));

console.log('=== LIVE SITE AUDIT ===');
console.log(`Live site manifest books count: ${manifest.books.length}`);
console.log(`Mapped PDF URLs in pdf-urls.json: ${Object.keys(pdfUrls).length}`);

// Collect all mapped remote storage keys and relativePaths
const mappedPaths = new Set();
const mappedFileNames = new Set();
const mappedUrls = new Set();

for (const [id, entry] of Object.entries(pdfUrls)) {
  if (entry.relativePath) {
    mappedPaths.add(path.normalize(entry.relativePath).toLowerCase());
  }
  if (entry.fileName) {
    mappedFileNames.add(entry.fileName.toLowerCase());
  }
  if (entry.publicUrl) {
    mappedUrls.add(entry.publicUrl);
  }
}

// Top-level folders to audit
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

const folderReports = [];
let grandTotalPdfs = 0;
let totalUploadedOnSite = 0;
let totalMissing = 0;

for (const folderName of targetFolders) {
  const folderPath = path.join(rootDir, folderName);
  if (!fs.existsSync(folderPath)) {
    console.error(`Folder NOT found: ${folderName}`);
    continue;
  }

  const pdfFiles = [];
  function scan(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        scan(full);
      } else if (e.isFile() && e.name.toLowerCase().endsWith('.pdf')) {
        const stat = fs.statSync(full);
        pdfFiles.push({
          fullPath: full,
          relPath: path.relative(rootDir, full),
          fileName: e.name,
          sizeBytes: stat.size,
          sizeMb: (stat.size / 1024 / 1024).toFixed(2),
        });
      }
    }
  }
  scan(folderPath);

  grandTotalPdfs += pdfFiles.length;

  const auditedFiles = pdfFiles.map((p) => {
    const relNorm = path.normalize(p.relPath).toLowerCase();
    const fnNorm = p.fileName.toLowerCase();

    // Check if matched in pdfUrls by path or fileName
    let matchedEntry = null;
    let matchedBookId = null;

    for (const [id, entry] of Object.entries(pdfUrls)) {
      const entryRel = entry.relativePath
        ? path.normalize(entry.relativePath).toLowerCase()
        : '';
      const entryFn = entry.fileName ? entry.fileName.toLowerCase() : '';
      if (entryRel === relNorm || entryFn === fnNorm) {
        matchedEntry = entry;
        matchedBookId = id;
        break;
      }
    }

    // Also check if manifest has this book
    let manifestBook = null;
    if (matchedBookId) {
      manifestBook = manifest.books.find((b) => b.id === matchedBookId);
    } else {
      // Try to find in manifest by filename
      manifestBook = manifest.books.find(
        (b) =>
          b.pdfUrl &&
          (b.pdfUrl.toLowerCase().includes(p.fileName.toLowerCase()) ||
            p.fileName.toLowerCase().includes(b.title.toLowerCase().slice(0, 15)))
      );
    }

    const isOnSite = Boolean(matchedEntry && manifestBook && manifestBook.pdfUrl);
    if (isOnSite) {
      totalUploadedOnSite++;
    } else {
      totalMissing++;
    }

    return {
      fileName: p.fileName,
      relPath: p.relPath,
      sizeMb: p.sizeMb,
      sizeBytes: p.sizeBytes,
      bookId: matchedBookId || manifestBook?.id || 'NOT_MAPPED',
      manifestTitle: manifestBook?.title || 'NOT_IN_MANIFEST',
      manifestAuthor: manifestBook?.author || 'UNKNOWN',
      pdfUrl: manifestBook?.pdfUrl || matchedEntry?.publicUrl || null,
      isOnSite,
    };
  });

  folderReports.push({
    folder: folderName,
    totalPdfs: pdfFiles.length,
    uploadedCount: auditedFiles.filter((f) => f.isOnSite).length,
    missingCount: auditedFiles.filter((f) => !f.isOnSite).length,
    files: auditedFiles,
  });
}

console.log('\n=== FOLDER BY FOLDER BREAKDOWN ===');
for (const rep of folderReports) {
  console.log(`\n📁 [${rep.folder}]`);
  console.log(`   Total PDFs: ${rep.totalPdfs} | On Site: ${rep.uploadedCount} | Missing: ${rep.missingCount}`);
  if (rep.missingCount > 0) {
    console.log(`   ⚠️ MISSING FILES IN THIS FOLDER:`);
    rep.files
      .filter((f) => !f.isOnSite)
      .forEach((f) => {
        console.log(`      - ${f.fileName} (${f.sizeMb} MB) [Path: ${f.relPath}]`);
      });
  }
}

console.log('\n========================================');
console.log(`Grand Total PDFs across all 10 book folders: ${grandTotalPdfs}`);
console.log(`Total Uploaded and Verified On Site: ${totalUploadedOnSite}`);
console.log(`Total Missing / Unlinked: ${totalMissing}`);
console.log('========================================');

// Save detailed audit report to JSON
fs.writeFileSync(
  path.join(rootDir, 'audit-folder-research.json'),
  JSON.stringify(folderReports, null, 2),
  'utf8'
);
console.log('Detailed report saved to audit-folder-research.json');
