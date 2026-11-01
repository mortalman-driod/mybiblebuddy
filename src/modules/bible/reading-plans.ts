import {
  db,
  getOrCreateSettings,
  type BibleReadingPlanId,
  type BibleReadingPlanRecord,
  type BibleChapterReadRecord,
  type BibleHabitState,
} from '@/db/schema';
import { BIBLE_BOOKS, type BibleBookMeta } from './osis';

export interface PlanReadingItem {
  osisId: string; // e.g. 'GEN.1'
  bookOsis: string;
  bookName: string;
  chapter: number;
}

export interface PlanDaySchedule {
  dayNumber: number;
  title: string;
  readings: PlanReadingItem[];
}

export interface PlanPresetMeta {
  id: BibleReadingPlanId;
  title: string;
  subtitle: string;
  description: string;
  targetDays: number;
  totalChapters: number;
  dailyAverage: number;
  badge: string;
}

export const PLAN_PRESETS: PlanPresetMeta[] = [
  {
    id: 'canonical-365',
    title: 'Canonical 365-Day Journey',
    subtitle: 'Genesis to Revelation in One Year',
    description:
      'A structured, foundational walk through all 66 books of the Bible in canonical order (~3 to 4 chapters per day).',
    targetDays: 365,
    totalChapters: 1189,
    dailyAverage: 3.3,
    badge: 'Most Popular',
  },
  {
    id: 'chronological-365',
    title: 'Chronological 365-Day Journey',
    subtitle: 'Historical Order of Biblical Events',
    description:
      'Experience the narrative as events unfolded in history, connecting Job with Genesis, Davidic Psalms with Kings, and Epistles with Acts.',
    targetDays: 365,
    totalChapters: 1189,
    dailyAverage: 3.3,
    badge: 'Historical Narrative',
  },
  {
    id: 'nt-psalms-90',
    title: 'New Testament & Psalms in 90 Days',
    subtitle: 'Deep Covenant Immersion & Praise',
    description:
      'Read all 260 chapters of the New Testament paired daily with the Psalms in 3 months (~4.5 chapters per day).',
    targetDays: 90,
    totalChapters: 410,
    dailyAverage: 4.6,
    badge: 'Fast-Paced NT',
  },
  {
    id: 'wisdom-30',
    title: 'Wisdom & Praise in 30 Days',
    subtitle: 'All 150 Psalms & 31 Proverbs',
    description:
      'Soak deeply in divine worship and practical biblical wisdom. 5 Psalms and 1 chapter of Proverbs every day (~6 chapters per day).',
    targetDays: 30,
    totalChapters: 181,
    dailyAverage: 6.0,
    badge: 'Wisdom Soaking',
  },
  {
    id: 'gospels-30',
    title: 'The Four Gospels in 30 Days',
    subtitle: 'Walk Closely with Jesus',
    description:
      'All 89 chapters across Matthew, Mark, Luke, and John in 1 month (~3 chapters per day) witnessing Christ’s life, teaching, and miracles.',
    targetDays: 30,
    totalChapters: 89,
    dailyAverage: 3.0,
    badge: 'Christ Focus',
  },
];

export interface BookCategoryGroup {
  name: string;
  testament: 'OT' | 'NT';
  bookOsisList: string[];
}

