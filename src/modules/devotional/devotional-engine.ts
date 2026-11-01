export interface DevotionalReading {
  reference: string;
  verse: string;
  text: string;
  prayerBurdens: string[];
  readingLengthMinutes: number;
}

export interface DailyDevotionalEntry {
  id: string; // "MM-DD" e.g. "01-01"
  month: number;
  day: number;
  monthName: string;
  dateString: string;
  morning: DevotionalReading;
  evening: DevotionalReading;
}

let cachedDevotionals: DailyDevotionalEntry[] | null = null;
let devMap: Map<string, DailyDevotionalEntry> | null = null;

/**
 * Loads all 365/366 daily morning and evening devotionals from the public static bundle.
 * Caches in memory for instant subsequent lookups.
 */
export async function loadAllDevotionals(): Promise<DailyDevotionalEntry[]> {
  if (cachedDevotionals && cachedDevotionals.length > 0) {
    return cachedDevotionals;
  }

  try {
    const res = await fetch('/devotionals/morning-and-evening.json', {
      cache: 'force-cache',
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch devotionals: HTTP ${res.status}`);
    }
    const data: DailyDevotionalEntry[] = await res.json();
    cachedDevotionals = data;
    devMap = new Map(data.map((d) => [d.id, d]));
    return data;
  } catch (err) {
    console.error('Error loading devotionals:', err);
    return [];
  }
}

/**
 * Formats a Date object into MM-DD key (e.g. 01-01, 10-16)
 */
export function getDateKey(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${m}-${d}`;
}

/**
 * Returns 'morning' if before 12:00 PM, otherwise 'evening'
 */
export function getRecommendedPeriod(date: Date = new Date()): 'morning' | 'evening' {
  return date.getHours() < 12 ? 'morning' : 'evening';
}

/**
 * Retrieves the devotional for a given Date.
 */
export async function getDevotionalForDate(
  date: Date
): Promise<DailyDevotionalEntry | null> {
  const key = getDateKey(date);
  if (devMap && devMap.has(key)) {
    return devMap.get(key) ?? null;
  }
  const all = await loadAllDevotionals();
  return all.find((d) => d.id === key) ?? all[0] ?? null;
}

/**
 * Synchronous lookup if devotionals have already been loaded
 */
export function getDevotionalSync(date: Date): DailyDevotionalEntry | null {
  const key = getDateKey(date);
  if (devMap && devMap.has(key)) {
    return devMap.get(key) ?? null;
  }
  return null;
}

/**
 * Formats display date (e.g. "Thursday, October 16")
 */
export function formatFullDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Parses scripture reference into book, chapter, verse for linking to Bible reader
 */
export function parseScriptureReference(ref: string): {
  book: string;
  chapter: number;
  verse: number;
} {
  const cleaned = ref.replace(/^[-–—\s]+|[-–—\s]+$/g, '').trim();
  // Regex to match e.g. "1 Corinthians 15:20" or "Joshua 5:12" or "Song of Solomon 1:4"
  const match = cleaned.match(/^((?:\d\s+)?[A-Za-z\s]+?)\s+(\d+)(?::(\d+))?/);
  if (!match) {
    return { book: 'John', chapter: 1, verse: 1 };
  }

  const book = match[1].trim();
  const chapter = parseInt(match[2], 10) || 1;
  const verse = match[3] ? parseInt(match[3], 10) : 1;

  return { book, chapter, verse };
}

const DEVOTIONAL_COMPLETED_KEY = 'selah_devotional_completed_v1';

/**
 * Checks if a devotional has been marked as read today
 */
export function isDevotionalCompleted(dateId: string, period: 'morning' | 'evening'): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = localStorage.getItem(DEVOTIONAL_COMPLETED_KEY);
    if (!raw) return false;
    const completedList: string[] = JSON.parse(raw);
    return completedList.includes(`${dateId}_${period}`);
  } catch {
    return false;
  }
}

/**
 * Toggles completion status for a devotional
 */
export function toggleDevotionalCompleted(
  dateId: string,
  period: 'morning' | 'evening'
): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = localStorage.getItem(DEVOTIONAL_COMPLETED_KEY);
    let list: string[] = raw ? JSON.parse(raw) : [];
    const itemKey = `${dateId}_${period}`;
    const exists = list.includes(itemKey);

    if (exists) {
      list = list.filter((k) => k !== itemKey);
    } else {
      list.push(itemKey);
    }

    localStorage.setItem(DEVOTIONAL_COMPLETED_KEY, JSON.stringify(list));
    return !exists;
  } catch {
    return false;
  }
}
