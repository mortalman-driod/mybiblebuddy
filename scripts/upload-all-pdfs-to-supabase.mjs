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

function findAllPdfs(dir, list = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (
      entry.name === 'node_modules' ||
      entry.name === '.next' ||
      entry.name === '.git' ||
      entry.name === 'public' ||
      entry.name === 'src' ||
      entry.name === 'tests'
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

function sanitizeStorageKey(str) {
  return str.replace(/[^a-zA-Z0-9._-]/g, '_');
}

async function ensureBucket() {
  const { data: buckets, error: listErr } =
    await supabase.storage.listBuckets();
  if (listErr) {
    throw new Error(`Failed to list buckets: ${listErr.message}`);
  }

  const found = (buckets || []).some((b) => b.name === BUCKET_NAME);
  if (!found) {
    console.log(`Creating public bucket '${BUCKET_NAME}'...`);
    const { error: createErr } = await supabase.storage.createBucket(
      BUCKET_NAME,
      {
        public: true,
        fileSizeLimit: 52428800, // 50MB
        allowedMimeTypes: ['application/pdf'],
      }
    );
    if (createErr) {
      throw new Error(`Failed to create bucket: ${createErr.message}`);
    }
    console.log(`Bucket '${BUCKET_NAME}' created successfully.`);
  } else {
    console.log(`Bucket '${BUCKET_NAME}' already exists and is ready.`);
  }
}

async function uploadPdfWithRetry(remotePath, fileBuffer, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const { error } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(remotePath, fileBuffer, {
          contentType: 'application/pdf',
          upsert: true,
          cacheControl: '31536000', // 1 year cache for static book assets
        });

      if (!error) return true;
      console.warn(`\n  Upload attempt ${attempt} warning for ${remotePath}: ${error.message}`);
    } catch (err) {
      console.warn(`\n  Upload attempt ${attempt} error for ${remotePath}: ${err.message}`);
    }
    if (attempt < retries) {
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
  return false;
}

async function main() {
  console.log('--- Moving Unaltered PDFs to Supabase Storage ---');
  await ensureBucket();

  const manifestPath = path.join(rootDir, 'public', 'books-data', 'manifest.json');
  let manifest = { books: [] };
  if (fs.existsSync(manifestPath)) {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  }

  const allPdfs = findAllPdfs(rootDir);
  console.log(`Found ${allPdfs.length} original PDF files in workspace.`);

  // Build mapping from sha1 slug & index to bookId
  const pdfMapping = [];
  for (let i = 0; i < allPdfs.length; i++) {
    const pdf = allPdfs[i];
    const slugHash = crypto
      .createHash('sha1')
      .update(pdf.relativePath)
      .digest('hex')
      .slice(0, 10);
    const computedId = `bk-${i + 1}-${slugHash}`;

    // Look for matching book in manifest
    const manifestBook = manifest.books.find(
      (b) =>
        b.id === computedId ||
        b.contentHash === slugHash ||
        pdf.fileName.toLowerCase().includes(b.title.toLowerCase().slice(0, 15))
    );

    const bookId = manifestBook ? manifestBook.id : computedId;
    const cleanFileName = sanitizeStorageKey(pdf.fileName);
    const storagePath = `${bookId}.pdf`;

    pdfMapping.push({
      pdf,
      bookId,
      manifestBook,
      cleanFileName,
      storagePath,
    });
  }

  const totalBytes = allPdfs.reduce((sum, p) => sum + p.sizeBytes, 0);
  console.log(
    `Total payload to upload: ${(totalBytes / (1024 * 1024)).toFixed(2)} MB across ${allPdfs.length} books.`
  );

  const urlMap = {};
  let uploadedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;
  let bytesDone = 0;

  for (let i = 0; i < pdfMapping.length; i++) {
    const item = pdfMapping[i];
    const { pdf, bookId, manifestBook, storagePath } = item;
    const sizeMb = (pdf.sizeBytes / (1024 * 1024)).toFixed(2);
    const percentOverall = Math.round((bytesDone / totalBytes) * 100);

    const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET_NAME}/${storagePath}`;

    process.stdout.write(
      `[${i + 1}/${pdfMapping.length}] (${percentOverall}%) Uploading ${pdf.fileName.slice(0, 36)}... (${sizeMb} MB)\r`
    );

    const fileBuffer = fs.readFileSync(pdf.fullPath);
    const success = await uploadPdfWithRetry(storagePath, fileBuffer);

    if (success) {
      uploadedCount++;
      bytesDone += pdf.sizeBytes;
      urlMap[bookId] = {
        bookId,
        fileName: pdf.fileName,
        sizeBytes: pdf.sizeBytes,
        publicUrl,
        relativePath: pdf.relativePath,
      };

      if (manifestBook) {
        manifestBook.pdfUrl = publicUrl;
        manifestBook.hasOriginalPdf = true;
        manifestBook.originalSizeBytes = pdf.sizeBytes;
      }
    } else {
      failedCount++;
      console.error(`\nFAILED to upload: ${pdf.relativePath}`);
    }
  }

  console.log(`\n\n--- Upload Finished ---`);
  console.log(`Successfully uploaded: ${uploadedCount} PDFs`);
  console.log(`Failed: ${failedCount}`);
  console.log(`Total transferred: ${(bytesDone / (1024 * 1024)).toFixed(2)} MB`);

  // Write out the pdf-urls.json index map
  const pdfUrlsJsonPath = path.join(
    rootDir,
    'public',
    'books-data',
    'pdf-urls.json'
  );
  fs.writeFileSync(pdfUrlsJsonPath, JSON.stringify(urlMap, null, 2), 'utf8');
  console.log(`Saved PDF URL index: ${pdfUrlsJsonPath}`);

  // Update manifest.json with pdfUrl for each book
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`Updated library manifest: ${manifestPath}`);
}

main().catch((err) => {
  console.error('\nFatal error in PDF upload script:', err);
  process.exit(1);
});
