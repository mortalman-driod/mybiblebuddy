import MiniSearch from 'minisearch';
import {
  db,
  CATEGORY_LABELS,
  type BibleHabitState,
  type Book,
  type BookCategory,
  type ChatMessage,
  type UserOnboardingProfile,
  type TranslationCode,
} from '@/db/schema';
import { formatOsisReference, parseBibleReference } from '@/modules/bible/osis';
import { DAILY_VERSES, loadBibleChapter } from '@/modules/bible/bible-data';
import {
  loadBookWithChaptersDeployed,
  resolveBookId,
} from '@/modules/library/catalog-159';
import { extractScriptureCitationsFromText } from '@/modules/concordance/citation-scanner';

export interface RagChunk {
  id: string;
  bookId: string;
  bookTitle: string;
  author: string;
  category: BookCategory;
  chapterIndex: number;
  chapterTitle: string;
  paragraphIndex: number;
  text: string;
  scriptures: string[];
}

export interface RecommendedBookItem {
  book: Book;
  reason: string;
  matchBadge: string;
}

export interface DailyBibleAssignment {
  bookOsis: string;
  bookName: string;
  chapter: number;
  theme: string;
  encouragement: string;
}

export interface UserReadingContext {
  activeBookId?: string;
  activeBookTitle?: string;
  activeBookAuthor?: string;
  activeBookCategory?: BookCategory;
  activeChapterIndex?: number;
  activeChapterTitle?: string;
  activeChapterParagraphs?: string[];
  recentBibleRef?: string;
  recentNotesSummary?: string[];
  userName?: string;
  onboardingProfile?: UserOnboardingProfile | null;
  bibleHabit?: BibleHabitState | null;
}

/**
 * Strips raw Markdown symbols (**bold**, *italic*, > blockquote, # headings, underscores)
 * so the user never sees ugly asterisks or raw markdown syntax in chat messages.
 */
export function stripMarkdownArtifacts(input: string): string {
  return String(input || '')
    .replace(/\*\*+/g, '')
    .replace(/(^|\s)\*([^\s*][^*]*?)\*(?=\s|$|[.,!?;:)])/g, '$1$2')
    .replace(/^\s*>\s?/gm, '')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/_{3,}/g, ' ')
    .replace(/\s+\n/g, '\n')
    .trim();
}

const BOILERPLATE_OR_TOC_RE =
  /smashwords edition|copyright act|all rights reserved|isbn[\s:-]*\d|table of contents|^1?\s*contents\b|_{3,}|\.{4,}|used by permission|printed in the united states|project gutenberg|unless otherwise indicated, all scripture|e-?mail .*@|p\.?o\.?\s*box\s*\d|library of congress|cataloging-in-publication/i;

const MAP_OR_DIAGRAM_RE =
  /\b(Distance in Miles|scale\s+\d+\s*(?:miles|km)|Pauls Itinerary|Mission Strategy of Paul|Second Missionary Journey|Third Missionary Journey)\b/i;

const ORDER_OR_CATALOG_RE =
  /Item Code:\s*\d+|4-CD album|Audio Cassette|Cassette Tape|Office Addresses|Harrisonhouse\s+E\s*ndno\s*tes/i;

export function isSubstantiveParagraph(text: string): boolean {
  if (!text) return false;
  const cleaned = stripMarkdownArtifacts(text).trim();
  if (cleaned.length < 75) return false;
  if (BOILERPLATE_OR_TOC_RE.test(cleaned)) return false;
  if (
    /\bchapter\s+1\b/i.test(cleaned) &&
    /\bchapter\s+2\b/i.test(cleaned)
  ) {
    return false;
  }

  // 1. Check alphanumeric letter ratio (diagrams, tables, and OCR map noise have low letter ratio)
  const letters = cleaned.replace(/[^a-zA-Z]/g, '').length;
  if (letters / cleaned.length < 0.68) return false;

  // 2. Reject repeated symbols, dashes, and ASCII line artifacts
  if (/[-=_~|<>/\\]{3,}/.test(cleaned)) return false;
  if (/—\s*—/.test(cleaned)) return false;
  if (/(?:—|\-|\.){2,}\s+(?:—|\-|\.){2,}/.test(cleaned)) return false;
  if (/(?:[—=\-_~]\s*){4,}/.test(cleaned)) return false;

  // 3. Reject stray single letters & OCR junk tokens (e.g. 'a — - _ ws bees aS N')
  const tokens = cleaned.split(/\s+/);
  let singleLetterCount = 0;
  let strangeShortCount = 0;
  for (const t of tokens) {
    if (t.length === 1 && !/^[aAI]$/.test(t)) {
      singleLetterCount++;
    }
    if (
      t.length <= 2 &&
      /^[a-zA-Z]+$/.test(t) &&
      !/^(in|on|at|to|by|is|it|as|be|we|he|my|or|if|so|no|up|do|me|us|an|am|go|of)$/i.test(t)
    ) {
      strangeShortCount++;
    }
  }
  if (singleLetterCount > 3 || (tokens.length > 8 && singleLetterCount / tokens.length > 0.06)) {
    return false;
  }
  if (tokens.length > 10 && strangeShortCount / tokens.length > 0.12) {
    return false;
  }

  // 4. Reject map, journey, and diagram excerpts
  if (MAP_OR_DIAGRAM_RE.test(cleaned) && /MEDITERRANEAN|AEGEAN|JERUSALEM|EPHESUS/i.test(cleaned)) {
    return false;
  }

  // 5. Reject order forms and endnotes
  if (ORDER_OR_CATALOG_RE.test(cleaned)) {
    return false;
  }

  return true;
}

export function getCleanShortSnippet(text: string, maxLength = 160): string {
  const cleaned = stripMarkdownArtifacts(text).replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLength) return cleaned;
  const truncated = cleaned.slice(0, maxLength);
  const lastSpace = truncated.lastIndexOf(' ');
  return (lastSpace > 60 ? truncated.slice(0, lastSpace) : truncated) + '...';
}

const STOPWORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'also', 'am', 'an', 'and',
  'any', 'apply', 'are', 'aren', 'as', 'ask', 'at', 'be', 'because', 'been', 'before',
  'being', 'below', 'between', 'book', 'books', 'both', 'but', 'by', 'can', 'cannot',
  'chapter', 'could', 'daily', 'day', 'did', 'do', 'does', 'doing', 'don', 'down',
  'during', 'each', 'explain', 'few', 'for', 'from', 'further', 'get', 'give', 'got',
  'had', 'has', 'have', 'having', 'he', 'hell', 'help', 'her', 'here', 'hers', 'herself',
  'hi', 'him', 'himself', 'his', 'how', 'i', 'if', 'in', 'into', 'is', 'isn', 'it',
  'its', 'itself', 'just', 'know', 'learn', 'let', 'life', 'like', 'make', 'me', 'more',
  'most', 'my', 'myself', 'need', 'no', 'nor', 'not', 'now', 'of', 'off', 'on', 'once',
  'only', 'or', 'other', 'ought', 'our', 'ours', 'ourselves', 'out', 'over', 'own',
  'please', 'quiz', 'read', 'reading', 'really', 'right', 'same', 'say', 'says', 'see',
  'section', 'she', 'should', 'so', 'some', 'studying', 'such', 'summarize', 'summary',
  'teach', 'teaches', 'teaching', 'tell', 'than', 'that', 'the', 'their', 'theirs',
  'them', 'themselves', 'then', 'there', 'these', 'they', 'thing', 'things', 'think',
  'this', 'those', 'through', 'to', 'today', 'too', 'under', 'understand', 'until', 'up',
  'us', 'use', 'very', 'walk', 'want', 'was', 'way', 'we', 'well', 'were', 'what',
  'when', 'where', 'which', 'while', 'who', 'whom', 'why', 'will', 'with', 'would',
  'you', 'your', 'yours', 'yourself',
]);

