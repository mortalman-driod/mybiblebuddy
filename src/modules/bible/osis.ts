export interface BibleBookMeta {
  osis: string;
  name: string;
  testament: 'OT' | 'NT';
  chapters: number;
  aliases: string[];
}

export const BIBLE_BOOKS: BibleBookMeta[] = [
  { osis: 'GEN', name: 'Genesis', testament: 'OT', chapters: 50, aliases: ['gen', 'ge', 'gn'] },
  { osis: 'EXO', name: 'Exodus', testament: 'OT', chapters: 40, aliases: ['exo', 'ex', 'exod'] },
  { osis: 'LEV', name: 'Leviticus', testament: 'OT', chapters: 27, aliases: ['lev', 'le', 'lv'] },
  { osis: 'NUM', name: 'Numbers', testament: 'OT', chapters: 36, aliases: ['num', 'nu', 'nm', 'nb'] },
  { osis: 'DEU', name: 'Deuteronomy', testament: 'OT', chapters: 34, aliases: ['deu', 'deut', 'dt'] },
  { osis: 'JOS', name: 'Joshua', testament: 'OT', chapters: 24, aliases: ['jos', 'josh', 'jsh'] },
  { osis: 'JDG', name: 'Judges', testament: 'OT', chapters: 21, aliases: ['jdg', 'judg', 'jg'] },
  { osis: 'RUT', name: 'Ruth', testament: 'OT', chapters: 4, aliases: ['rut', 'rth', 'ru'] },
  { osis: '1SA', name: '1 Samuel', testament: 'OT', chapters: 31, aliases: ['1sa', '1sam', '1 samuel', '1 sam', 'i samuel', 'i sam'] },
  { osis: '2SA', name: '2 Samuel', testament: 'OT', chapters: 24, aliases: ['2sa', '2sam', '2 samuel', '2 sam', 'ii samuel', 'ii sam'] },
  { osis: '1KI', name: '1 Kings', testament: 'OT', chapters: 22, aliases: ['1ki', '1kgs', '1 kings', 'i kings'] },
  { osis: '2KI', name: '2 Kings', testament: 'OT', chapters: 25, aliases: ['2ki', '2kgs', '2 kings', 'ii kings'] },
  { osis: '1CH', name: '1 Chronicles', testament: 'OT', chapters: 29, aliases: ['1ch', '1chr', '1 chron', '1 chronicles', 'i chronicles'] },
  { osis: '2CH', name: '2 Chronicles', testament: 'OT', chapters: 36, aliases: ['2ch', '2chr', '2 chron', '2 chronicles', 'ii chronicles'] },
  { osis: 'EZR', name: 'Ezra', testament: 'OT', chapters: 10, aliases: ['ezr', 'ezra'] },
  { osis: 'NEH', name: 'Nehemiah', testament: 'OT', chapters: 13, aliases: ['neh', 'ne'] },
  { osis: 'EST', name: 'Esther', testament: 'OT', chapters: 10, aliases: ['est', 'esth', 'es'] },
  { osis: 'JOB', name: 'Job', testament: 'OT', chapters: 42, aliases: ['job', 'jb'] },
  { osis: 'PSA', name: 'Psalms', testament: 'OT', chapters: 150, aliases: ['psa', 'ps', 'psalm', 'psalms'] },
  { osis: 'PRO', name: 'Proverbs', testament: 'OT', chapters: 31, aliases: ['pro', 'prov', 'prv', 'pr'] },
  { osis: 'ECC', name: 'Ecclesiastes', testament: 'OT', chapters: 12, aliases: ['ecc', 'eccl', 'ec'] },
  { osis: 'SNG', name: 'Song of Solomon', testament: 'OT', chapters: 8, aliases: ['sng', 'song', 'song of songs', 'song of solomon', 'sos', 'canticles'] },
  { osis: 'ISA', name: 'Isaiah', testament: 'OT', chapters: 66, aliases: ['isa', 'is'] },
  { osis: 'JER', name: 'Jeremiah', testament: 'OT', chapters: 52, aliases: ['jer', 'je', 'jr'] },
  { osis: 'LAM', name: 'Lamentations', testament: 'OT', chapters: 5, aliases: ['lam', 'la'] },
  { osis: 'EZK', name: 'Ezekiel', testament: 'OT', chapters: 48, aliases: ['ezk', 'ezek', 'eze'] },
  { osis: 'DAN', name: 'Daniel', testament: 'OT', chapters: 12, aliases: ['dan', 'da', 'dn'] },
  { osis: 'HOS', name: 'Hosea', testament: 'OT', chapters: 14, aliases: ['hos', 'ho'] },
  { osis: 'JOL', name: 'Joel', testament: 'OT', chapters: 3, aliases: ['jol', 'joel', 'jl'] },
  { osis: 'AMO', name: 'Amos', testament: 'OT', chapters: 9, aliases: ['amo', 'am'] },
  { osis: 'OBA', name: 'Obadiah', testament: 'OT', chapters: 1, aliases: ['oba', 'obad', 'ob'] },
  { osis: 'JON', name: 'Jonah', testament: 'OT', chapters: 4, aliases: ['jon', 'jnh'] },
  { osis: 'MIC', name: 'Micah', testament: 'OT', chapters: 7, aliases: ['mic', 'mi'] },
  { osis: 'NAM', name: 'Nahum', testament: 'OT', chapters: 3, aliases: ['nam', 'nah', 'na'] },
  { osis: 'HAB', name: 'Habakkuk', testament: 'OT', chapters: 3, aliases: ['hab', 'hb'] },
  { osis: 'ZEP', name: 'Zephaniah', testament: 'OT', chapters: 3, aliases: ['zep', 'zeph', 'zp'] },
  { osis: 'HAG', name: 'Haggai', testament: 'OT', chapters: 2, aliases: ['hag', 'hg'] },
  { osis: 'ZEC', name: 'Zechariah', testament: 'OT', chapters: 14, aliases: ['zec', 'zech', 'zc'] },
  { osis: 'MAL', name: 'Malachi', testament: 'OT', chapters: 4, aliases: ['mal', 'ml'] },
  { osis: 'MAT', name: 'Matthew', testament: 'NT', chapters: 28, aliases: ['mat', 'matt', 'mt'] },
  { osis: 'MRK', name: 'Mark', testament: 'NT', chapters: 16, aliases: ['mrk', 'mark', 'mk', 'mr'] },
  { osis: 'LUK', name: 'Luke', testament: 'NT', chapters: 24, aliases: ['luk', 'luke', 'lk'] },
  { osis: 'JHN', name: 'John', testament: 'NT', chapters: 21, aliases: ['jhn', 'john', 'jn', 'joh'] },
  { osis: 'ACT', name: 'Acts', testament: 'NT', chapters: 28, aliases: ['act', 'acts', 'ac'] },
  { osis: 'ROM', name: 'Romans', testament: 'NT', chapters: 16, aliases: ['rom', 'ro', 'rm'] },
  { osis: '1CO', name: '1 Corinthians', testament: 'NT', chapters: 16, aliases: ['1co', '1cor', '1 cor', '1 corinthians', 'i corinthians', 'i cor', 'first corinthians'] },
  { osis: '2CO', name: '2 Corinthians', testament: 'NT', chapters: 13, aliases: ['2co', '2cor', '2 cor', '2 corinthians', 'ii corinthians', 'ii cor', 'second corinthians'] },
  { osis: 'GAL', name: 'Galatians', testament: 'NT', chapters: 6, aliases: ['gal', 'ga'] },
  { osis: 'EPH', name: 'Ephesians', testament: 'NT', chapters: 6, aliases: ['eph', 'ephes'] },
  { osis: 'PHP', name: 'Philippians', testament: 'NT', chapters: 4, aliases: ['php', 'phil', 'pp'] },
  { osis: 'COL', name: 'Colossians', testament: 'NT', chapters: 4, aliases: ['col', 'co'] },
  { osis: '1TH', name: '1 Thessalonians', testament: 'NT', chapters: 5, aliases: ['1th', '1thess', '1 thess', '1 thessalonians', 'i thessalonians', 'first thessalonians'] },
  { osis: '2TH', name: '2 Thessalonians', testament: 'NT', chapters: 3, aliases: ['2th', '2thess', '2 thess', '2 thessalonians', 'ii thessalonians', 'second thessalonians'] },
  { osis: '1TI', name: '1 Timothy', testament: 'NT', chapters: 6, aliases: ['1ti', '1tim', '1 tim', '1 timothy', 'i timothy', 'first timothy'] },
  { osis: '2TI', name: '2 Timothy', testament: 'NT', chapters: 4, aliases: ['2ti', '2tim', '2 tim', '2 timothy', 'ii timothy', 'second timothy'] },
  { osis: 'TIT', name: 'Titus', testament: 'NT', chapters: 3, aliases: ['tit', 'ti'] },
  { osis: 'PHM', name: 'Philemon', testament: 'NT', chapters: 1, aliases: ['phm', 'phlm', 'philem'] },
  { osis: 'HEB', name: 'Hebrews', testament: 'NT', chapters: 13, aliases: ['heb', 'he'] },
  { osis: 'JAS', name: 'James', testament: 'NT', chapters: 5, aliases: ['jas', 'jam', 'jm'] },
  { osis: '1PE', name: '1 Peter', testament: 'NT', chapters: 5, aliases: ['1pe', '1pet', '1 pet', '1 peter', 'i peter', 'first peter'] },
  { osis: '2PE', name: '2 Peter', testament: 'NT', chapters: 3, aliases: ['2pe', '2pet', '2 pet', '2 peter', 'ii peter', 'second peter'] },
  { osis: '1JN', name: '1 John', testament: 'NT', chapters: 5, aliases: ['1jn', '1john', '1 john', 'i john', 'first john'] },
  { osis: '2JN', name: '2 John', testament: 'NT', chapters: 1, aliases: ['2jn', '2john', '2 john', 'ii john', 'second john'] },
  { osis: '3JN', name: '3 John', testament: 'NT', chapters: 1, aliases: ['3jn', '3john', '3 john', 'iii john', 'third john'] },
  { osis: 'JUD', name: 'Jude', testament: 'NT', chapters: 1, aliases: ['jud', 'jude', 'jd'] },
  { osis: 'REV', name: 'Revelation', testament: 'NT', chapters: 22, aliases: ['rev', 're', 'revelations', 'apocalypse'] },
];

