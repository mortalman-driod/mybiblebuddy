import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL =
  process.env.SUPABASE_URL || 'https://fkhqmyvuizoddnztphfu.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY || '';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
const BUCKET_NAME = 'books-pdf';
const rootDir = process.cwd();

// Explicit mapping of books to their authentic local PDF files
const BOOKS_TO_UPLOAD = [
  {
    id: 'bk-114-96a636db93',
    rel: 'Books on the HOLY SPIRIT/HOLY SPIRIT/Bonnke_Baptism In The Holy Spirit (Naijasermons.com.ng).pdf',
  },
  {
    id: 'bk-121-ed47a5f709',
    rel: 'Books on the HOLY SPIRIT/HOLY SPIRIT/How You Can Be Led By The Spirit of God By Kenneth E. Hagin (Naijasermons.com.ng).pdf',
  },
  {
    id: 'bk-122-c30133a523',
    rel: 'Books on the HOLY SPIRIT/HOLY SPIRIT/John G Lake The Baptism in the Holy Ghost (Naijasermons.com.ng).pdf',
  },
  {
    id: 'bk-126-92607d1e0a',
    rel: 'Books on the HOLY SPIRIT/HOLY SPIRIT/Kenneth E Hagin - The Bible Evidence of the Baptism of the Holy Spirit (Naijasermons.com.ng).pdf',
  },
  {
    id: 'bk-129-31730e35ba',
    rel: 'Books on the HOLY SPIRIT/HOLY SPIRIT/Kenneth-E-Hagin-WhyTongues (Naijasermons.com.ng).pdf',
  },
  {
    id: 'bk-136-7a54cf0ff3',
    rel: 'Books on the HOLY SPIRIT/HOLY SPIRIT/Seven Things the Holy Spirit Wi - Chris Oyakhilome (Naijasermons.com.ng).pdf',
  },
  {
    id: 'bk-140-d2069b1b75',
    rel: "Books on the HOLY SPIRIT/HOLY SPIRIT/The_Holy_Spirit_Activating_God's power in your life_-_Billy_Graham (Naijasermons.com.ng).pdf",
  },
  {
    id: 'bk-141-8898ebfd84',
    rel: 'Books on the HOLY SPIRIT/HOLY SPIRIT/The Holy Spirit and His Gifts - Kenneth E. Hagin (Naijasermons.com.ng).pdf',
  },
  {
    id: 'bk-142-1ea7ed2fcf',
    rel: 'Books on the HOLY SPIRIT/HOLY SPIRIT/The Holy Spirit in the Now I - Oral Roberts (Naijasermons.com.ng).pdf',
  },
  {
    id: 'bk-143-c2425a2486',
    rel: 'Books on the HOLY SPIRIT/HOLY SPIRIT/The Holy Spirit in the Now II - Oral Roberts (Naijasermons.com.ng).pdf',
  },
  {
    id: 'bk-144-af91ebf0b5',
    rel: 'Books on the HOLY SPIRIT/HOLY SPIRIT/The Holy Spirit in the Now III - Oral Roberts (Naijasermons.com.ng).pdf',
  },
  {
    id: 'bk-145-1670ef4650',
    rel: 'Books on the HOLY SPIRIT/HOLY SPIRIT/The Holy Spirit in the Now V - Oral Roberts (Naijasermons.com.ng).pdf',
  },
  {
    id: 'bk-148-8ea564bbef',
    rel: 'Books on the HOLY SPIRIT/HOLY SPIRIT/The Most Important Person on Ea - Myles Munroe (Naijasermons.com.ng).pdf',
  },
  {
    id: 'bk-149-48961d469f',
    rel: 'Books on the HOLY SPIRIT/HOLY SPIRIT/The New You & The Holy Spirit - Andrew Wommack (Naijasermons.com.ng).pdf',
  },
  {
    id: 'bk-158-2e3cd4ccaa',
    rel: 'Books on the HOLY SPIRIT/HOLY SPIRIT/Your Power In The Holy Spirit - John G. Lake (Naijasermons.com.ng).pdf',
  },
  {
    id: 'bk-61-126784f7e1',
    rel: 'Books on FAITH/FAITH/How to Make Your Faith Work - Chris Oyakhilome (Naijasermons.com.ng).pdf',
  },
  {
    id: 'bk-62-1a0bfb0fa7',
    rel: 'Books on FAITH/FAITH/HOW TO MAKE YOUR FAITH WORK DAG HEWARDS MILLS (Naijasermons.com.ng).pdf',
  },
  {
    id: 'bk-67-8382dd8cf6',
    rel: 'Books on FAITH/FAITH/Kenneth-E-Hagin-Exceedingly Growing Faith (Naijasermons.com.ng).pdf',
  },
  {
    id: 'bk-74-b808cee65e',
    rel: "Books on GOD'S GENERALS/GOD'S GENERALS/Gods Generals_ Why They Succeed - Roberts Liardon (Naijasermons.com.ng).pdf",
  },
  {
    id: 'bk-81-890f06e2b7',
    rel: "Books on GOD'S GENERALS/GOD'S GENERALS/God's Generals_ The Martyrs - Roberts Liardon (Naijasermons.com.ng).pdf",
  },
  {
    id: 'bk-91-d6f925cf75',
    rel: 'Books on HEALING/HEALING/Healing The Sick T L Osborn (Naijasermons.com.ng).pdf',
  },
  {
    id: 'bk-94-4cca45a62f',
    rel: 'Books on HEALING/HEALING/John G Lake On Healing - John G. Lake (Naijasermons.com.ng).pdf',
  },
  {
    id: 'bk-95-eacacf5336',
    rel: 'Books on HEALING/HEALING/Kenneth E Hagin - Healing Belongs to Us (Naijasermons.com.ng).pdf',
  },
  {
    id: 'bk-97-ea2f84f1de',
    rel: 'Books on HEALING/HEALING/Kenneth E Hagin - The Key to Scriptural Healing (Naijasermons.com.ng).pdf',
  },
];