export function extractSearchKeywords(query: string): string {
  const words = query
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  return Array.from(new Set(words)).join(' ');
}

let cachedRagChunks: RagChunk[] | null = null;
let cachedMiniSearch: MiniSearch<RagChunk> | null = null;

export async function getGlobalRagIndex(): Promise<{
  chunks: RagChunk[];
  searcher: MiniSearch<RagChunk>;
}> {
  if (cachedRagChunks && cachedMiniSearch) {
    return { chunks: cachedRagChunks, searcher: cachedMiniSearch };
  }

  let chunks: RagChunk[] = [];
  if (typeof window !== 'undefined') {
    try {
      const res = await fetch('/books-data/rag-chunks.json', {
        cache: 'no-store',
      });
      if (res.ok) {
        const data = (await res.json()) as RagChunk[];
        if (Array.isArray(data)) {
          chunks = data
            .filter((c) => isSubstantiveParagraph(c.text))
            .map((c) => ({
              ...c,
              text: stripMarkdownArtifacts(c.text),
              chapterTitle: stripMarkdownArtifacts(c.chapterTitle),
            }));
        }
      }
    } catch {
      // Fall back to local db chapters
    }
  }

  if (chunks.length === 0) {
    const [books, chs] = await Promise.all([
      db.books.toArray(),
      db.chapterText.toArray(),
    ]);
    const bMap = new Map(books.map((b) => [b.id, b]));
    for (const ch of chs) {
      const bk = bMap.get(ch.bookId);
      if (!bk) continue;
      ch.paragraphs.forEach((p, idx) => {
        if (!isSubstantiveParagraph(p)) return;
        chunks.push({
          id: `${ch.id}:${idx}`,
          bookId: bk.id,
          bookTitle: bk.title,
          author: bk.author ?? 'Ministry Classic',
          category: bk.category,
          chapterIndex: ch.index,
          chapterTitle: stripMarkdownArtifacts(ch.title),
          paragraphIndex: idx,
          text: stripMarkdownArtifacts(p),
          scriptures: [],
        });
      });
    }
  }

  const ms = new MiniSearch<RagChunk>({
    fields: ['text', 'bookTitle', 'author', 'chapterTitle', 'category'],
    storeFields: [
      'id',
      'bookId',
      'bookTitle',
      'author',
      'category',
      'chapterIndex',
      'chapterTitle',
      'paragraphIndex',
      'text',
      'scriptures',
    ],
    searchOptions: {
      boost: { text: 2.4, bookTitle: 1.8, author: 1.6, category: 1.3 },
      fuzzy: 0.15,
      prefix: true,
    },
  });

  ms.addAll(chunks);
  cachedRagChunks = chunks;
  cachedMiniSearch = ms;

  return { chunks, searcher: ms };
}

const CURATED_DAILY_BIBLE_CHAPTERS: Array<
  DailyBibleAssignment & { categories: BookCategory[] }
> = [
  {
    bookOsis: 'JHN',
    bookName: 'John',
    chapter: 14,
    theme: 'The Person & Comfort of the Holy Spirit',
    encouragement:
      'Discover how Jesus promised the Holy Spirit to abide with you forever and guide you into all truth.',
    categories: ['holy-spirit', 'hearing-from-god', 'character-emotions'],
  },
  {
    bookOsis: 'ROM',
    bookName: 'Romans',
    chapter: 8,
    theme: 'Life in the Spirit & More Than Conquerors',
    encouragement:
      'Anchor your day in the reality that there is zero condemnation in Christ and the Spirit leads the sons of God.',
    categories: ['holy-spirit', 'faith', 'addiction', 'discipleship'],
  },
  {
    bookOsis: 'HEB',
    bookName: 'Hebrews',
    chapter: 11,
    theme: 'The Hall of Mountain-Moving Faith',
    encouragement:
      'Stir up bold, unwavering faith by seeing how believers through the ages subdued kingdoms and obtained promises.',
    categories: ['faith', 'gods-generals', 'healing'],
  },
  {
    bookOsis: 'EPH',
    bookName: 'Ephesians',
    chapter: 1,
    theme: 'Your Spiritual Inheritance & Authority in Christ',
    encouragement:
      'Pray Paul’s apostolic prayer for the spirit of wisdom and revelation in the knowledge of Him.',
    categories: ['bible-commentary', 'discipleship', 'faith'],
  },
  {
    bookOsis: 'PSA',
    bookName: 'Psalms',
    chapter: 91,
    theme: 'Dwelling in the Secret Place of the Most High',
    encouragement:
      'Declare God’s covenant protection, divine health, and peace over your household today.',
    categories: ['healing', 'character-emotions', 'faith'],
  },
  {
    bookOsis: 'GAL',
    bookName: 'Galatians',
    chapter: 5,
    theme: 'Walking in the Spirit & Bearing the Fruit of the Spirit',
    encouragement:
      'Learn how walking by the Spirit effortlessly overcomes the desires of the flesh and produces love, joy, and peace.',
    categories: ['addiction', 'character-emotions', 'holy-spirit', 'discipleship'],
  },
  {
    bookOsis: 'PHP',
    bookName: 'Philippians',
    chapter: 4,
    theme: 'The Peace of God That Guards Your Heart & Mind',
    encouragement:
      'Replace every anxious thought today with prayer, thanksgiving, and meditating on what is noble and praiseworthy.',
    categories: ['character-emotions', 'faith', 'discipleship'],
  },
  {
    bookOsis: 'ACT',
    bookName: 'Acts',
    chapter: 2,
    theme: 'Power from on High & Bold Witness',
    encouragement:
      'See how the outpouring of the Holy Spirit transformed ordinary believers into bold witnesses for Christ.',
    categories: ['evangelism', 'holy-spirit', 'gods-generals'],
  },
  {
    bookOsis: 'PRO',
    bookName: 'Proverbs',
    chapter: 3,
    theme: 'Trusting the Lord with All Your Heart',
    encouragement:
      'Acknowledge Him in all your ways today and watch Him direct every decision and path before you.',
    categories: ['hearing-from-god', 'discipleship', 'character-emotions'],
  },
];

export function getTodayBibleHabitPlan(
  onboarding?: UserOnboardingProfile | null
): DailyBibleAssignment {
  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) /
      86400000
  );
  const purposes = onboarding?.spiritualPurposes ?? ['holy-spirit', 'faith'];
  const matching = CURATED_DAILY_BIBLE_CHAPTERS.filter((item) =>
    item.categories.some((c) => purposes.includes(c))
  );
  const pool =
    matching.length > 0 ? matching : CURATED_DAILY_BIBLE_CHAPTERS;
  return pool[dayOfYear % pool.length];
}