export const CANONICAL_GROUPS: BookCategoryGroup[] = [
  {
    name: 'Pentateuch / The Law',
    testament: 'OT',
    bookOsisList: ['GEN', 'EXO', 'LEV', 'NUM', 'DEU'],
  },
  {
    name: 'Historical Books',
    testament: 'OT',
    bookOsisList: [
      'JOS', 'JDG', 'RUT', '1SA', '2SA', '1KI', '2KI', '1CH', '2CH', 'EZR', 'NEH', 'EST',
    ],
  },
  {
    name: 'Poetry & Wisdom',
    testament: 'OT',
    bookOsisList: ['JOB', 'PSA', 'PRO', 'ECC', 'SNG'],
  },
  {
    name: 'Major Prophets',
    testament: 'OT',
    bookOsisList: ['ISA', 'JER', 'LAM', 'EZK', 'DAN'],
  },
  {
    name: 'Minor Prophets',
    testament: 'OT',
    bookOsisList: [
      'HOS', 'JOL', 'AMO', 'OBA', 'JON', 'MIC', 'NAM', 'HAB', 'ZEP', 'HAG', 'ZEC', 'MAL',
    ],
  },
  {
    name: 'The Four Gospels',
    testament: 'NT',
    bookOsisList: ['MAT', 'MRK', 'LUK', 'JHN'],
  },
  {
    name: 'Early Church History',
    testament: 'NT',
    bookOsisList: ['ACT'],
  },
  {
    name: 'Pauline Epistles',
    testament: 'NT',
    bookOsisList: [
      'ROM', '1CO', '2CO', 'GAL', 'EPH', 'PHP', 'COL', '1TH', '2TH', '1TI', '2TI', 'TIT', 'PHM',
    ],
  },
  {
    name: 'General Epistles',
    testament: 'NT',
    bookOsisList: ['HEB', 'JAS', '1PE', '2PE', '1JN', '2JN', '3JN', 'JUD'],
  },
  {
    name: 'Prophecy & Apocalyptic',
    testament: 'NT',
    bookOsisList: ['REV'],
  },
];

// Flat list of all 1,189 chapters in canonical order
export const ALL_CANONICAL_CHAPTERS: PlanReadingItem[] = (() => {
  const list: PlanReadingItem[] = [];
  for (const book of BIBLE_BOOKS) {
    for (let ch = 1; ch <= book.chapters; ch++) {
      list.push({
        osisId: `${book.osis}.${ch}`,
        bookOsis: book.osis,
        bookName: book.name,
        chapter: ch,
      });
    }
  }
  return list;
})();