export interface ParsedBibleReference {
  bookOsis: string;
  bookName: string;
  chapter: number;
  verseStart?: number;
  verseEnd?: number;
  osisId: string; // e.g. 'JHN.3.16' or '1CO.13'
}

const BOOK_LOOKUP = new Map<string, BibleBookMeta>();
for (const book of BIBLE_BOOKS) {
  BOOK_LOOKUP.set(book.name.toLowerCase(), book);
  BOOK_LOOKUP.set(book.osis.toLowerCase(), book);
  for (const alias of book.aliases) {
    BOOK_LOOKUP.set(alias.toLowerCase(), book);
  }
}

export function getBookMeta(bookOrAlias: string): BibleBookMeta | undefined {
  const clean = bookOrAlias
    .trim()
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/\s+/g, ' ');
  return BOOK_LOOKUP.get(clean);
}

/**
 * Parses flexible human Bible references such as:
 * - "John 3:16" -> { bookOsis: "JHN", chapter: 3, verseStart: 16, osisId: "JHN.3.16" }
 * - "jn 3 16" -> { bookOsis: "JHN", chapter: 3, verseStart: 16, osisId: "JHN.3.16" }
 * - "1 Cor 13" -> { bookOsis: "1CO", chapter: 13, osisId: "1CO.13" }
 * - "Song of Songs 2:1-4" -> { bookOsis: "SNG", chapter: 2, verseStart: 1, verseEnd: 4, osisId: "SNG.2.1" }
 * - "I John 5:4" -> { bookOsis: "1JN", chapter: 5, verseStart: 4, osisId: "1JN.5.4" }
 */