export async function markTodayBibleHabitCompleted(
  assignedPlan?: DailyBibleAssignment
): Promise<BibleHabitState> {
  const todayStr = new Date().toISOString().slice(0, 10);
  const yesterdayStr = new Date(Date.now() - 86400000)
    .toISOString()
    .slice(0, 10);

  const plan = assignedPlan || getTodayBibleHabitPlan();
  const osisId = `${plan.bookOsis}.${plan.chapter}`;
  const now = Date.now();

  // 1. Ensure chapter is registered in db.bibleChaptersRead
  const existingRead = await db.bibleChaptersRead.get(osisId);
  if (existingRead) {
    existingRead.readCount += 1;
    existingRead.lastReadAt = now;
    await db.bibleChaptersRead.put(existingRead);
  } else {
    await db.bibleChaptersRead.put({
      id: osisId,
      bookOsis: plan.bookOsis,
      chapter: plan.chapter,
      readCount: 1,
      firstReadAt: now,
      lastReadAt: now,
    });
  }

  // 2. Count active chapters read
  const allReadCount = await db.bibleChaptersRead.count().catch(() => 1);

  const settings = await db.settings.get('default');
  const prev: BibleHabitState = settings?.bibleHabit ?? {
    currentStreak: 0,
    longestStreak: 0,
    completedDates: [],
    totalChaptersRead: 0,
  };

  const datesSet = new Set(prev.completedDates);
  const alreadyDoneToday = datesSet.has(todayStr);
  datesSet.add(todayStr);

  let nextStreak = prev.currentStreak;
  if (!alreadyDoneToday) {
    if (prev.lastCompletedDate === yesterdayStr || prev.currentStreak === 0) {
      nextStreak = prev.currentStreak + 1;
    } else if (prev.lastCompletedDate !== todayStr) {
      nextStreak = 1;
    }
  } else if (nextStreak === 0) {
    nextStreak = 1;
  }

  const nextState: BibleHabitState = {
    currentStreak: nextStreak,
    longestStreak: Math.max(prev.longestStreak, nextStreak),
    completedDates: Array.from(datesSet).sort().slice(-60),
    totalChaptersRead: Math.max(allReadCount, prev.totalChaptersRead + (alreadyDoneToday ? 0 : 1)),
    lastCompletedDate: todayStr,
  };

  await db.settings
    .update('default', {
      bibleHabit: nextState,
      updatedAt: Date.now(),
      dirty: 1,
    })
    .catch(() => undefined);

  return nextState;
}

const CATEGORY_REASON_MAP: Record<BookCategory, string> = {
  'holy-spirit':
    'Directly builds your daily fellowship, sensitivity, and walk with the person of the Holy Spirit.',
  faith:
    'Equips you with unshakable scriptural faith to stand on God’s promises until victory manifests.',
  'hearing-from-god':
    'Trains your spiritual ears to recognize God’s voice and discern His will for your life decisions.',
  healing:
    'Anchors your heart in God’s covenant promises for divine healing, health, and wholeness.',
  'character-emotions':
    'Gives you practical biblical keys to master your emotions, renew your mind, and walk in peace.',
  addiction:
    'Empowers you to break unwanted habits and walk in the true freedom and self-control of Christ.',
  discipleship:
    'Strengthens your daily spiritual discipline, Christlike character, and maturity in the Lord.',
  'bible-commentary':
    'Unlocks deeper verse-by-verse revelation and understanding of the Scriptures.',
  evangelism:
    'Fires up your passion for soul winning and sharing the Gospel with supernatural power.',
  'gods-generals':
    'Inspires your faith through the real-life testimonies and lessons of great revival pioneers.',
  other:
    'Rich classic ministry wisdom to strengthen your daily walk with God.',
};

export function recommendBooksForSpiritualDemands(
  allBooks: Book[],
  onboarding?: UserOnboardingProfile | null,
  customDemandQuery?: string,
  limit = 6
): RecommendedBookItem[] {
  if (allBooks.length === 0) return [];

  const purposes = onboarding?.spiritualPurposes ?? [
    'holy-spirit',
    'faith',
    'hearing-from-god',
  ];
  const combinedQuery =
    `${customDemandQuery ?? ''} ${onboarding?.spiritualDemandsText ?? ''}`.toLowerCase();
  const queryTerms = combinedQuery
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));

  // Detect category keywords in customDemandQuery
  const demandCategories = new Set<BookCategory>(purposes);
  if (/spirit|anoint|tongues|fellowship|power/.test(combinedQuery))
    demandCategories.add('holy-spirit');
  if (/heal|sick|health|pain|body|miracle/.test(combinedQuery))
    demandCategories.add('healing');
  if (/voice|hear|lead|direction|will|purpose|call/.test(combinedQuery))
    demandCategories.add('hearing-from-god');
  if (/emotion|anger|fear|worry|anxiet|peace|mind|depress|temper/.test(combinedQuery))
    demandCategories.add('character-emotions');
  if (/habit|addict|free|deliver|flesh|sin|discipline/.test(combinedQuery))
    demandCategories.add('addiction');
  if (/faith|believe|mountain|promise|victory/.test(combinedQuery))
    demandCategories.add('faith');
  if (/soul|evangel|witness|preach|gospel/.test(combinedQuery))
    demandCategories.add('evangelism');
  if (/general|revival|history|biograph/.test(combinedQuery))
    demandCategories.add('gods-generals');

  const scored = allBooks.map((book) => {
    let score = 0;
    const titleLower = book.title.toLowerCase();
    const authorLower = (book.author ?? '').toLowerCase();

    const purposeIdx = purposes.indexOf(book.category);
    if (purposeIdx === 0) score += 45;
    else if (purposeIdx === 1) score += 38;
    else if (purposeIdx >= 2) score += 30;
    else if (demandCategories.has(book.category)) score += 25;

    for (const term of queryTerms) {
      if (titleLower.includes(term)) score += 22;
      if (authorLower.includes(term)) score += 15;
      if (book.category.includes(term)) score += 12;
    }

    // Prefer rich multi-chapter books
    if (book.chapterCount >= 4) score += 8;
    if (book.pageCount >= 30) score += 5;

    return { book, score };
  });

  scored.sort((a, b) => b.score - a.score);

  // Pick diverse top books (avoid picking 5 books by the exact same title prefix)
  const picked: RecommendedBookItem[] = [];
  const seenCategories = new Map<BookCategory, number>();

  for (const item of scored) {
    const catCount = seenCategories.get(item.book.category) ?? 0;
    if (catCount >= 2 && picked.length < limit && scored.length > limit * 2) {
      continue;
    }
    seenCategories.set(item.book.category, catCount + 1);
    const catLabel =
      CATEGORY_LABELS[item.book.category] ?? item.book.category;
    const ageTailoring = onboarding?.ageGradeLabel
      ? ` Tailored for your ${onboarding.ageGradeLabel.split(' (')[0]} journey.`
      : '';

    picked.push({
      book: item.book,
      matchBadge: `Matched for ${catLabel}`,
      reason: `${CATEGORY_REASON_MAP[item.book.category] ?? CATEGORY_REASON_MAP.other}${ageTailoring}`,
    });

    if (picked.length >= limit) break;
  }

  return picked;
}