// Chronological ordering of books/chapters
export const CHRONOLOGICAL_CHAPTERS: PlanReadingItem[] = (() => {
  // Approximate historical biblical timeline ordering
  const order: Array<{ osis: string; start: number; end: number }> = [
    { osis: 'GEN', start: 1, end: 11 },
    { osis: 'JOB', start: 1, end: 42 },
    { osis: 'GEN', start: 12, end: 50 },
    { osis: 'EXO', start: 1, end: 40 },
    { osis: 'LEV', start: 1, end: 27 },
    { osis: 'NUM', start: 1, end: 36 },
    { osis: 'DEU', start: 1, end: 34 },
    { osis: 'PSA', start: 90, end: 91 },
    { osis: 'JOS', start: 1, end: 24 },
    { osis: 'JDG', start: 1, end: 21 },
    { osis: 'RUT', start: 1, end: 4 },
    { osis: '1SA', start: 1, end: 31 },
    { osis: 'PSA', start: 1, end: 30 },
    { osis: '2SA', start: 1, end: 24 },
    { osis: '1CH', start: 1, end: 29 },
    { osis: 'PSA', start: 31, end: 89 },
    { osis: '1KI', start: 1, end: 11 },
    { osis: '2CH', start: 1, end: 9 },
    { osis: 'PRO', start: 1, end: 31 },
    { osis: 'ECC', start: 1, end: 12 },
    { osis: 'SNG', start: 1, end: 8 },
    { osis: '1KI', start: 12, end: 22 },
    { osis: '2CH', start: 10, end: 20 },
    { osis: 'OBA', start: 1, end: 1 },
    { osis: 'JOL', start: 1, end: 3 },
    { osis: '2KI', start: 1, end: 14 },
    { osis: '2CH', start: 21, end: 25 },
    { osis: 'JON', start: 1, end: 4 },
    { osis: 'AMO', start: 1, end: 9 },
    { osis: '2KI', start: 15, end: 17 },
    { osis: '2CH', start: 26, end: 28 },
    { osis: 'HOS', start: 1, end: 14 },
    { osis: 'ISA', start: 1, end: 39 },
    { osis: 'MIC', start: 1, end: 7 },
    { osis: '2KI', start: 18, end: 20 },
    { osis: '2CH', start: 29, end: 32 },
    { osis: 'ISA', start: 40, end: 66 },
    { osis: '2KI', start: 21, end: 23 },
    { osis: '2CH', start: 33, end: 35 },
    { osis: 'NAM', start: 1, end: 3 },
    { osis: 'HAB', start: 1, end: 3 },
    { osis: 'ZEP', start: 1, end: 3 },
    { osis: 'JER', start: 1, end: 52 },
    { osis: 'LAM', start: 1, end: 5 },
    { osis: '2KI', start: 24, end: 25 },
    { osis: '2CH', start: 36, end: 36 },
    { osis: 'EZK', start: 1, end: 48 },
    { osis: 'DAN', start: 1, end: 12 },
    { osis: 'PSA', start: 92, end: 150 },
    { osis: 'EZR', start: 1, end: 6 },
    { osis: 'HAG', start: 1, end: 2 },
    { osis: 'ZEC', start: 1, end: 14 },
    { osis: 'EST', start: 1, end: 10 },
    { osis: 'EZR', start: 7, end: 10 },
    { osis: 'NEH', start: 1, end: 13 },
    { osis: 'MAL', start: 1, end: 4 },
    // New Testament
    { osis: 'LUK', start: 1, end: 24 },
    { osis: 'JHN', start: 1, end: 21 },
    { osis: 'MAT', start: 1, end: 28 },
    { osis: 'MRK', start: 1, end: 16 },
    { osis: 'ACT', start: 1, end: 14 },
    { osis: 'JAS', start: 1, end: 5 },
    { osis: 'GAL', start: 1, end: 6 },
    { osis: 'ACT', start: 15, end: 18 },
    { osis: '1TH', start: 1, end: 5 },
    { osis: '2TH', start: 1, end: 3 },
    { osis: '1CO', start: 1, end: 16 },
    { osis: 'ACT', start: 19, end: 20 },
    { osis: '2CO', start: 1, end: 13 },
    { osis: 'ROM', start: 1, end: 16 },
    { osis: 'ACT', start: 21, end: 28 },
    { osis: 'COL', start: 1, end: 4 },
    { osis: 'PHM', start: 1, end: 1 },
    { osis: 'EPH', start: 1, end: 6 },
    { osis: 'PHP', start: 1, end: 4 },
    { osis: '1TI', start: 1, end: 6 },
    { osis: 'TIT', start: 1, end: 3 },
    { osis: '1PE', start: 1, end: 5 },
    { osis: '2PE', start: 1, end: 3 },
    { osis: '2TI', start: 1, end: 4 },
    { osis: 'HEB', start: 1, end: 13 },
    { osis: '1JN', start: 1, end: 5 },
    { osis: '2JN', start: 1, end: 1 },
    { osis: '3JN', start: 1, end: 1 },
    { osis: 'JUD', start: 1, end: 1 },
    { osis: 'REV', start: 1, end: 22 },
  ];

  const bookMetaMap = new Map<string, BibleBookMeta>();
  for (const b of BIBLE_BOOKS) bookMetaMap.set(b.osis, b);

  const seen = new Set<string>();
  const list: PlanReadingItem[] = [];

  for (const seg of order) {
    const meta = bookMetaMap.get(seg.osis);
    if (!meta) continue;
    for (let ch = seg.start; ch <= seg.end; ch++) {
      const osisId = `${seg.osis}.${ch}`;
      if (!seen.has(osisId)) {
        seen.add(osisId);
        list.push({
          osisId,
          bookOsis: seg.osis,
          bookName: meta.name,
          chapter: ch,
        });
      }
    }
  }

  // Safety fill any missing chapters if any were omitted
  for (const ch of ALL_CANONICAL_CHAPTERS) {
    if (!seen.has(ch.osisId)) {
      list.push(ch);
    }
  }

  return list;
})();

/**
 * Given a total list of chapters and target days, evenly partitions them into daily schedules.
 */