export function parseBibleReference(rawInput: string): ParsedBibleReference | null {
  const cleaned = rawInput
    .trim()
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ');
  if (!cleaned) return null;

  // Match book name (may start with 1/2/3/I/II/III/First/Second/Third) + chapter + optional verse range
  const match = cleaned.match(
    /^((?:[123]|I{1,3}|First|Second|Third)?\s*[A-Za-z][A-Za-z.\s]*?)\s+(\d+)(?:(?::|\s+)(\d+)(?:\s*-\s*(\d+))?)?$/i
  );

  if (!match) return null;

  const [, rawBook, rawChapter, rawVerseStart, rawVerseEnd] = match;
  const bookMeta = getBookMeta(rawBook);
  if (!bookMeta) return null;

  const chapter = parseInt(rawChapter, 10);
  if (isNaN(chapter) || chapter < 1 || chapter > bookMeta.chapters) {
    return null;
  }

  const verseStart = rawVerseStart ? parseInt(rawVerseStart, 10) : undefined;
  const verseEnd = rawVerseEnd ? parseInt(rawVerseEnd, 10) : undefined;

  const osisId = verseStart
    ? `${bookMeta.osis}.${chapter}.${verseStart}`
    : `${bookMeta.osis}.${chapter}`;

  return {
    bookOsis: bookMeta.osis,
    bookName: bookMeta.name,
    chapter,
    verseStart,
    verseEnd,
    osisId,
  };
}

/**
 * Formats an OSIS ID (e.g. "JHN.3.16" or "ROM.8.2") into human-readable label ("John 3:16").
 */
export function formatOsisReference(osisId: string): string {
  const parts = osisId.split('.');
  const book = BIBLE_BOOKS.find((b) => b.osis === parts[0]);
  if (!book) return osisId;
  if (parts.length === 1) return book.name;
  if (parts.length === 2) return `${book.name} ${parts[1]}`;
  return `${book.name} ${parts[1]}:${parts[2]}`;
}