export async function gatherUserReadingContext(
  overrideBookId?: string,
  overrideChapterIdx?: number
): Promise<UserReadingContext> {
  const ctx: UserReadingContext = {};

  try {
    const settings = await db.settings.get('default');
    if (settings) {
      ctx.onboardingProfile =
        settings.onboardingProfile ?? settings.googleUser?.onboarding ?? null;
      ctx.bibleHabit = settings.bibleHabit ?? null;
      ctx.userName = settings.googleUser?.name;
    }

    let targetBookId = overrideBookId ? resolveBookId(overrideBookId) : undefined;
    let targetChIdx = overrideChapterIdx ?? 0;

    if (!targetBookId) {
      if (typeof window !== 'undefined') {
        try {
          const currentBook = localStorage.getItem('selah_current_reading_book');
          if (currentBook) {
            targetBookId = resolveBookId(currentBook);
          }
        } catch {}
      }

      if (!targetBookId) {
        const recentProg = await db.progress
          .orderBy('updatedAt')
          .reverse()
          .limit(10)
          .toArray();
        const latestBookProg = recentProg.find((p) => p.kind === 'book');
        const latestBibleProg = recentProg.find((p) => p.kind === 'bible');

        if (latestBookProg) {
          targetBookId = resolveBookId(latestBookProg.key.replace(/^book:/, ''));
          targetChIdx = latestBookProg.position.chapterIndex ?? 0;
        }
        if (latestBibleProg) {
          ctx.recentBibleRef =
            latestBibleProg.title || latestBibleProg.key.replace(/^bible:/, '');
        }
      }
    }

    if (targetBookId) {
      const { book: bk, chapters: chs } =
        await loadBookWithChaptersDeployed(targetBookId);

      if (bk && chs.length > 0) {
      const ch = chs[targetChIdx] ?? chs[0];
      let substantiveParas = (ch?.paragraphs ?? [])
        .filter(isSubstantiveParagraph)
        .map(stripMarkdownArtifacts);

      if (substantiveParas.length < 2 && chs.length > 1) {
        for (const candidate of chs) {
          const filtered = candidate.paragraphs
            .filter(isSubstantiveParagraph)
            .map(stripMarkdownArtifacts);
          if (filtered.length >= 2) {
            substantiveParas = [...substantiveParas, ...filtered];
            break;
          }
        }
      }

      ctx.activeBookId = bk.id;
      ctx.activeBookTitle = bk.title;
      ctx.activeBookAuthor = bk.author;
      ctx.activeBookCategory = bk.category;
      ctx.activeChapterIndex = ch?.index ?? 0;
      ctx.activeChapterTitle = stripMarkdownArtifacts(ch?.title ?? 'Chapter 1');
      ctx.activeChapterParagraphs = substantiveParas.slice(0, 8);
    }
  }

    const recentNotes = await db.notes
      .orderBy('updatedAt')
      .reverse()
      .limit(3)
      .toArray();
    ctx.recentNotesSummary = recentNotes
      .filter((n) => !n.deletedAt)
      .map((n) => `${n.title}: ${n.body.slice(0, 120)}`);
  } catch {
    // Ignore DB read issues
  }

  return ctx;
}

export interface ClassicAuthorTeaching {
  id: string;
  author: string;
  category: BookCategory;
  signatureTeaching: string;
  keyPassage: string;
  recommendedClassic: string;
  keywords: string[];
}