export function partitionChaptersIntoDays(
  chapters: PlanReadingItem[],
  days: number
): PlanDaySchedule[] {
  const result: PlanDaySchedule[] = [];
  const total = chapters.length;
  if (total === 0 || days <= 0) return result;

  const actualDays = Math.min(days, total);
  let currentIndex = 0;

  for (let day = 1; day <= actualDays; day++) {
    // Bresenham-like balanced distribution
    const nextIndex = Math.round((day * total) / actualDays);
    const dayReadings = chapters.slice(currentIndex, nextIndex);
    currentIndex = nextIndex;

    const title = summarizeDayTitle(dayReadings);
    result.push({
      dayNumber: day,
      title,
      readings: dayReadings,
    });
  }

  return result;
}

function summarizeDayTitle(readings: PlanReadingItem[]): string {
  if (readings.length === 0) return 'Rest & Reflection';
  if (readings.length === 1) {
    return `${readings[0].bookName} ${readings[0].chapter}`;
  }

  const byBook = new Map<string, number[]>();
  for (const r of readings) {
    const arr = byBook.get(r.bookName) || [];
    arr.push(r.chapter);
    byBook.set(r.bookName, arr);
  }

  const parts: string[] = [];
  byBook.forEach((chapters, bookName) => {
    if (chapters.length === 1) {
      parts.push(`${bookName} ${chapters[0]}`);
    } else {
      const min = Math.min(...chapters);
      const max = Math.max(...chapters);
      parts.push(`${bookName} ${min}–${max}`);
    }
  });

  return parts.join(', ');
}

/**
 * Returns the full schedule for a plan.
 */
export function getScheduleForPlan(
  planId: BibleReadingPlanId,
  targetDays = 365,
  scope = 'all'
): PlanDaySchedule[] {
  if (planId === 'canonical-365') {
    return partitionChaptersIntoDays(ALL_CANONICAL_CHAPTERS, 365);
  }

  if (planId === 'chronological-365') {
    return partitionChaptersIntoDays(CHRONOLOGICAL_CHAPTERS, 365);
  }

  if (planId === 'nt-psalms-90') {
    const ntChapters = ALL_CANONICAL_CHAPTERS.filter(
      (c) => BIBLE_BOOKS.find((b) => b.osis === c.bookOsis)?.testament === 'NT'
    );
    const psalmChapters = ALL_CANONICAL_CHAPTERS.filter(
      (c) => c.bookOsis === 'PSA'
    );
    // Combine NT and Psalms (total 410 chapters)
    const combined = [...ntChapters, ...psalmChapters];
    return partitionChaptersIntoDays(combined, 90);
  }

  if (planId === 'wisdom-30') {
    const psalmsAndProverbs = ALL_CANONICAL_CHAPTERS.filter(
      (c) => c.bookOsis === 'PSA' || c.bookOsis === 'PRO'
    );
    return partitionChaptersIntoDays(psalmsAndProverbs, 30);
  }

  if (planId === 'gospels-30') {
    const gospels = ALL_CANONICAL_CHAPTERS.filter((c) =>
      ['MAT', 'MRK', 'LUK', 'JHN'].includes(c.bookOsis)
    );
    return partitionChaptersIntoDays(gospels, 30);
  }

  // Custom plan handling
  let selectedChapters = ALL_CANONICAL_CHAPTERS;
  if (scope === 'ot') {
    selectedChapters = ALL_CANONICAL_CHAPTERS.filter(
      (c) => BIBLE_BOOKS.find((b) => b.osis === c.bookOsis)?.testament === 'OT'
    );
  } else if (scope === 'nt') {
    selectedChapters = ALL_CANONICAL_CHAPTERS.filter(
      (c) => BIBLE_BOOKS.find((b) => b.osis === c.bookOsis)?.testament === 'NT'
    );
  } else if (scope === 'gospels') {
    selectedChapters = ALL_CANONICAL_CHAPTERS.filter((c) =>
      ['MAT', 'MRK', 'LUK', 'JHN'].includes(c.bookOsis)
    );
  } else if (scope === 'wisdom') {
    selectedChapters = ALL_CANONICAL_CHAPTERS.filter((c) =>
      ['JOB', 'PSA', 'PRO', 'ECC', 'SNG'].includes(c.bookOsis)
    );
  } else if (scope === 'epistles') {
    selectedChapters = ALL_CANONICAL_CHAPTERS.filter((c) =>
      [
        'ROM', '1CO', '2CO', 'GAL', 'EPH', 'PHP', 'COL', '1TH', '2TH', '1TI', '2TI', 'TIT', 'PHM',
        'HEB', 'JAS', '1PE', '2PE', '1JN', '2JN', '3JN', 'JUD',
      ].includes(c.bookOsis)
    );
  }

  return partitionChaptersIntoDays(selectedChapters, Math.max(1, targetDays));
}

