import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const rootDir = process.cwd();

function findAllPdfs(dir, list = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (
      entry.name === 'node_modules' ||
      entry.name === '.next' ||
      entry.name === '.git' ||
      entry.name === 'public' ||
      entry.name === 'src' ||
      entry.name === 'tests' ||
      entry.name === 'tmp'
    ) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      findAllPdfs(full, list);
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.pdf')) {
      const stat = fs.statSync(full);
      list.push({
        fullPath: full,
        relativePath: path.relative(rootDir, full),
        fileName: entry.name,
        sizeBytes: stat.size,
      });
    }
  }
  return list;
}

const all = findAllPdfs(rootDir);
console.log(`Total original PDFs found by scan: ${all.length}`);

// Load manifest & pdf-urls
const manifest = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'public', 'books-data', 'manifest.json'), 'utf8')
);
const pdfUrls = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'public', 'books-data', 'pdf-urls.json'), 'utf8')
);

const exactTable = [];

for (let i = 0; i < all.length; i++) {
  const p = all[i];
  const slugHash = crypto
    .createHash('sha1')
    .update(p.relativePath)
    .digest('hex')
    .slice(0, 10);
  const canonicalId = `bk-${i + 1}-${slugHash}`;

  const manifestBook = manifest.books.find((b) => b.id === canonicalId);
  const pdfUrlEntry = pdfUrls[canonicalId];

  exactTable.push({
    index: i + 1,
    canonicalId,
    relativePath: p.relativePath,
    fileName: p.fileName,
    sizeBytes: p.sizeBytes,
    inManifest: Boolean(manifestBook),
    manifestTitle: manifestBook?.title || null,
    manifestAuthor: manifestBook?.author || null,
    hasPdfUrl: Boolean(manifestBook?.pdfUrl || pdfUrlEntry?.publicUrl),
    pdfUrl: manifestBook?.pdfUrl || pdfUrlEntry?.publicUrl || null,
  });
}

fs.writeFileSync(
  path.join(rootDir, 'all-159-canonical-table.json'),
  JSON.stringify(exactTable, null, 2),
  'utf8'
);

console.log('Saved all-159-canonical-table.json');

// Check missing or unlinked
const missingFromManifest = exactTable.filter((e) => !e.inManifest);
const missingPdfUrl = exactTable.filter((e) => !e.hasPdfUrl);

console.log(`Missing from manifest: ${missingFromManifest.length}`);
missingFromManifest.forEach((m) => {
  console.log(`  - [${m.canonicalId}] ${m.relativePath} (${m.fileName})`);
});

console.log(`Missing PDF URL: ${missingPdfUrl.length}`);
missingPdfUrl.forEach((m) => {
  console.log(`  - [${m.canonicalId}] ${m.relativePath} (${m.fileName})`);
});
