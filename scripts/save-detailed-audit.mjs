import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();
const manifest = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'public', 'books-data', 'manifest.json'), 'utf8')
);
const pdfUrls = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'public', 'books-data', 'pdf-urls.json'), 'utf8')
);

const folders = [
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

const folderDetails = [];

for (const folder of folders) {
  const fPath = path.join(rootDir, folder);
  const files = [];

  function scan(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) scan(full);
      else if (e.name.toLowerCase().endsWith('.pdf')) {
        files.push({
          full,
          rel: path.relative(rootDir, full),
          name: e.name,
          size: fs.statSync(full).size,
        });
      }
    }
  }
  scan(fPath);

  const fileAudits = files.map((f, i) => {
    let matchedId = null;
    let mappedPdfUrl = null;
    let mappedFileName = null;

    for (const [id, entry] of Object.entries(pdfUrls)) {
      if (
        entry.fileName === f.name ||
        path.normalize(entry.relativePath || '').toLowerCase() === path.normalize(f.rel).toLowerCase()
      ) {
        matchedId = id;
        mappedPdfUrl = entry.publicUrl;
        mappedFileName = entry.fileName;
        break;
      }
    }

    const mBook = matchedId ? manifest.books.find((b) => b.id === matchedId) : null;

    return {
      index: i + 1,
      fileName: f.name,
      relPath: f.rel,
      sizeMb: (f.size / (1024 * 1024)).toFixed(2),
      isUploaded: Boolean(mappedPdfUrl),
      mappedBookId: matchedId,
      mappedManifestTitle: mBook?.title || null,
      mappedManifestAuthor: mBook?.author || null,
      pdfUrl: mappedPdfUrl,
    };
  });

  folderDetails.push({
    folder,
    count: files.length,
    uploadedCount: fileAudits.filter((a) => a.isUploaded).length,
    unmappedCount: fileAudits.filter((a) => !a.isUploaded).length,
    files: fileAudits,
  });
}

fs.writeFileSync(
  path.join(rootDir, 'folder-detailed-audit.json'),
  JSON.stringify(folderDetails, null, 2),
  'utf8'
);

console.log('Saved folder-detailed-audit.json');

// Print summary
console.log('=== SUMMARY PER FOLDER ===');
let totalPdfs = 0;
let totalUploaded = 0;
let totalUnmapped = 0;

for (const fd of folderDetails) {
  totalPdfs += fd.count;
  totalUploaded += fd.uploadedCount;
  totalUnmapped += fd.unmappedCount;
  console.log(`${fd.folder}: ${fd.count} total | ${fd.uploadedCount} uploaded | ${fd.unmappedCount} unmapped`);
}

console.log(`\nTOTAL: ${totalPdfs} PDFs | ${totalUploaded} uploaded | ${totalUnmapped} unmapped`);