export interface BookMonitorStat {
  osis: string;
  name: string;
  testament: 'OT' | 'NT';
  category: string;
  totalChapters: number;
  readChapters: number[];
  isComplete: boolean;
  percent: number;
}

export interface BibleMonitorStats {
  totalRead: number;
  totalChapters: number;
  overallPercent: number;
  otRead: number;
  otTotal: number;
  otPercent: number;
  ntRead: number;
  ntTotal: number;
  ntPercent: number;
  books: BookMonitorStat[];
  activePlan: BibleReadingPlanRecord;
  activePlanSchedule: PlanDaySchedule[];
  todaySchedule: PlanDaySchedule;
  isTodayDone: boolean;
  currentStreak: number;
  longestStreak: number;
  dailyAveragePace: number;
  estimatedCompletionDate: string | null;
}

/**
 * Returns or initializes the user's active reading plan record.
 */
export async function getOrCreateActivePlan(): Promise<BibleReadingPlanRecord> {
  const existing = await db.bibleReadingPlans.get('active');
  if (existing) {
    // If the plan has a startDate, calculate today's day number
    const startMs = new Date(existing.startDate).getTime();
    const nowMs = Date.now();
    const daysSinceStart = Math.max(
      1,
      Math.floor((nowMs - startMs) / (1000 * 60 * 60 * 24)) + 1
    );
    const clampedDay = Math.min(daysSinceStart, existing.targetDays);
    if (existing.currentDay !== clampedDay) {
      existing.currentDay = clampedDay;
      await db.bibleReadingPlans.put(existing);
    }
    return existing;
  }

  const defaultRecord: BibleReadingPlanRecord = {
    id: 'active',
    planId: 'canonical-365',
    title: 'Canonical 365-Day Journey',
    startDate: new Date().toISOString().slice(0, 10),
    targetDays: 365,
    scope: 'all',
    completedDays: [],
    completedChapters: [],
    currentDay: 1,
    updatedAt: Date.now(),
    dirty: 0,
  };

  await db.bibleReadingPlans.put(defaultRecord);
  return defaultRecord;
}

/**
 * Sets a new plan or updates the active one.
 */
export async function switchActivePlan(
  planId: BibleReadingPlanId,
  targetDays?: number,
  scope = 'all'
): Promise<BibleReadingPlanRecord> {
  const preset = PLAN_PRESETS.find((p) => p.id === planId);
  const title =
    planId === 'custom'
      ? `Custom Bible Plan (${targetDays || 30} Days)`
      : preset?.title || 'Bible Reading Plan';
  const days = targetDays || preset?.targetDays || 365;

  const newPlan: BibleReadingPlanRecord = {
    id: 'active',
    planId,
    title,
    startDate: new Date().toISOString().slice(0, 10),
    targetDays: days,
    scope,
    completedDays: [],
    completedChapters: [],
    currentDay: 1,
    updatedAt: Date.now(),
    dirty: 0,
  };

  await db.bibleReadingPlans.put(newPlan);
  return newPlan;
}

/**
 * Marks a chapter as read, updates streak and active plan progress.
 */