export const CLASSIC_AUTHORS_THEOLOGY: ClassicAuthorTeaching[] = [
  {
    id: 'kenneth-hagin',
    author: 'Kenneth E. Hagin',
    category: 'faith',
    signatureTeaching:
      'Faith is born of the Word. You believe in your heart, confess with your mouth, and stand on the authority of the Believer without wavering.',
    keyPassage: 'Mark 11:23-24 & Romans 10:10',
    recommendedClassic: 'The Believer’s Authority',
    keywords: [
      'faith',
      'authority',
      'believe',
      'confess',
      'speak',
      'mountain',
      'name of jesus',
      'doubt',
      'hagin',
    ],
  },
  {
    id: 'andrew-wommack',
    author: 'Andrew Wommack',
    category: 'faith',
    signatureTeaching:
      'Grace has already provided everything you will ever need; faith does not move God, faith simply reaches out and appropriates what Jesus already accomplished on the Cross.',
    keyPassage: 'Ephesians 2:8-9 & 2 Peter 1:3',
    recommendedClassic: 'Grace: The Power of the Gospel',
    keywords: [
      'grace',
      'faith',
      'effortless',
      'spirit soul and body',
      'already got it',
      'wommack',
      'trying',
    ],
  },
  {
    id: 'smith-wigglesworth',
    author: 'Smith Wigglesworth',
    category: 'faith',
    signatureTeaching:
      'I am not moved by what I see; I am not moved by what I feel; I am moved only by what I believe. Uncompromising faith in the Holy Ghost raises the dead and shatters every bondage.',
    keyPassage: 'Hebrews 11:1 & Mark 9:23',
    recommendedClassic: 'Ever Increasing Faith',
    keywords: [
      'wigglesworth',
      'ever increasing',
      'unmoved',
      'power',
      'impossible',
      'signs',
      'wonders',
      'miracle',
    ],
  },
  {
    id: 'john-g-lake',
    author: 'John G. Lake',
    category: 'healing',
    signatureTeaching:
      'Divine healing is the transmission of the living, resurrected life of Jesus Christ into mortal flesh. Stand in divine authority over every sickness as an outlaw.',
    keyPassage: 'Romans 8:11 & Acts 10:38',
    recommendedClassic: 'John G. Lake on Divine Healing',
    keywords: [
      'healing',
      'lake',
      'sickness',
      'disease',
      'infirmity',
      'health',
      'technician',
      'dominion',
      'cure',
    ],
  },
  {
    id: 'watchman-nee',
    author: 'Watchman Nee',
    category: 'discipleship',
    signatureTeaching:
      'Spiritual victory begins not by struggling against the flesh, but by resting in our seated position with Christ in heavenly places: Sit, Walk, and Stand.',
    keyPassage: 'Ephesians 2:6 & Galatians 2:20',
    recommendedClassic: 'The Normal Christian Life',
    keywords: [
      'watchman nee',
      'flesh',
      'spirit',
      'sit walk stand',
      'rest',
      'spiritual man',
      'surrender',
      'striving',
    ],
  },
  {
    id: 'joyce-meyer',
    author: 'Joyce Meyer',
    category: 'character-emotions',
    signatureTeaching:
      'The mind is the battlefield. You cannot expect a peaceful, victorious life while tolerating anxious, bitter, or defeated thoughts. Renew your mind daily with Scripture.',
    keyPassage: 'Romans 12:2 & Philippians 4:6-8',
    recommendedClassic: 'Battlefield of the Mind',
    keywords: [
      'mind',
      'anxious',
      'anxiety',
      'fear',
      'joyce meyer',
      'worry',
      'emotions',
      'habits',
      'thoughts',
      'anger',
      'hurt',
    ],
  },
  {
    id: 'derek-prince',
    author: 'Derek Prince',
    category: 'healing',
    signatureTeaching:
      'At Calvary, the Divine Exchange was accomplished: Jesus took our sickness, curse, and sin that we might receive His health, blessing, and righteousness.',
    keyPassage: 'Isaiah 53:4-5 & Galatians 3:13-14',
    recommendedClassic: 'Blessing or Curse: You Can Choose',
    keywords: [
      'derek prince',
      'curse',
      'blessing',
      'deliverance',
      'exchange',
      'blood of jesus',
      'iniquity',
      'oppression',
    ],
  },
  {
    id: 'kathryn-kuhlman',
    author: 'Kathryn Kuhlman',
    category: 'holy-spirit',
    signatureTeaching:
      'The Holy Spirit is not a nebulous force or emotion; He is a Divine Person who yearns for intimate, unbroken fellowship and total surrender.',
    keyPassage: '2 Corinthians 13:14 & John 14:16-17',
    recommendedClassic: 'The Greatest Power in the World',
    keywords: [
      'kuhlman',
      'holy spirit',
      'fellowship',
      'surrender',
      'presence',
      'grieve',
      'communion',
      'friendship',
    ],
  },
  {
    id: 'benny-hinn',
    author: 'Benny Hinn',
    category: 'holy-spirit',
    signatureTeaching:
      'Daily communion with the Holy Spirit turns routine religion into a blazing friendship with God, releasing the supernatural anointing upon your life.',
    keyPassage: 'Acts 1:8 & John 16:13',
    recommendedClassic: 'Good Morning, Holy Spirit',
    keywords: [
      'benny hinn',
      'good morning',
      'anointing',
      'communion',
      'holy spirit',
      'walk with god',
    ],
  },
  {
    id: 'tl-osborn',
    author: 'T.L. Osborn',
    category: 'evangelism',
    signatureTeaching:
      'Faith begins where the will of God is known. God’s Word is God speaking to you; what He promised in Christ, He is actively present to perform in your body and soul today.',
    keyPassage: 'Mark 16:15-18 & 3 John 1:2',
    recommendedClassic: 'Healing the Sick',
    keywords: [
      'osborn',
      'soulwinning',
      'healing the sick',
      'witness',
      'gospel',
      'compassion',
      'whosoever',
    ],
  },
  {
    id: 'roberts-liardon',
    author: 'Roberts Liardon',
    category: 'gods-generals',
    signatureTeaching:
      'Revival fires are kept burning through radical prayer, deep humility, and avoiding the traps of spiritual compromise that ensnared past pioneers.',
    keyPassage: '1 Corinthians 10:11-12 & 2 Timothy 4:7',
    recommendedClassic: 'God’s Generals',
    keywords: [
      'generals',
      'revival',
      'liardon',
      'history',
      'pioneers',
      'perseverance',
      'anointing',
    ],
  },
  {
    id: 'charles-spurgeon',
    author: 'Charles Spurgeon',
    category: 'discipleship',
    signatureTeaching:
      'Rest your soul entirely upon the finished work of Jesus. His grace is deeper than all your shortcomings and His love will never let you go.',
    keyPassage: 'Romans 5:1 & Psalm 23:1-3',
    recommendedClassic: 'All of Grace',
    keywords: [
      'spurgeon',
      'grace',
      'mercy',
      'cross',
      'shepherd',
      'comfort',
      'peace',
    ],
  },
  {
    id: 'aw-tozer',
    author: 'A.W. Tozer',
    category: 'discipleship',
    signatureTeaching:
      'We are made to experience God face to face. Cultivate the habit of meditating on God’s majesty above worldly distractions.',
    keyPassage: 'Psalm 42:1-2 & Jeremiah 29:13',
    recommendedClassic: 'The Pursuit of God',
    keywords: [
      'tozer',
      'pursuit of god',
      'presence',
      'holiness',
      'thirst',
      'hunger',
      'worship',
    ],
  },
  {
    id: 'andrew-murray',
    author: 'Andrew Murray',
    category: 'discipleship',
    signatureTeaching:
      'The highest secret of spiritual power is unbroken communion with Jesus Christ: abiding in the Vine, waiting in quiet surrender before God, and the ministry of prevailing intercession.',
    keyPassage: 'John 15:4-7 & Hebrews 7:25',
    recommendedClassic: 'Abide in Christ',
    keywords: [
      'andrew murray',
      'murray',
      'abide',
      'surrender',
      'waiting on god',
      'intercession',
      'vine',
      'humility',
      'prayer life',
    ],
  },
  {
    id: 'ew-kenyon',
    author: 'E.W. Kenyon',
    category: 'faith',
    signatureTeaching:
      'The Blood Covenant is the legal bedrock of redemption. Righteousness is the ability to stand in the Presence of God the Father without guilt, condemnation, or a sense of inferiority, as though sin had never been.',
    keyPassage: '2 Corinthians 5:21 & Hebrews 9:11-14',
    recommendedClassic: 'The Blood Covenant',
    keywords: [
      'kenyon',
      'blood covenant',
      'two kinds of faith',
      'what happened from the cross to the throne',
      'in his presence',
      'righteousness',
      'new creation',
      'confession',
    ],
  },
  {
    id: 'ff-bosworth',
    author: 'F.F. Bosworth',
    category: 'healing',
    signatureTeaching:
      'Physical healing is provided in the Atonement of Jesus Christ just as surely as the forgiveness of sins. Faith begins where the will of God is known, and God’s will is always to heal.',
    keyPassage: 'Matthew 8:16-17 & 1 Peter 2:24',
    recommendedClassic: 'Christ the Healer',
    keywords: [
      'bosworth',
      'christ the healer',
      'healing in the atonement',
      'stripes',
      'will of god to heal',
      'sickness',
    ],
  },
  {
    id: 'oral-roberts',
    author: 'Oral Roberts',
    category: 'faith',
    signatureTeaching:
      'God is a good God! When you plant a seed of faith from your need, you release a point of contact for God to open the windows of heaven and work supernatural miracles.',
    keyPassage: 'Luke 6:38 & 3 John 1:2',
    recommendedClassic: 'The Miracle of Seed-Faith',
    keywords: [
      'oral roberts',
      'seed faith',
      'point of contact',
      'deliverance from alcohol',
      'expect a miracle',
      'something good',
    ],
  },
  {
    id: 'david-oyedepo',
    author: 'David O. Oyedepo',
    category: 'faith',
    signatureTeaching:
      'Faith is not a passive stance; it is putting God’s Word to work with high-praise and unwavering covenant conviction to produce supernatural turnaround results.',
    keyPassage: '1 John 5:4 & Habakkuk 2:4',
    recommendedClassic: 'Understanding Faith',
    keywords: [
      'oyedepo',
      'david oyedepo',
      'turnaround',
      'winners',
      'covenant',
      'praise',
      'satan get lost',
      'winning prayer',
    ],
  },
  {
    id: 'benson-idahosa',
    author: 'Benson Idahosa',
    category: 'faith',
    signatureTeaching:
      'Faith doesn’t make things easy; it makes them possible. My God is not a poor God. Bold, aggressive faith in the living Word breaks every generational curse and commands power.',
    keyPassage: 'Mark 9:23 & Acts 4:33',
    recommendedClassic: 'Faith to Change the World',
    keywords: [
      'idahosa',
      'benson idahosa',
      'fire in his bones',
      'bold faith',
      'african revival',
      'miracles',
    ],
  },
  {
    id: 'chris-oyakhilome',
    author: 'Chris Oyakhilome',
    category: 'faith',
    signatureTeaching:
      'You are not an ordinary person; you have the transcendent, incorruptible Zoe-life of God inside you. Reign as a king in life through the power of your spoken confession.',
    keyPassage: 'Romans 8:37 & 1 John 4:4',
    recommendedClassic: 'None of These Diseases',
    keywords: [
      'oyakhilome',
      'pastor chris',
      'zoe',
      'higher life',
      'rhapsody',
      'seven spirits of god',
      'new creation realities',
    ],
  },
  {
    id: 'ea-adeboye',
    author: 'Pastor E.A. Adeboye',
    category: 'discipleship',
    signatureTeaching:
      'Holiness is the master key to divine presence and supernatural breakthroughs. When your ways please the Lord, His glory covers you and your prayers receive immediate answers.',
    keyPassage: 'Hebrews 12:14 & Psalm 91:1',
    recommendedClassic: 'In the Presence of the Holy Spirit',
    keywords: [
      'adeboye',
      'pastor adeboye',
      'open heavens',
      'holiness',
      'divine encounter',
      'rccg',
      'fellowship with god',
    ],
  },
  {
    id: 'david-cho',
    author: 'David Yonggi Cho',
    category: 'faith',
    signatureTeaching:
      'Incubate your faith through the fourth dimension: clearly visualize God’s promise in prayer, speak creative words into the spiritual realm, and refuse all doubt.',
    keyPassage: 'Romans 4:17 & Hebrews 11:3',
    recommendedClassic: 'The Fourth Dimension',
    keywords: [
      'yonggi cho',
      'david cho',
      'fourth dimension',
      'incubation',
      'prayer mountain',
      'speaking into existence',
    ],
  },
  {
    id: 'kenneth-copeland',
    author: 'Kenneth Copeland',
    category: 'faith',
    signatureTeaching:
      'Faith is a spiritual force generated in your heart by God’s Word. When spoken from your mouth in covenant authority, it enforces victory over the world, the flesh, and the devil.',
    keyPassage: 'Mark 11:22-24 & Galatians 3:13-14',
    recommendedClassic: 'The Force of Faith',
    keywords: [
      'copeland',
      'kenneth copeland',
      'force of faith',
      'discipline your flesh',
      'covenant wealth',
      'blessing of abraham',
    ],
  },
  {
    id: 'myles-munroe',
    author: 'Dr. Myles Munroe',
    category: 'discipleship',
    signatureTeaching:
      'When the purpose of a thing is not known, abuse is inevitable. Prayer is not begging God to do our will; prayer is earthly license for heavenly intervention according to Kingdom principles.',
    keyPassage: 'Matthew 6:9-10 & Proverbs 19:21',
    recommendedClassic: 'Understanding the Purpose and Power of Prayer',
    keywords: [
      'myles munroe',
      'munroe',
      'purpose',
      'kingdom principles',
      'potential',
      'destiny',
      'leadership',
    ],
  },
  {
    id: 'charles-hunter',
    author: 'Charles and Frances Hunter',
    category: 'healing',
    signatureTeaching:
      'Every believer in Jesus Christ has the authority to lay hands on the sick and see them recover. Step out boldly in divine love and expect the miraculous.',
    keyPassage: 'Mark 16:17-18 & James 5:14-15',
    recommendedClassic: 'Handbook for Healing',
    keywords: [
      'hunter',
      'happy hunters',
      'charles hunter',
      'frances hunter',
      'handbook for healing',
      'laying on of hands',
    ],
  },
  {
    id: 'arthur-wallis',
    author: 'Arthur Wallis',
    category: 'discipleship',
    signatureTeaching:
      'Biblical fasting is God’s chosen way to humble the soul, sharpen spiritual perception, and release breakthroughs where routine praying seems hindered.',
    keyPassage: 'Isaiah 58:6-8 & Matthew 6:16-18',
    recommendedClassic: 'God’s Chosen Fast',
    keywords: [
      'arthur wallis',
      'wallis',
      'fasting',
      'gods chosen fast',
      'revival praying',
      'humbling the soul',
    ],
  },
  {
    id: 'jim-cymbala',
    author: 'Jim Cymbala',
    category: 'discipleship',
    signatureTeaching:
      'The true spiritual gauge of any believer or church is the prayer meeting. When we call upon the Lord with a desperate, humble heart, the Holy Spirit moves with fresh wind and fire.',
    keyPassage: 'Acts 4:31 & 2 Chronicles 7:14',
    recommendedClassic: 'Fresh Wind, Fresh Fire',
    keywords: [
      'cymbala',
      'jim cymbala',
      'fresh wind fresh fire',
      'prayer meeting',
      'brooklyn tabernacle',
      'desperate prayer',
    ],
  },
  {
    id: 'zac-poonen',
    author: 'Zac Poonen',
    category: 'discipleship',
    signatureTeaching:
      'Real discipleship begins with taking up your cross daily, walking in absolute inner purity, and conquering pride, lust, and hypocrisy by the Holy Spirit.',
    keyPassage: 'Luke 9:23 & Matthew 5:8',
    recommendedClassic: 'Practical Discipleship',
    keywords: [
      'zac poonen',
      'poonen',
      'practical discipleship',
      'cross',
      'purity',
      'hypocrisy',
      'discipleship',
    ],
  },
];

