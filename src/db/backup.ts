import {
  db,
  type Book,
  type ChapterText,
  type ScriptureCitation,
  type ReadingProgress,
  type Bookmark,
  type Highlight,
  type Note,
  type MeditationSession,
  type ReadingAlarm,
  type GrowthTrackProgress,
  type Settings,
} from './schema';

export interface SelahBackupPayload {
  version: 1;
  exportedAt: string;
  includeBooks: boolean;
  settings?: Settings;
  progress: ReadingProgress[];
  bookmarks: Bookmark[];
  highlights: Highlight[];
  notes: Note[];
  meditationSessions: MeditationSession[];
  alarms: ReadingAlarm[];
  growthTracks: GrowthTrackProgress[];
  books?: Book[];
  chapterText?: ChapterText[];
  scriptureCitations?: ScriptureCitation[];
}

export async function exportFullBackup(includeBooks = true): Promise<SelahBackupPayload> {
  const [
    settings,
    progress,
    bookmarks,
    highlights,
    notes,
    meditationSessions,
    alarms,
    growthTracks,
  ] = await Promise.all([
    db.settings.get('default'),
    db.progress.toArray(),
    db.bookmarks.toArray(),
    db.highlights.toArray(),
    db.notes.toArray(),
    db.meditationSessions.toArray(),
    db.alarms.toArray(),
    db.growthTracks.toArray(),
  ]);

  const payload: SelahBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    includeBooks,
    settings,
    progress,
    bookmarks,
    highlights,
    notes,
    meditationSessions,
    alarms,
    growthTracks,
  };

  if (includeBooks) {
    const [books, chapterText, scriptureCitations] = await Promise.all([
      db.books.toArray(),
      db.chapterText.toArray(),
      db.scriptureCitations.toArray(),
    ]);
    payload.books = books;
    payload.chapterText = chapterText;
    payload.scriptureCitations = scriptureCitations;
  }

  return payload;
}

export async function restoreFromBackup(payload: SelahBackupPayload): Promise<{
  notesRestored: number;
  booksRestored: number;
  alarmsRestored: number;
}> {
  if (!payload || payload.version !== 1) {
    throw new Error('Invalid or unsupported backup file version.');
  }

  await db.transaction(
    'rw',
    [
      db.settings,
      db.progress,
      db.bookmarks,
      db.highlights,
      db.notes,
      db.meditationSessions,
      db.alarms,
      db.growthTracks,
      db.books,
      db.chapterText,
      db.scriptureCitations,
    ],
    async () => {
      if (payload.settings) {
        await db.settings.put(payload.settings);
      }
      if (payload.progress?.length) {
        await db.progress.bulkPut(payload.progress);
      }
      if (payload.bookmarks?.length) {
        await db.bookmarks.bulkPut(payload.bookmarks);
      }
      if (payload.highlights?.length) {
        await db.highlights.bulkPut(payload.highlights);
      }
      if (payload.notes?.length) {
        await db.notes.bulkPut(payload.notes);
      }
      if (payload.meditationSessions?.length) {
        await db.meditationSessions.bulkPut(payload.meditationSessions);
      }
      if (payload.alarms?.length) {
        await db.alarms.bulkPut(payload.alarms);
      }
      if (payload.growthTracks?.length) {
        await db.growthTracks.bulkPut(payload.growthTracks);
      }
      if (payload.includeBooks && payload.books?.length) {
        await db.books.bulkPut(payload.books);
      }
      if (payload.includeBooks && payload.chapterText?.length) {
        await db.chapterText.bulkPut(payload.chapterText);
      }
      if (payload.includeBooks && payload.scriptureCitations?.length) {
        await db.scriptureCitations.bulkPut(payload.scriptureCitations);
      }
    }
  );

  return {
    notesRestored: payload.notes?.length ?? 0,
    booksRestored: payload.books?.length ?? 0,
    alarmsRestored: payload.alarms?.length ?? 0,
  };
}

export async function getStorageDiagnostics(): Promise<{
  usageBytes: number;
  quotaBytes: number;
  persisted: boolean;
}> {
  let usageBytes = 0;
  let quotaBytes = 0;
  let persisted = false;

  if (typeof navigator !== 'undefined' && navigator.storage) {
    try {
      if (typeof navigator.storage.estimate === 'function') {
        const est = await navigator.storage.estimate();
        usageBytes = est.usage ?? 0;
        quotaBytes = est.quota ?? 0;
      }
      if (typeof navigator.storage.persisted === 'function') {
        persisted = await navigator.storage.persisted();
      }
    } catch {
      // Ignore estimation errors on restricted browsers
    }
  }

  return { usageBytes, quotaBytes, persisted };
}