export async function recordChapterRead(
  bookOsis: string,
  chapter: number
): Promise<{ streak: number; totalChaptersRead: number }> {
  const osisId = `${bookOsis}.${chapter}`;
  const now = Date.now();
  const todayStr = new Date().toISOString().slice(0, 10);
  const yesterdayStr = new Date(Date.now() - 86400000)
    .toISOString()
    .slice(0, 10);

  // 1. Record in bibleChaptersRead table
  const existingRead = await db.bibleChaptersRead.get(osisId);
  if (existingRead) {
    existingRead.readCount += 1;
    existingRead.lastReadAt = now;
    await db.bibleChaptersRead.put(existingRead);
  } else {
    await db.bibleChaptersRead.put({
      id: osisId,
      bookOsis,
      chapter,
      readCount: 1,
      firstReadAt: now,
      lastReadAt: now,
    });
  }

  // 2. Update active plan completed chapters and check if today's day is done
  const plan = await getOrCreateActivePlan();
  const chaptersSet = new Set(plan.completedChapters);
  chaptersSet.add(osisId);
  plan.completedChapters = Array.from(chaptersSet);
  plan.lastReadDate = todayStr;
  plan.updatedAt = now;

  // Check if today's assigned readings are all satisfied
  const schedule = getScheduleForPlan(plan.planId, plan.targetDays, plan.scope);
  const currentDaySchedule = schedule[plan.currentDay - 1];
  if (currentDaySchedule) {
    const isDayComplete = currentDaySchedule.readings.every((r) =>
      chaptersSet.has(r.osisId)
    );
    if (isDayComplete && !plan.completedDays.includes(plan.currentDay)) {
      plan.completedDays.push(plan.currentDay);
    }
  }

  await db.bibleReadingPlans.put(plan);

  // 3. Update Settings streak & habit
  const settings = await getOrCreateSettings();
  const habit: BibleHabitState = settings.bibleHabit || {
    currentStreak: 0,
    longestStreak: 0,
    completedDates: [],
    totalChaptersRead: 0,
  };

  const datesSet = new Set(habit.completedDates);
  const alreadyDoneToday = datesSet.has(todayStr);
  datesSet.add(todayStr);

  let nextStreak = habit.currentStreak;
  if (!alreadyDoneToday) {
    if (habit.lastCompletedDate === yesterdayStr) {
      nextStreak += 1;
    } else if (habit.lastCompletedDate !== todayStr) {
      nextStreak = 1;
    }
  }

  const allReadCount = await db.bibleChaptersRead.count();
  habit.currentStreak = nextStreak;
  habit.longestStreak = Math.max(habit.longestStreak, nextStreak);
  habit.completedDates = Array.from(datesSet);
  habit.totalChaptersRead = allReadCount;
  habit.lastCompletedDate = todayStr;

  settings.bibleHabit = habit;
  await db.settings.put(settings);

  return { streak: nextStreak, totalChaptersRead: allReadCount };
}

/**
 * Toggles a chapter read status (check or uncheck).
 */
export async function toggleChapterRead(
  bookOsis: string,
  chapter: number
): Promise<boolean> {
  const osisId = `${bookOsis}.${chapter}`;
  const existing = await db.bibleChaptersRead.get(osisId);

  if (existing) {
    // Unmark
    await db.bibleChaptersRead.delete(osisId);

    const plan = await getOrCreateActivePlan();
    plan.completedChapters = plan.completedChapters.filter((id) => id !== osisId);
    // Re-check day completion
    const schedule = getScheduleForPlan(plan.planId, plan.targetDays, plan.scope);
    const day = schedule[plan.currentDay - 1];
    if (day) {
      const isComplete = day.readings.every((r) =>
        plan.completedChapters.includes(r.osisId)
      );
      if (!isComplete) {
        plan.completedDays = plan.completedDays.filter((d) => d !== plan.currentDay);
      }
    }
    await db.bibleReadingPlans.put(plan);
    return false;
  } else {
    // Mark read
    await recordChapterRead(bookOsis, chapter);
    return true;
  }
}

/**
 * Marks an entire day's readings as completed.
 */
