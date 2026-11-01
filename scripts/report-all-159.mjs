import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();
const manifest = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'public', 'books-data', 'manifest.json'), 'utf8')
);
const pdfUrls = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'public', 'books-data', 'pdf-urls.json'), 'utf8')
);

// Group all 159 local PDFs by the 10 folders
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

const report = [];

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

  report.push({
    folder,
    count: files.length,
    files,
  });
}

console.log('=== EXACT BREAKDOWN OF ALL 159 LOCAL PDF BOOKS ===\n');
let totalScanned = 0;

for (const r of report) {
  totalScanned += r.count;
  console.log(`📁 ${r.folder}: ${r.count} Books`);
  r.files.forEach((f, idx) => {
    // Check if uploaded in pdfUrls or Supabase
    let matchedId = null;
    let publicUrl = null;

    for (const [id, entry] of Object.entries(pdfUrls)) {
      if (
        entry.fileName === f.name ||
        path.normalize(entry.relativePath || '').toLowerCase() === path.normalize(f.rel).toLowerCase()
      ) {
        matchedId = id;
        publicUrl = entry.publicUrl;
        break;
      }
    }

    // Also find in manifest
    const mBook = matchedId ? manifest.books.find(b => b.id === matchedId) : null;

    console.log(
      `   ${idx + 1}. ${f.name} (${(f.size / 1024 / 1024).toFixed(2)} MB)`
    );
    if (publicUrl) {
      console.log(`      ✓ Uploaded to Supabase & On Site: [${matchedId}] "${mBook?.title || 'Title'}"`);
      console.log(`        URL: ${publicUrl}`);
    } else {
      console.log(`      ✗ NOT CURRENTLY MAPPED IN pdf-urls.json!`);
    }
  });
  console.log('');
}

console.log(`Total PDF books across all folders: ${totalScanned}`);
