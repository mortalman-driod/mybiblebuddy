import {
  db,
  type Book,
  type BookCategory,
  type ChapterText,
  type ScriptureCitation,
} from '@/db/schema';

export interface DeployedBookManifestItem {
  id: string;
  title: string;
  author: string;
  category: BookCategory;
  pageCount: number;
  chapterCount: number;
  paragraphCount: number;
  contentHash: string;
  summarySnippet?: string;
  topScriptures?: string[];
  pdfUrl?: string;
  hasOriginalPdf?: boolean;
}

/**
 * Maps any legacy `seed-*` IDs (from older browser sessions or links)
 * to the real full extracted PDF book ID in `/books-data/books/`.
 */
export const LEGACY_SEED_ID_MAP: Record<string, string> = {
  'seed-force-of-faith-copeland': 'bk-57-a5938c5dfd',
  'seed-led-by-spirit-hagin': 'bk-107-859e213b15',
  'seed-good-morning-holy-spirit-hinn': 'bk-113-8514da266c',
  'seed-john-g-lake-healing': 'bk-94-4cca45a62f',
  'seed-watchman-nee-sit-walk-stand': 'bk-100-16c4023d06',
  'seed-womack-grace-and-faith': 'bk-50-94a7c2c9bf',
  'seed-gods-generals-liardon': 'bk-83-3c7c927192',
  'seed-managing-emotions-meyer': 'bk-33-bdd3a7a465',
  'seed-soulwinning-osborn': 'bk-47-13899cecc0',
  'seed-practical-discipleship-poonen': 'bk-39-b2e1b04354',
  'seed-discipline-your-flesh-copeland': 'bk-3-4dabb09a6d',
  'seed-ephesians-commentary-wommack': 'bk-13-12e20d0cd8',
};

export function resolveBookId(bookId: string): string {
  return LEGACY_SEED_ID_MAP[bookId] ?? bookId;
}

let cachedCatalogBooks: Book[] | null = null;
let indexingPromise: Promise<Book[]> | null = null;
let concordanceIndexed = false;

/**
 * Loads all complete deployed books directly from `/books-data/manifest.json`,
 * purges any old placeholders or duplicates from IndexedDB,
 * and returns the complete book catalog immediately.
 */
export async function ensureSeedLibraryIndexed(): Promise<Book[]> {
  if (cachedCatalogBooks && cachedCatalogBooks.length > 0) {
    return cachedCatalogBooks;
  }
  if (indexingPromise) {
    return indexingPromise;
  }

  indexingPromise = (async () => {
    const now = Date.now();
    const booksToPut: Book[] = [];

    if (typeof window !== 'undefined') {
      try {
        const manifestRes = await fetch('/books-data/manifest.json', {
          cache: 'no-store',
        });
        if (manifestRes.ok) {
          const manifestData = (await manifestRes.json()) as {
            books?: DeployedBookManifestItem[];
          };
          if (Array.isArray(manifestData.books)) {
            manifestData.books.forEach((item, index) => {
              booksToPut.push({
                id: item.id,
                title: item.title,
                author: item.author,
                category: item.category,
                language: 'en',
                pageCount: item.pageCount,
                chapterCount: item.chapterCount,
                ocr: false,
                hasOriginalPdf: Boolean(item.pdfUrl ?? item.hasOriginalPdf),
                contentHash: item.contentHash,
                storageBytes: item.paragraphCount * 280,
                pdfUrl: item.pdfUrl,
                createdAt: now - index * 10,
                updatedAt: now - index * 10,
              });
            });
          }
        }
      } catch {
        // Fallback if running in headless node test without static server
      }
    }

    try {
      const oldSeedIds = Object.keys(LEGACY_SEED_ID_MAP);
      const purgedIds: string[] = [];
      await db.books.bulkDelete([...oldSeedIds, ...purgedIds]);
      await db.bookFiles.bulkDelete(purgedIds).catch(() => {});

      if (booksToPut.length > 0) {
        await db.books.clear();
        await db.books.bulkPut(booksToPut);
        cachedCatalogBooks = booksToPut;
      } else {
        cachedCatalogBooks = await db.books.toArray();
      }
    } catch {
      cachedCatalogBooks = booksToPut;
    }

    // Index Reverse Scripture Concordance links in the background without blocking UI
    if (typeof window !== 'undefined' && !concordanceIndexed) {
      concordanceIndexed = true;
      void (async () => {
        try {
          const existingCites = await db.scriptureCitations.count();
          if (existingCites < 1000) {
            const concRes = await fetch('/books-data/concordance.json');
            if (concRes.ok) {
              const concData = (await concRes.json()) as ScriptureCitation[];
              if (Array.isArray(concData) && concData.length > 0) {
                await db.scriptureCitations.bulkPut(concData);
              }
            }
          }
        } catch {
          // Ignore background concordance error
        }
      })();
    }

    return cachedCatalogBooks ?? [];
  })();

  try {
    return await indexingPromise;
  } finally {
    indexingPromise = null;
  }
}

/**
 * Directly loads a book and all its extracted chapters from `/books-data/books/{bookId}.json`
 * so opening any book is instantaneous and always serves the complete chapters.
 */
export async function loadBookWithChaptersDeployed(bookId: string): Promise<{
  book: Book | null;
  chapters: ChapterText[];
}> {
  const resolvedId = resolveBookId(bookId);

  if (typeof window !== 'undefined') {
    try {
      const res = await fetch(`/books-data/books/${resolvedId}.json`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const data = (await res.json()) as {
          id: string;
          title: string;
          author: string;
          category: BookCategory;
          pageCount: number;
          chapterCount: number;
          paragraphCount: number;
          contentHash: string;
          chapters: Array<{
            index: number;
            title: string;
            paragraphs: string[];
          }>;
        };

        const bookRecord: Book = {
          id: data.id,
          title: data.title,
          author: data.author,
          category: data.category,
          language: 'en',
          pageCount: data.pageCount,
          chapterCount: data.chapters.length,
          ocr: false,
          hasOriginalPdf: false,
          contentHash: data.contentHash,
          storageBytes: (data.paragraphCount || 100) * 280,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        const chapterRecords: ChapterText[] = (data.chapters ?? []).map(
          (ch, idx) => ({
            id: `${data.id}:${idx}`,
            bookId: data.id,
            index: idx,
            title: ch.title,
            paragraphs: ch.paragraphs,
          })
        );

        // Cache asynchronously in IndexedDB for offline persistence
        void (async () => {
          try {
            await db.books.put(bookRecord);
            await db.chapterText.where('bookId').equals(data.id).delete();
            await db.chapterText.bulkPut(chapterRecords);
          } catch {
            // Ignore
          }
        })();

        return { book: bookRecord, chapters: chapterRecords };
      }
    } catch {
      // Fall back to IndexedDB if offline
    }
  }

  const [bk, chs] = await Promise.all([
    db.books.get(resolvedId),
    db.chapterText.where('bookId').equals(resolvedId).sortBy('index'),
  ]);

  return { book: bk ?? null, chapters: chs };
}

export async function loadBookChaptersDeployed(
  bookId: string
): Promise<ChapterText[]> {
  const { chapters } = await loadBookWithChaptersDeployed(bookId);
  return chapters;
}