export async function markPlanDayCompleted(dayNumber: number): Promise<void> {
  const plan = await getOrCreateActivePlan();
  const schedule = getScheduleForPlan(plan.planId, plan.targetDays, plan.scope);
  const daySchedule = schedule[dayNumber - 1];
  if (!daySchedule) return;

  for (const item of daySchedule.readings) {
    await recordChapterRead(item.bookOsis, item.chapter);
  }

  const updatedPlan = await getOrCreateActivePlan();
  if (!updatedPlan.completedDays.includes(dayNumber)) {
    updatedPlan.completedDays.push(dayNumber);
    await db.bibleReadingPlans.put(updatedPlan);
  }
}

/**
 * Gathers complete monitor and progress statistics for the dashboard.
 */
export async function getBibleMonitorStats(): Promise<BibleMonitorStats> {
  const [activePlan, allReadRecords, settings] = await Promise.all([
    getOrCreateActivePlan(),
    db.bibleChaptersRead.toArray(),
    getOrCreateSettings(),
  ]);

  const readMap = new Map<string, BibleChapterReadRecord>();
  for (const r of allReadRecords) {
    readMap.set(r.id, r);
  }

  const bookStats: BookMonitorStat[] = [];
  let otRead = 0;
  let ntRead = 0;

  for (const book of BIBLE_BOOKS) {
    const readChapters: number[] = [];
    for (let c = 1; c <= book.chapters; c++) {
      if (readMap.has(`${book.osis}.${c}`)) {
        readChapters.push(c);
      }
    }

    if (book.testament === 'OT') otRead += readChapters.length;
    else ntRead += readChapters.length;

    // Find category name
    const categoryGroup = CANONICAL_GROUPS.find((g) =>
      g.bookOsisList.includes(book.osis)
    );

    bookStats.push({
      osis: book.osis,
      name: book.name,
      testament: book.testament,
      category: categoryGroup?.name || 'General',
      totalChapters: book.chapters,
      readChapters,
      isComplete: readChapters.length === book.chapters,
      percent: Math.round((readChapters.length / book.chapters) * 100),
    });
  }

  const totalRead = otRead + ntRead;
  const overallPercent = Math.round((totalRead / 1189) * 1000) / 10;
  const otPercent = Math.round((otRead / 929) * 1000) / 10;
  const ntPercent = Math.round((ntRead / 260) * 1000) / 10;

  const schedule = getScheduleForPlan(
    activePlan.planId,
    activePlan.targetDays,
    activePlan.scope
  );
  const clampedCurrentDay = Math.min(activePlan.currentDay, schedule.length || 1);
  const todaySchedule = schedule[clampedCurrentDay - 1] || {
    dayNumber: 1,
    title: 'Genesis 1–3',
    readings: [],
  };

  const isTodayDone =
    todaySchedule.readings.length > 0 &&
    todaySchedule.readings.every((r) => readMap.has(r.osisId));

  // Calculate estimated completion date based on pace
  const habit = settings.bibleHabit || {
    currentStreak: 1,
    longestStreak: 1,
    completedDates: [],
    totalChaptersRead: totalRead,
  };

  const daysActive = Math.max(1, habit.completedDates.length);
  const pace = Math.max(1, Math.round((totalRead / daysActive) * 10) / 10);
  const remainingChapters = Math.max(0, 1189 - totalRead);
  const daysLeft = Math.ceil(remainingChapters / pace);

  const estimatedDateObj = new Date(Date.now() + daysLeft * 86400000);
  const estimatedCompletionDate =
    remainingChapters === 0
      ? 'Completed!'
      : estimatedDateObj.toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });

  return {
    totalRead,
    totalChapters: 1189,
    overallPercent,
    otRead,
    otTotal: 929,
    otPercent,
    ntRead,
    ntTotal: 260,
    ntPercent,
    books: bookStats,
    activePlan,
    activePlanSchedule: schedule,
    todaySchedule,
    isTodayDone,
    currentStreak: habit.currentStreak,
    longestStreak: habit.longestStreak,
    dailyAveragePace: pace,
    estimatedCompletionDate,
  };
}
