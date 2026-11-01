import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL =
  process.env.SUPABASE_URL || 'https://fkhqmyvuizoddnztphfu.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY || '';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
const BUCKET_NAME = 'books-pdf';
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

// Helper to clean names for accurate title matching
function clean(str) {
  return (str || '')
    .toLowerCase()
    .replace(/\(naijasermons\.com\.ng\)/gi, '')
    .replace(/naijasermons/gi, '')
    .replace(/\[roberts_liardon\]/gi, '')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function uploadPdf(storageKey, buffer) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const { error } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(storageKey, buffer, {
          contentType: 'application/pdf',
          upsert: true,
          cacheControl: '31536000',
        });
      if (!error) return true;
      console.warn(`Attempt ${attempt} error for ${storageKey}: ${error.message}`);
    } catch (e) {
      console.warn(`Attempt ${attempt} failed: ${e.message}`);
    }
    await new Promise((r) => setTimeout(r, 1000 * attempt));
  }
  return false;
}

async function main() {
  console.log('=== THOROUGH AUDIT & RECONCILIATION OF VOIP-DATA BOOKS ===\n');

  const manifestPath = path.join(rootDir, 'public', 'books-data', 'manifest.json');
  const pdfUrlsPath = path.join(rootDir, 'public', 'books-data', 'pdf-urls.json');

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const pdfUrls = JSON.parse(fs.readFileSync(pdfUrlsPath, 'utf8'));

  // Collect all 159 PDF files in voip-data
  const allDiskPdfs = [];
  for (const folder of targetFolders) {
    const fPath = path.join(rootDir, folder);
    function scan(dir) {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) scan(full);
        else if (e.name.toLowerCase().endsWith('.pdf')) {
          allDiskPdfs.push({
            topFolder: folder,
            fullPath: full,
            relPath: path.relative(rootDir, full),
            fileName: e.name,
            sizeBytes: fs.statSync(full).size,
          });
        }
      }
    }
    scan(fPath);
  }

  console.log(`Found ${allDiskPdfs.length} total PDF files across all 10 folders.\n`);

  // Explicit mappings for files that have special naming on disk
  const SPECIAL_MAP = {
    // Healing: Oral Roberts classic
    'Oral Roberts - If You Need Healing Do These Things (Naijasermons.com.ng).pdf': {
      title: 'If You Need Healing Do These Things',
      author: 'Oral Roberts',
      category: 'healing',
    },
    // Faith
    'Kenneth E Hagin - FAITH By Saying and Praying (Naijasermons.com.ng).pdf': {
      title: 'Faith by Saying and Praying',
      author: 'Kenneth E. Hagin',
      category: 'faith',
    },
    // God's Generals
    "God's Generals Roberts Liardon (Naijasermons.com.ng).pdf": {
      title: "God's Generals: Why They Succeeded and Why Some Failed",
      author: 'Roberts Liardon',
      category: 'gods-generals',
    },
    "God's_Generals__The_Martyrs (Naijasermons.com.ng).pdf": {
      title: "God's Generals: The Martyrs",
      author: 'Roberts Liardon',
      category: 'gods-generals',
    },
    // Holy Spirit
    'Baptism in thhe Holy Spirit Derek Prince (Naijasermons.com.ng).pdf': {
      title: 'Baptism in the Holy Spirit',
      author: 'Derek Prince',
      category: 'holy-spirit',
    },
    'Holy Spirit my senior partner - Yonggi cho (Naijasermons.com.ng).pdf': {
      title: 'The Holy Spirit, My Senior Partner',
      author: 'David Yonggi Cho',
      category: 'holy-spirit',
    },
    'Kenneth_E_Hagin_Seven_Vital_Steps to Receiving the Holy Spirit (Naijasermons.com.ng).pdf': {
      title: '7 Vital Steps to Receiving the Holy Spirit',
      author: 'Kenneth E. Hagin',
      category: 'holy-spirit',
    },
    'The Holy Spirit, Governor of the Kingdom-Dr. Myles Munroe (Naijasermons.com.ng).pdf': {
      title: 'The Holy Spirit, Governor of the Kingdom',
      author: 'Dr. Myles Munroe',
      category: 'holy-spirit',
    },
    'The Reality of the Person of the Holy Spirit - Howard-Browne (Naijasermons.com.ng).pdf': {
      title: 'The Reality of the Person of the Holy Spirit',
      author: 'Rodney Howard-Browne',
      category: 'holy-spirit',
    },
  };

  // For each disk PDF, determine the exact manifest book
  const uploadsQueue = [];
  const folderSummaries = {};

  for (const diskPdf of allDiskPdfs) {
    const fn = diskPdf.fileName;
    const cleanFn = clean(fn);
    const top = diskPdf.topFolder;
    if (!folderSummaries[top]) {
      folderSummaries[top] = { total: 0, mapped: 0, files: [] };
    }
    folderSummaries[top].total++;

    // Find best manifest book
    let targetBook = null;

    // Check special map
    if (SPECIAL_MAP[fn]) {
      const spec = SPECIAL_MAP[fn];
      targetBook = manifest.books.find(
        (b) => clean(b.title) === clean(spec.title) && clean(b.author).includes(clean(spec.author).split(' ').pop())
      );
      if (!targetBook) {
        // Find by title words
        targetBook = manifest.books.find(
          (b) => clean(b.title).includes(clean(spec.title)) || clean(spec.title).includes(clean(b.title))
        );
      }
    }

    if (!targetBook) {
      // Find book in manifest whose title/author best matches this PDF filename
      let bestScore = 0;
      for (const b of manifest.books) {
        const cTitle = clean(b.title);
        const cAuthor = clean(b.author);
        const words = cTitle.split(' ').filter((w) => w.length > 2);
        const matched = words.filter((w) => cleanFn.includes(w));
        let score = (matched.length / Math.max(1, words.length)) * 50;
        if (cleanFn.includes(cTitle)) score += 40;
        const authorLast = cAuthor.split(' ').pop();
        if (authorLast && cleanFn.includes(authorLast)) score += 20;

        if (score > bestScore) {
          bestScore = score;
          targetBook = b;
        }
      }
    }

    if (targetBook) {
      folderSummaries[top].mapped++;
      const storageKey = `${targetBook.id}.pdf`;
      const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET_NAME}/${storageKey}`;

      uploadsQueue.push({
        diskPdf,
        targetBook,
        storageKey,
        publicUrl,
      });

      folderSummaries[top].files.push({
        fileName: fn,
        bookId: targetBook.id,
        title: targetBook.title,
        author: targetBook.author,
        publicUrl,
        sizeMb: (diskPdf.sizeBytes / 1024 / 1024).toFixed(2),
      });
    } else {
      console.warn(`Unmatched file on disk: ${fn}`);
    }
  }

  console.log('=== FOLDER RESEARCH RESULTS ===');
  for (const [folder, data] of Object.entries(folderSummaries)) {
    console.log(`\n📁 ${folder}: ${data.mapped} / ${data.total} Books Mapped`);
    data.files.forEach((f, idx) => {
      console.log(`   ${idx + 1}. ${f.fileName} (${f.sizeMb} MB) -> [${f.bookId}] "${f.title}" by ${f.author}`);
    });
  }

  console.log('\n=== STEP 2: Uploading authentic PDFs and syncing URLs ===');
  let uploadedCount = 0;
  for (let i = 0; i < uploadsQueue.length; i++) {
    const item = uploadsQueue[i];
    const { diskPdf, targetBook, storageKey, publicUrl } = item;

    // Check if we need to upload
    const existing = pdfUrls[targetBook.id];
    const needsUpload = !existing || existing.sizeBytes !== diskPdf.sizeBytes;

    if (needsUpload) {
      console.log(`[${i + 1}/${uploadsQueue.length}] Uploading authentic PDF for "${targetBook.title}" (${(diskPdf.sizeBytes / 1024 / 1024).toFixed(2)} MB)...`);
      const buf = fs.readFileSync(diskPdf.fullPath);
      const ok = await uploadPdf(storageKey, buf);
      if (!ok) {
        console.error(`FAILED to upload ${storageKey}`);
      } else {
        uploadedCount++;
      }
    }

    // Update manifest book
    targetBook.pdfUrl = publicUrl;
    targetBook.hasOriginalPdf = true;
    targetBook.originalSizeBytes = diskPdf.sizeBytes;

    // Update pdfUrls entry
    pdfUrls[targetBook.id] = {
      bookId: targetBook.id,
      fileName: diskPdf.fileName,
      sizeBytes: diskPdf.sizeBytes,
      publicUrl,
      relativePath: diskPdf.relPath,
    };
  }

  console.log(`\nUpload process finished. Uploaded ${uploadedCount} updated PDFs.`);

  // Save manifest.json and pdf-urls.json
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  fs.writeFileSync(pdfUrlsPath, JSON.stringify(pdfUrls, null, 2), 'utf8');
  console.log(`Saved updated manifest.json (${manifest.books.length} books)`);
  console.log(`Saved updated pdf-urls.json (${Object.keys(pdfUrls).length} mapped PDFs)`);

  console.log('\n=== STEP 3: Automated HTTP Verification of all books ===');
  let validCount = 0;
  let failCount = 0;

  for (const b of manifest.books) {
    try {
      const res = await fetch(b.pdfUrl, { method: 'HEAD' });
      if (res.status === 200) {
        validCount++;
      } else {
        console.error(`FAIL: ${b.id} returned HTTP ${res.status}`);
        failCount++;
      }
    } catch (e) {
      console.error(`ERROR: ${b.id} failed: ${e.message}`);
      failCount++;
    }
  }

  console.log(`\nVerified ${validCount} / ${manifest.books.length} books with HTTP 200 OK.`);
  if (failCount === 0) {
    console.log('SUCCESS! Every single book on the site is 100% verified and active!');
  } else {
    throw new Error(`Verification failed on ${failCount} books.`);
  }
}

main().catch((err) => {
  console.error('Fatal reconciliation error:', err);
  process.exit(1);
});