const REMOVED_BOOK_IDS = [
  'bk-99-0848043e3e', // 23 Minutes in Hell - Bill Wiese (No PDF exists; was corrupted duplicate)
  'bk-92-a254d2ae02', // Healing the Sick - T.L. Osborn (Corrupt duplicate of Kenneth Hagin's Healing Belongs to Us)
];

async function uploadPdf(remoteStorageKey, buffer) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const { error } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(remoteStorageKey, buffer, {
          contentType: 'application/pdf',
          upsert: true,
          cacheControl: '31536000',
        });
      if (!error) return true;
      console.warn(`Attempt ${attempt} warning for ${remoteStorageKey}: ${error.message}`);
    } catch (e) {
      console.warn(`Attempt ${attempt} error for ${remoteStorageKey}: ${e.message}`);
    }
    await new Promise((r) => setTimeout(r, 1200 * attempt));
  }
  return false;
}

async function main() {
  console.log('=== Step 1: Uploading missing and corrected original PDFs to Supabase ===');
  const manifestPath = path.join(rootDir, 'public', 'books-data', 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  const pdfUrlsPath = path.join(rootDir, 'public', 'books-data', 'pdf-urls.json');
  const pdfUrls = JSON.parse(fs.readFileSync(pdfUrlsPath, 'utf8'));

  for (let i = 0; i < BOOKS_TO_UPLOAD.length; i++) {
    const item = BOOKS_TO_UPLOAD[i];
    const fullPath = path.join(rootDir, item.rel);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`Local PDF file does not exist: ${fullPath}`);
    }
    const stat = fs.statSync(fullPath);
    const remoteKey = `${item.id}.pdf`;
    const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET_NAME}/${remoteKey}`;
    const sizeMb = (stat.size / 1024 / 1024).toFixed(2);

    console.log(`[${i + 1}/${BOOKS_TO_UPLOAD.length}] Uploading ${item.id} (${sizeMb} MB) -> ${path.basename(fullPath)}`);
    const buffer = fs.readFileSync(fullPath);
    const success = await uploadPdf(remoteKey, buffer);

    if (!success) {
      throw new Error(`Failed to upload ${item.id} to Supabase!`);
    }

    // Update manifest book
    const mBook = manifest.books.find((b) => b.id === item.id);
    if (mBook) {
      mBook.pdfUrl = publicUrl;
      mBook.hasOriginalPdf = true;
      mBook.originalSizeBytes = stat.size;
    }

    // Update pdf-urls mapping
    pdfUrls[item.id] = {
      bookId: item.id,
      fileName: path.basename(fullPath),
      sizeBytes: stat.size,
      publicUrl,
      relativePath: item.rel,
    };
  }

  console.log('\n=== Step 2: Purging unavailable/corrupt books from manifest ===');
  console.log(`Original books in manifest: ${manifest.books.length}`);

  for (const deadId of REMOVED_BOOK_IDS) {
    const jsonPath = path.join(rootDir, 'public', 'books-data', 'books', `${deadId}.json`);
    if (fs.existsSync(jsonPath)) {
      fs.unlinkSync(jsonPath);
      console.log(`Deleted stale book data: ${jsonPath}`);
    }
    delete pdfUrls[deadId];
  }

  // Filter out removed books and clean manifest
  manifest.books = manifest.books.filter((b) => !REMOVED_BOOK_IDS.includes(b.id));
  console.log(`Manifest books after removing dead entries: ${manifest.books.length}`);

  // Clean any non-manifest orphan keys from pdfUrls
  const manifestIdSet = new Set(manifest.books.map((b) => b.id));
  for (const k of Object.keys(pdfUrls)) {
    if (!manifestIdSet.has(k)) {
      delete pdfUrls[k];
    }
  }

  // Ensure every book has pdfUrl set from pdfUrls if available
  let missingPdfCount = 0;
  for (const b of manifest.books) {
    if (pdfUrls[b.id]) {
      b.pdfUrl = pdfUrls[b.id].publicUrl;
      b.hasOriginalPdf = true;
      b.originalSizeBytes = pdfUrls[b.id].sizeBytes;
    }
    if (!b.pdfUrl || !b.hasOriginalPdf) {
      console.error(`Book still missing PDF: ${b.id} | ${b.title}`);
      missingPdfCount++;
    }
  }

  if (missingPdfCount > 0) {
    throw new Error(`Aborting: ${missingPdfCount} books still lack an authentic PDF!`);
  }

  // Save manifest.json and pdf-urls.json
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  fs.writeFileSync(pdfUrlsPath, JSON.stringify(pdfUrls, null, 2), 'utf8');
  console.log(`\nUpdated manifest.json (${manifest.books.length} books)`);
  console.log(`Updated pdf-urls.json (${Object.keys(pdfUrls).length} mapped PDFs)`);

  console.log('\n=== Step 3: Verifying every single book URL via HTTP HEAD ===');
  let checked = 0;
  let failed = 0;

  for (const b of manifest.books) {
    try {
      const res = await fetch(b.pdfUrl, { method: 'HEAD' });
      if (res.status === 200) {
        checked++;
      } else {
        console.error(`FAIL: ${b.id} (${b.title}) returned HTTP ${res.status}`);
        failed++;
      }
    } catch (err) {
      console.error(`ERROR: ${b.id} fetch failed: ${err.message}`);
      failed++;
    }
  }

  console.log(`\n=== Verification Summary ===`);
  console.log(`Total verified books: ${checked} / ${manifest.books.length}`);
  console.log(`Failed books: ${failed}`);

  if (failed === 0) {
    console.log(`SUCCESS! 100% of books in library catalog have verified, working original PDFs!`);
  } else {
    throw new Error(`Verification failed: ${failed} books failed HEAD request!`);
  }
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