export async function resolveMultiTranslationVerse(
  bookOsis: string,
  chapter: number,
  verseNum: number
): Promise<{
  osisId: string;
  reference: string;
  text: string;
  translation: TranslationCode;
  alternativeTranslations: Array<{ translation: TranslationCode; text: string }>;
}> {
  const [kjvData, nltData, bsbData, webData, asvData, yltData] = await Promise.all([
    loadBibleChapter('KJV', bookOsis, chapter).catch(() => null),
    loadBibleChapter('NLT', bookOsis, chapter).catch(() => null),
    loadBibleChapter('BSB', bookOsis, chapter).catch(() => null),
    loadBibleChapter('WEB', bookOsis, chapter).catch(() => null),
    loadBibleChapter('ASV', bookOsis, chapter).catch(() => null),
    loadBibleChapter('YLT', bookOsis, chapter).catch(() => null),
  ]);

  const kjvV =
    kjvData?.verses.find((v) => v.verse === verseNum) ?? kjvData?.verses[0];
  const nltV =
    nltData?.verses.find((v) => v.verse === verseNum) ?? nltData?.verses[0];
  const bsbV =
    bsbData?.verses.find((v) => v.verse === verseNum) ?? bsbData?.verses[0];
  const webV =
    webData?.verses.find((v) => v.verse === verseNum) ?? webData?.verses[0];
  const asvV =
    asvData?.verses.find((v) => v.verse === verseNum) ?? asvData?.verses[0];
  const yltV =
    yltData?.verses.find((v) => v.verse === verseNum) ?? yltData?.verses[0];

  const osisId = `${bookOsis}.${chapter}.${verseNum}`;
  const reference = formatOsisReference(osisId);
  const primaryText = kjvV?.text || nltV?.text || webV?.text || asvV?.text || '';

  const altList: Array<{ translation: TranslationCode; text: string }> = [];
  if (nltV?.text && nltV.text !== primaryText) {
    altList.push({ translation: 'NLT', text: nltV.text });
  }
  if (bsbV?.text && bsbV.text !== primaryText) {
    altList.push({ translation: 'BSB', text: bsbV.text });
  }
  if (
    webV?.text &&
    webV.text !== primaryText &&
    !altList.some((a) => a.text === webV.text)
  ) {
    altList.push({ translation: 'WEB', text: webV.text });
  }
  if (
    asvV?.text &&
    asvV.text !== primaryText &&
    !altList.some((a) => a.text === asvV.text)
  ) {
    altList.push({ translation: 'ASV', text: asvV.text });
  }
  if (
    yltV?.text &&
    yltV.text !== primaryText &&
    !altList.some((a) => a.text === yltV.text)
  ) {
    altList.push({ translation: 'YLT', text: yltV.text });
  }

  return {
    osisId,
    reference,
    text: primaryText,
    translation: 'KJV',
    alternativeTranslations: altList,
  };
}

