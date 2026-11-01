import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();
const manifest = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'public', 'books-data', 'manifest.json'), 'utf8')
);
const pdfUrls = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'public', 'books-data', 'pdf-urls.json'), 'utf8')
);

const checkIds = [
  'bk-150-214c366224',
  'bk-146-5c7b8fcea6',
  'bk-115-745d6f9822',
  'bk-120-8fb542de35',
  'bk-112-0c3a906a47',
  'bk-90-139e6bdc4d',
  'bk-77-c2ba946cbb',
  'bk-75-48c1077e9a',
  'bk-48-e4cbe1cca1',
];

for (const id of checkIds) {
  const b = manifest.books.find(x => x.id === id);
  const p = pdfUrls[id];
  console.log(`\n=== ID: ${id} ===`);
  console.log(`Manifest: "${b?.title}" by ${b?.author}`);
  console.log(`Manifest pdfUrl: ${b?.pdfUrl}`);
  console.log(`pdf-urls mapped file: ${p?.fileName}`);
  console.log(`pdf-urls relativePath: ${p?.relativePath}`);
}
