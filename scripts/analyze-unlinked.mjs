import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();
const manifestPath = path.join(rootDir, 'public', 'books-data', 'manifest.json');
const pdfUrlsPath = path.join(rootDir, 'public', 'books-data', 'pdf-urls.json');

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const pdfUrls = JSON.parse(fs.readFileSync(pdfUrlsPath, 'utf8'));

const unlinkedFiles = [
  {
    folder: 'Books on FAITH/FAITH',
    file: 'Kenneth E Hagin - FAITH By Saying and Praying (Naijasermons.com.ng).pdf',
  },
  {
    folder: "Books on GOD'S GENERALS/GOD'S GENERALS",
    file: "God's Generals Roberts Liardon (Naijasermons.com.ng).pdf",
  },
  {
    folder: "Books on GOD'S GENERALS/GOD'S GENERALS",
    file: "God's_Generals__The_Martyrs (Naijasermons.com.ng).pdf",
  },
  {
    folder: 'Books on HEALING/HEALING',
    file: 'Healing - Charles and Frances Hunter (Naijasermons.com.ng).pdf',
  },
  {
    folder: 'Books on HEALING/HEALING',
    file: 'Healing-Belongs-to-Us (Naijasermons.com.ng).pdf',
  },
  {
    folder: 'Books on the HOLY SPIRIT/HOLY SPIRIT',
    file: 'Baptism in thhe Holy Spirit Derek Prince (Naijasermons.com.ng).pdf',
  },
  {
    folder: 'Books on the HOLY SPIRIT/HOLY SPIRIT',
    file: 'Holy Spirit my senior partner - Yonggi cho (Naijasermons.com.ng).pdf',
  },
  {
    folder: 'Books on the HOLY SPIRIT/HOLY SPIRIT',
    file: 'Kenneth_E_Hagin_Seven_Vital_Steps to Receiving the Holy Spirit (Naijasermons.com.ng).pdf',
  },
  {
    folder: 'Books on the HOLY SPIRIT/HOLY SPIRIT',
    file: 'The Holy Spirit, Governor of the Kingdom-Dr. Myles Munroe (Naijasermons.com.ng).pdf',
  },
  {
    folder: 'Books on the HOLY SPIRIT/HOLY SPIRIT',
    file: 'The Reality of the Person of the Holy Spirit - Howard-Browne (Naijasermons.com.ng).pdf',
  },
];

console.log('=== ANALYZING 10 UNLINKED FILES ===\n');

for (const item of unlinkedFiles) {
  const full = path.join(rootDir, item.folder, item.file);
  const exists = fs.existsSync(full);
  const size = exists ? fs.statSync(full).size : 0;
  console.log(`FILE: ${item.file}`);
  console.log(`Path: ${item.folder}/${item.file} (${(size / 1024 / 1024).toFixed(2)} MB)`);

  // Check against all manifest books
  const fnClean = item.file.toLowerCase().replace(/[^a-z0-9]/g, ' ');
  const words = fnClean.split(/\s+/).filter((w) => w.length > 3 && !['naijasermons', 'holy', 'spirit', 'general', 'generals', 'com', 'ng'].includes(w));

  const candidates = manifest.books.filter((b) => {
    const bTitleClean = b.title.toLowerCase().replace(/[^a-z0-9]/g, ' ');
    const bAuthorClean = b.author.toLowerCase().replace(/[^a-z0-9]/g, ' ');
    const matchCount = words.filter((w) => bTitleClean.includes(w) || bAuthorClean.includes(w)).length;
    return matchCount >= Math.min(2, words.length);
  });

  if (candidates.length > 0) {
    for (const c of candidates) {
      console.log(`  -> Manifest Candidate: [${c.id}] "${c.title}" by ${c.author}`);
      console.log(`     Has PDF URL: ${c.pdfUrl}`);
      console.log(`     Mapped in pdf-urls.json: ${pdfUrls[c.id]?.fileName || 'none'}`);
    }
  } else {
    console.log('  -> NO MATCHING BOOK IN MANIFEST! (This is a book present on disk that is NOT yet in the catalog)');
  }
  console.log('');
}
