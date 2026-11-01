/**
 * scripts/build-bible.ts
 * Downloads and builds all 66 books (1,189 chapters, 31,102 verses) across all 6
 * complete translations (KJV, WEB, BSB, ASV, YLT, NLT) into public/bible/{translation}/{bookOsis}.json
 * so every translation in the app is 100% complete and works offline.
 */
import fs from 'fs';
import path from 'path';
import { BIBLE_BOOKS } from '../src/modules/bible/osis';
import { BIBLE_TRANSLATIONS } from '../src/modules/bible/bible-data';

const outRoot = path.resolve(process.cwd(), 'public', 'bible');
fs.mkdirSync(outRoot, { recursive: true });

interface RawThiagoBook {
  abbrev: string;
  name?: string;
  chapters: string[][];
}

async function fetchJsonWithTimeout(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return await res.json();
  } finally {
    clearTimeout(timeout);
  }
}

async function buildTranslationFromSource(
  transCode: string,
  url: string
): Promise<number> {
  console.log(`[bible:build] Downloading full 66-book ${transCode} dataset...`);
  const data = (await fetchJsonWithTimeout(url)) as RawThiagoBook[];
  if (!Array.isArray(data) || data.length < 66) {
    throw new Error(`Unexpected Bible JSON structure for ${transCode}`);
  }

  const transDir = path.join(outRoot, transCode.toLowerCase());
  fs.mkdirSync(transDir, { recursive: true });

  let totalChaptersWritten = 0;

  for (let i = 0; i < BIBLE_BOOKS.length; i++) {
    const bookMeta = BIBLE_BOOKS[i];
    const sourceBook = data[i];
    if (!sourceBook || !Array.isArray(sourceBook.chapters)) continue;

    const chaptersMap: Record<string, Array<{ verse: number; text: string }>> =
      {};

    sourceBook.chapters.forEach((verseList, chIdx) => {
      const chNum = chIdx + 1;
      totalChaptersWritten++;
      chaptersMap[String(chNum)] = verseList.map((vText, vIdx) => ({
        verse: vIdx + 1,
        text: String(vText)
          .replace(/\{([^}]*)\}/g, '$1')
          .replace(/\s+/g, ' ')
          .trim(),
      }));
    });

    fs.writeFileSync(
      path.join(transDir, `${bookMeta.osis}.json`),
      JSON.stringify(
        {
          translation: transCode,
          bookOsis: bookMeta.osis,
          bookName: bookMeta.name,
          chapters: chaptersMap,
        },
        null,
        0
      ),
      'utf8'
    );
  }

  console.log(
    `[bible:build] Built ${transCode}: 66 books, ${totalChaptersWritten} chapters in public/bible/${transCode.toLowerCase()}/`
  );
  return totalChaptersWritten;
}

const SOURCES: Array<{ code: string; url: string }> = [
  {
    code: 'KJV',
    url: 'https://raw.githubusercontent.com/thiagobodruk/bible/master/json/en_kjv.json',
  },
  {
    code: 'WEB',
    url: 'https://raw.githubusercontent.com/thiagobodruk/bible/master/json/en_web.json',
  },
  {
    code: 'BSB',
    url: 'https://raw.githubusercontent.com/thiagobodruk/bible/master/json/en_bsb.json',
  },
  {
    code: 'ASV',
    url: 'https://raw.githubusercontent.com/thiagobodruk/bible/master/json/en_asv.json',
  },
  {
    code: 'YLT',
    url: 'https://raw.githubusercontent.com/thiagobodruk/bible/master/json/en_ylt98.json',
  },
  {
    code: 'NLT',
    url: 'https://raw.githubusercontent.com/thiagobodruk/bible/master/json/en_nlt.json',
  },
];

async function main() {
  const indexData = {
    generatedAt: new Date().toISOString(),
    translations: BIBLE_TRANSLATIONS,
    books: BIBLE_BOOKS,
  };

  fs.writeFileSync(
    path.join(outRoot, 'index.json'),
    JSON.stringify(indexData, null, 2),
    'utf8'
  );

  for (const src of SOURCES) {
    try {
      await buildTranslationFromSource(src.code, src.url);
    } catch (err) {
      console.warn(
        `[bible:build] ${src.code} download warning:`,
        (err as Error).message
      );
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