export async function generatePersonalAiResponse(
  userPrompt: string,
  history: ChatMessage[],
  overrideBookId?: string,
  overrideChapterIdx?: number,
  pastConversationsSummary?: string
): Promise<Omit<ChatMessage, 'id' | 'createdAt'>> {
  const readingCtx = await gatherUserReadingContext(
    overrideBookId,
    overrideChapterIdx
  );
  const { chunks, searcher } = await getGlobalRagIndex();

  const trimmedPrompt = userPrompt.trim();
  const isGreeting =
    /^(hi|hello|hey|shalom|good morning|good afternoon|good evening|how are you|who are you|what can you do)\b/i.test(
      trimmedPrompt
    ) && trimmedPrompt.split(/\s+/).length <= 8;

  const isAskingAboutCurrentReading =
    /\b(just read|reading|this chapter|this book|current book|apply what i|summarize|summary|what is this about|explain this)\b/i.test(
      trimmedPrompt
    );

  const isAskingForBookRecommendation =
    /\b(recommend|recommendation|suggest|which book|what book|books should i read|spiritual demand|books for my)\b/i.test(
      trimmedPrompt
    );

  const isAskingForBibleHabit =
    /\b(bible habit|consistent|consistency|streak|daily bible|reading plan|keep a habit)\b/i.test(
      trimmedPrompt
    );

  let keywords = extractSearchKeywords(trimmedPrompt);

  if (
    isAskingForBookRecommendation &&
    readingCtx.onboardingProfile?.spiritualPurposes?.length
  ) {
    const purposeWords = readingCtx.onboardingProfile.spiritualPurposes
      .map((c) => c.replace(/-/g, ' '))
      .join(' ');
    keywords = `${keywords} ${purposeWords} ${readingCtx.onboardingProfile.spiritualDemandsText ?? ''}`.trim();
  } else if (
    (isAskingAboutCurrentReading || !keywords) &&
    readingCtx.activeBookTitle
  ) {
    const bookKeywords = extractSearchKeywords(
      `${readingCtx.activeBookTitle} ${readingCtx.activeBookCategory ?? ''} ${(
        readingCtx.activeChapterParagraphs?.[0] ?? ''
      ).slice(0, 160)}`
    );
    keywords = `${keywords} ${bookKeywords}`.trim();
  }

  let searchResults: RagChunk[] = [];
  if (keywords) {
    searchResults = (
      searcher.search(keywords, {
        combineWith: 'OR',
      }) as unknown as RagChunk[]
    ).filter((c) => isSubstantiveParagraph(c.text));
  }

  const activeBookChunks: RagChunk[] = (
    readingCtx.activeChapterParagraphs ?? []
  )
    .filter(isSubstantiveParagraph)
    .map((text, idx) => ({
      id: `${readingCtx.activeBookId}:${readingCtx.activeChapterIndex ?? 0}:${idx}`,
      bookId: readingCtx.activeBookId ?? 'bk-57-a5938c5dfd',
      bookTitle: readingCtx.activeBookTitle ?? 'The Force of Faith',
      author: readingCtx.activeBookAuthor ?? 'Kenneth Copeland',
      category: readingCtx.activeBookCategory ?? 'faith',
      chapterIndex: readingCtx.activeChapterIndex ?? 0,
      chapterTitle: readingCtx.activeChapterTitle ?? 'Chapter 1',
      paragraphIndex: idx,
      text: stripMarkdownArtifacts(text),
      scriptures: extractScriptureCitationsFromText(text).map((s) => s.osisId),
    }));

  let candidateChunks: RagChunk[] = [];
  if (isAskingForBookRecommendation) {
    const allBooks = await db.books.toArray();
    const recItems = recommendBooksForSpiritualDemands(
      allBooks,
      readingCtx.onboardingProfile,
      trimmedPrompt,
      4
    );
    const recBookIds = new Set(recItems.map((r) => r.book.id));
    const recChunks = chunks.filter(
      (c) => recBookIds.has(c.bookId) && isSubstantiveParagraph(c.text)
    );
    candidateChunks = [...recChunks, ...searchResults];
  } else if (isAskingAboutCurrentReading || (readingCtx.activeBookId && !isAskingForBookRecommendation)) {
    // Keep focus strictly on the user's current book on their desk!
    const matchingBookChunks = searchResults.filter((c) => c.bookId === readingCtx.activeBookId);
    candidateChunks = [
      ...activeBookChunks,
      ...matchingBookChunks,
    ];
    if (candidateChunks.length === 0) {
      candidateChunks = activeBookChunks.slice(0, 3);
    }
  } else {
    candidateChunks = [...searchResults, ...activeBookChunks.slice(0, 2)];
  }

  if (candidateChunks.length === 0) {
    const targetCat =
      readingCtx.onboardingProfile?.spiritualPurposes?.[0] ??
      readingCtx.activeBookCategory ??
      'faith';
    candidateChunks = chunks
      .filter((c) => c.category === targetCat && isSubstantiveParagraph(c.text))
      .slice(0, 6);
  }

  // Deduplicate by bookId so we show diverse books without repeating the same book 3 times
  const topPassages: RagChunk[] = [];
  const seenBooks = new Set<string>();
  for (const hit of candidateChunks) {
    if (!seenBooks.has(hit.bookId) && isSubstantiveParagraph(hit.text)) {
      seenBooks.add(hit.bookId);
      topPassages.push({
        ...hit,
        text: stripMarkdownArtifacts(hit.text),
        chapterTitle: stripMarkdownArtifacts(hit.chapterTitle),
      });
    }
    if (topPassages.length >= 4) break;
  }

  // Resolve relevant Bible verses across translations
  const citedScriptures: Array<{
    osisId: string;
    reference: string;
    text: string;
    translation?: TranslationCode;
    alternativeTranslations?: Array<{ translation: TranslationCode; text: string }>;
  }> = [];

  const todayPlan = getTodayBibleHabitPlan(readingCtx.onboardingProfile);
  const directRef = parseBibleReference(trimmedPrompt);
  if (directRef) {
    const multi = await resolveMultiTranslationVerse(
      directRef.bookOsis,
      directRef.chapter,
      directRef.verseStart ?? 1
    );
    citedScriptures.push(multi);
  } else if (isAskingForBibleHabit) {
    const multi = await resolveMultiTranslationVerse(
      todayPlan.bookOsis,
      todayPlan.chapter,
      1
    );
    citedScriptures.push(multi);
  }

  const chunkOsisIds = Array.from(
    new Set(
      topPassages.flatMap((p) =>
        p.scriptures && p.scriptures.length > 0
          ? p.scriptures
          : extractScriptureCitationsFromText(p.text).map((s) => s.osisId)
      )
    )
  ).slice(0, 3);

  for (const osisId of chunkOsisIds) {
    const parts = osisId.split('.');
    if (parts.length >= 3) {
      if (!citedScriptures.some((s) => s.osisId === osisId)) {
        const multi = await resolveMultiTranslationVerse(
          parts[0],
          Number(parts[1]),
          Number(parts[2])
        );
        citedScriptures.push(multi);
      }
    }
  }

  if (citedScriptures.length === 0) {
    const lower = `${trimmedPrompt} ${readingCtx.activeBookCategory ?? ''}`.toLowerCase();
    const fallbackVotd =
      lower.includes('heal') || lower.includes('sick')
        ? DAILY_VERSES[2]
        : lower.includes('spirit') ||
            lower.includes('lead') ||
            lower.includes('voice')
          ? DAILY_VERSES[0]
          : lower.includes('word') || lower.includes('mountain')
            ? DAILY_VERSES[4]
            : DAILY_VERSES[1];
    citedScriptures.push({
      osisId: fallbackVotd.osisId,
      reference: fallbackVotd.reference,
      text: fallbackVotd.text.KJV,
      translation: 'KJV' as TranslationCode,
      alternativeTranslations: [
        {
          translation: 'NLT' as TranslationCode,
          text: fallbackVotd.text.WEB || fallbackVotd.text.BSB,
        },
        { translation: 'BSB' as TranslationCode, text: fallbackVotd.text.BSB },
      ].filter((t) => t.text && t.text !== fallbackVotd.text.KJV),
    });
  }

  // Match theological pillars from the 157 Christian classics
  const matchedPillars: ClassicAuthorTeaching[] = [];
  const lowerPrompt = trimmedPrompt.toLowerCase();
  for (const item of CLASSIC_AUTHORS_THEOLOGY) {
    if (
      item.keywords.some((k) => lowerPrompt.includes(k)) ||
      (readingCtx.activeBookAuthor &&
        readingCtx.activeBookAuthor.toLowerCase().includes(item.author.toLowerCase())) ||
      readingCtx.activeBookCategory === item.category
    ) {
      if (!matchedPillars.some((p) => p.id === item.id)) {
        matchedPillars.push(item);
      }
    }
    if (matchedPillars.length >= 2) break;
  }
  if (matchedPillars.length === 0) {
    matchedPillars.push(CLASSIC_AUTHORS_THEOLOGY[0]);
  }

  const primaryPassage = topPassages[0];
  const secondaryPassage = topPassages[1];
  const primaryScripture = citedScriptures[0];
  const streakCount = readingCtx.bibleHabit?.currentStreak ?? 1;
  const goalMins = readingCtx.onboardingProfile?.dailyHabitGoalMinutes ?? 20;

  const dailyApplications = [
    `Complete today’s ${goalMins}-minute Bible habit in ${todayPlan.bookName} ${todayPlan.chapter} (${todayPlan.theme}) to nurture your daily fidelity in the Word.`,
    primaryPassage
      ? `Read a chapter in "${primaryPassage.bookTitle}" by ${primaryPassage.author} and apply its truth whenever pressure or decisions arise today.`
      : `Meditate on ${primaryScripture.reference} morning and night so your mind stays anchored in God’s Word.`,
    secondaryPassage
      ? `Explore "${secondaryPassage.bookTitle}" by ${secondaryPassage.author} next—it pairs directly with your spiritual focus.`
      : `Spend quiet time in the sanctuary soaking meditations in My Bible Buddy to center your heart upon the Lord.`,
  ];

  const prayerConfession = `Father, thank You for Your living Word in ${primaryScripture.reference}. Today I commit my heart to a consistent daily walk with You. Thank You for giving me wisdom, discipline, and sensitivity to the Holy Spirit in every area of my life, in Jesus’ name. Amen!`;

  // Try online LLM endpoint (/api/chat) for fluent conversational prose
  if (typeof window !== 'undefined' && navigator.onLine) {
    try {
      const savedKey =
        window.localStorage.getItem('selah_gemini_api_key') ?? undefined;
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmedPrompt,
          apiKeyOverride: savedKey,
          pastConversationsSummary,
          readingContext: readingCtx,
          retrievedPassages: topPassages.map((p) => ({
            bookId: p.bookId,
            bookTitle: p.bookTitle,
            author: p.author,
            chapterTitle: p.chapterTitle,
            text: getCleanShortSnippet(p.text, 280),
          })),
          retrievedScriptures: citedScriptures.map((s) => ({
            reference: s.reference,
            text: s.text,
          })),
          history: history.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          reply?: string;
        };
        if (data.reply && data.reply.length > 20) {
          return {
            role: 'assistant',
            content: data.reply,
          };
        }
      }
    } catch {
      // Fall back seamlessly to local synthesis
    }
  }

  // Warm, deeply affectionate Christian friend fallback
  const paragraphs: string[] = [];
  const firstName = readingCtx.userName?.split(' ')[0] || 'beloved friend';

  const bestScripture = citedScriptures[0];
  const nltText = bestScripture?.alternativeTranslations?.find((a) => a.translation === 'NLT')?.text || bestScripture?.text;
  const bestTranslation = bestScripture?.alternativeTranslations?.some((a) => a.translation === 'NLT') ? 'NLT' : (bestScripture?.translation || 'KJV');

  if (isAskingForBookRecommendation) {
    paragraphs.push(
      `I would love to share a few books that have meant so much to my own heart and will really lift your spirit, ${firstName}:`
    );
    topPassages.slice(0, 3).forEach((p) => {
      paragraphs.push(
        `• [${p.bookTitle} by ${p.author}](/read/${p.bookId}): A wonderful read that speaks right to building unshakeable faith and trusting the Lord.`
      );
    });
    paragraphs.push(
      `Take your time with them, my friend. You can click any of those links to read right now. How is your heart feeling today?`
    );
  } else if (isAskingForBibleHabit) {
    paragraphs.push(
      `I am so proud of you for prioritizing God's Word, ${firstName}! Building this steady walk together is where real peace takes root. You are currently on Day ${streakCount} in the Word.`
    );
    paragraphs.push(
      `For your devotion today, ${todayPlan.bookName} Chapter ${todayPlan.chapter} (${todayPlan.theme}) is such a blessing. As ${bestScripture ? `${bestScripture.reference} (${bestTranslation}) says: “${nltText}”` : 'the Word says, God will keep you in perfect peace when your mind is stayed on Him.'}`
    );
    if (primaryPassage) {
      paragraphs.push(
        `If you have a quiet moment today, you will also love opening [${primaryPassage.bookTitle} by ${primaryPassage.author}](/read/${primaryPassage.bookId}) to strengthen your heart.`
      );
    }
    paragraphs.push(
      `How has your morning or evening quiet time felt lately? Have you been able to find that stillness?`
    );
  } else if (isGreeting) {
    paragraphs.push(
      `Grace and peace to you, ${firstName}! It warms my heart to sit and chat with you today.`
    );
    paragraphs.push(
      readingCtx.activeBookTitle
        ? `I see you have [${readingCtx.activeBookTitle} by ${readingCtx.activeBookAuthor}](/read/${readingCtx.activeBookId}) open. What has the Lord been showing you through it, or is there something weighing on your mind we should talk and pray through together?`
        : `How is your heart feeling today, my friend? Tell me what is on your mind—whether it's a question about Scripture, a decision you are facing, or just something you want to share.`
    );
  } else {
    paragraphs.push(
      `Thank you for opening up your heart about this, ${firstName}. Remember that God is so close to you right in this very moment, and He cares about every detail of your life.`
    );

    if (bestScripture) {
      paragraphs.push(
        `${bestScripture.reference} in the ${bestTranslation} speaks right into what you are walking through: “${nltText}” Let that promise settle deep into your spirit today.`
      );
    }

    if (primaryPassage) {
      paragraphs.push(
        `This reminds me so much of what ${primaryPassage.author} shared in [${primaryPassage.bookTitle}](/read/${primaryPassage.bookId}), where he reminds us that when we anchor our trust in God's faithfulness, fear and anxiety lose all their power.`
      );
    }

    paragraphs.push(
      `Lord Jesus, I lift my dear friend ${firstName} up to You. Wrap them in Your perfect peace, quiet every anxious thought, and let them know deeply how loved and held they are by You today. Amen.`
    );

    paragraphs.push(
      `How does that rest in your spirit, ${firstName}? Tell me how you're feeling right now.`
    );
  }

  return {
    role: 'assistant',
    content: paragraphs.join('\n\n'),
  };
}
