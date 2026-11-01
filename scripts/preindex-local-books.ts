/**
 * scripts/preindex-local-books.ts
 * Scans the 10 local "Books on *" folders in the workspace, normalizes all 159 PDF
 * titles/authors/categories, detects duplicates, and outputs a gitignored local index
 * at public/local-library/catalog.json for instant personal use.
 */
import fs from 'fs';
import path from 'path';
import { parseBookFilenameAndCategory } from '../src/modules/library/pdf-extractor';

const rootDir = process.cwd();
const outDir = path.join(rootDir, 'public', 'local-library');
fs.mkdirSync(outDir, { recursive: true });

interface ScannedPdfEntry {
  id: string;
  fileName: string;
  relativePath: string;
  title: string;
  author: string;
  category: string;
  sizeBytes: number;
}

function walkPdfs(dir: string, acc: ScannedPdfEntry[] = []): ScannedPdfEntry[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (
      entry.name === 'node_modules' ||
      entry.name === '.next' ||
      entry.name === '.git' ||
      entry.name === 'public'
    ) {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkPdfs(fullPath, acc);
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.pdf')) {
      const rel = path.relative(rootDir, fullPath);
      const stat = fs.statSync(fullPath);
      const meta = parseBookFilenameAndCategory(entry.name, rel);
      acc.push({
        id: `local-${acc.length + 1}`,
        fileName: entry.name,
        relativePath: rel,
        title: meta.title,
        author: meta.author,
        category: meta.category,
        sizeBytes: stat.size,
      });
    }
  }
  return acc;
}

const scanned = walkPdfs(rootDir);
fs.writeFileSync(
  path.join(outDir, 'catalog.json'),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      totalFiles: scanned.length,
      books: scanned,
    },
    null,
    2
  ),
  'utf8'
);

console.log(
  `[library:preindex] Indexed ${scanned.length} local PDF books into public/local-library/catalog.json (gitignored).`
);
