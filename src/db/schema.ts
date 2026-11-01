import Dexie, { type Table } from 'dexie';

export type ID = string; // UUID v4 generated on client

export type TranslationCode =
  | 'KJV'
  | 'NIV'
  | 'NIRV'
  | 'WEB'
  | 'ASV'
  | 'BSB'
  | 'YLT'
  | 'NLT'
  | 'TPT'
  | 'MSG'
  | 'AMP'
  | 'TLB'
  | 'VOICE';

export type BookCategory =
  | 'holy-spirit'
  | 'faith'
  | 'bible-commentary'
  | 'healing'
  | 'gods-generals'
  | 'evangelism'
  | 'hearing-from-god'
  | 'addiction'
  | 'character-emotions'
  | 'discipleship'
  | 'other';

export const CATEGORY_LABELS: Record<BookCategory, string> = {
  'holy-spirit': 'The Holy Spirit',
  faith: 'Faith & Power',
  'bible-commentary': 'Bible Characters & Commentary',
  healing: 'Divine Healing',
  'gods-generals': "God's Generals & Revival",
  evangelism: 'Evangelism & Soul Winning',
  'hearing-from-god': "Hearing from God & God's Will",
  addiction: 'Freedom & Overcoming Addiction',
  'character-emotions': 'Character, Temperament & Emotions',
  discipleship: 'Discipleship & Growth',
  other: 'General Ministry',
};

export interface Book {
  id: ID;
  title: string;
  author?: string;
  category: BookCategory;
  language: string;
  pageCount: number;
  chapterCount: number;
  ocr: boolean;
  hasOriginalPdf: boolean;
  contentHash: string; // SHA-256 hash used to deduplicate and re-attach notes across devices
  storageBytes: number;
  pdfUrl?: string;
  inShelf?: boolean;
  downloadedAt?: number;
  offlineSizeBytes?: number;
  createdAt: number;
  updatedAt: number;
}

export interface ChapterText {
  id: string; // `${bookId}:${index}`
  bookId: ID;
  index: number;
  title: string;
  paragraphs: string[];
}

export interface BookFileBlob {
  bookId: ID;
  pdfBuffer: ArrayBuffer;
  sizeBytes: number;
  createdAt: number;
}

export interface ScriptureCitation {
  id: string; // `${osisId}:${bookId}:${chapterIndex}:${paragraphIndex}`
  osisId: string; // e.g., 'JHN.3.16', 'GAL.5.16', 'ROM.8.2'
  bookId: ID;
  bookTitle: string;
  author?: string;
  category: BookCategory;
  chapterIndex: number;
  chapterTitle: string;
  paragraphIndex: number;
  snippet: string;
}

export interface ReadingProgress {
  key: string; // `book:${bookId}` or `bible:${translation}`
  kind: 'book' | 'bible';
  title?: string;
  subtitle?: string;
  position: {
    bookOsis?: string;
    chapterIndex: number;
    paragraphIndex: number;
    chunkIndex: number;
  };
  percentComplete?: number;
  updatedAt: number;
  deletedAt?: number;
  dirty: 0 | 1;
}

export interface Bookmark {
  id: ID;
  targetKind: 'book' | 'bible';
  bookId?: ID;
  osisId?: string;
  chapterIndex: number;
  paragraphIndex: number;
  label: string;
  snippet: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
  dirty: 0 | 1;
}

export type Anchor =
  | { type: 'bible'; start: string; end?: string } // OSIS IDs like 'JHN.3.16'
  | {
      type: 'book';
      bookId: ID;
      bookTitle?: string;
      bookHash: string;
      chapterIndex: number;
      paragraphIndex: number;
      quote: string;
    }
  | {
      type: 'pdf';
      bookId: ID;
      bookTitle?: string;
      pageNumber: number;
      quote: string;
      rects?: Array<{ x: number; y: number; width: number; height: number }>;
    };

export interface Note {
  id: ID;
  title?: string;
  body: string;
  anchors: Anchor[];
  tags: string[];
  audioDataUrl?: string; // base64 data URL of recorded voice note
  audioDurationSeconds?: number;
  isVoiceNote?: boolean;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
  dirty: 0 | 1;
}

export type HighlightColor = 'gold' | 'green' | 'blue' | 'rose' | 'purple';

export interface Highlight {
  id: ID;
  anchor: Anchor;
  color: HighlightColor;
  verseRef?: string;
  verseText?: string;
  translation?: TranslationCode;
  bookId?: ID;
  pageNumber?: number;
  selectedText?: string;
  rects?: Array<{ x: number; y: number; width: number; height: number }>;
  updatedAt: number;
  deletedAt?: number;
  dirty: 0 | 1;
}

export interface MeditationSession {
  id: ID;
  startedAt: number;
  plannedSeconds: number;
  actualSeconds: number;
  soundscapeId: string;
  withReading: boolean;
  readingLabel?: string;
  updatedAt: number;
  deletedAt?: number;
  dirty: 0 | 1;
}

export interface ReadingAlarm {
  id: ID;
  label: string; // e.g., "Morning Bible & Confession", "Night Audiobook Study"
  timeOfDay: string; // "06:30" (24h HH:mm)
  daysOfWeek: number[]; // [0..6] Sun-Sat
  enabled: boolean;
  actionType: 'read-bible' | 'listen-book' | 'growth-track' | 'meditate';
  targetRef?: string; // e.g. 'JHN.1', bookId, or trackId
  soundId: 'gentle-bell' | 'singing-bowl' | 'morning-chime' | 'harp-arpeggio';
  lastTriggeredDate?: string; // YYYY-MM-DD to prevent duplicate triggers in the same minute
  updatedAt: number;
  deletedAt?: number;
  dirty: 0 | 1;
}

export interface GrowthTrackProgress {
  trackId: string;
  currentDay: number;
  completedDays: number[];
  startedAt: number;
  updatedAt: number;
  dirty: 0 | 1;
}

export interface CustomBibleBookRecord {
  id: string; // `${translation}:${bookOsis}`
  translation: TranslationCode;
  bookOsis: string;
  bookName: string;
  chapters: Array<{
    chapter: number;
    verses: Array<{
      verse: number;
      osisId: string;
      text: string;
    }>;
  }>;
  updatedAt: number;
}

export type AgeGradeCode =
  | 'youth-13-19'
  | 'young-adult-20-29'
  | 'adult-30-49'
  | 'seasoned-50-plus'
  | 'young-adult'
  | 'mid-adult'
  | 'senior'
  | 'youth';

export type AiInteractionStyle =
  | 'warm-friend'
  | 'practical-coach'
  | 'word-teacher'
  | 'prayer-partner'
  | 'warm-pastoral'
  | 'theological'
  | 'bold-faith'
  | 'practical-daily';

export interface UserOnboardingProfile {
  ageGrade: AgeGradeCode;
  ageGradeLabel: string;
  spiritualPurposes?: BookCategory[];
  spiritualDemandsText?: string;
  aiInteractionStyle?: AiInteractionStyle;
  dailyHabitGoalMinutes?: number;
  dailyGoalMinutes?: number;
  preferredReminderTime?: string;
  preferredTranslation?: TranslationCode;
  mentoringStyle?: string;
  spiritualFocus?: string[];
  purpose?: string;
  purposeLabel?: string;
  completedAt?: number;
  // Deep Spiritual AI Calibration & Training Fields
  preferredName?: string;
  spiritualSeason?: string;
  spiritualSeasonLabel?: string;
  lifeBurdens?: string[];
  companionDemeanor?: 'loving-confidant' | 'discipleship-mentor' | 'deep-teacher';
  followUpEnabled?: boolean;
  locked?: boolean;
}

export interface BibleHabitState {
  currentStreak: number;
  longestStreak: number;
  completedDates: string[]; // YYYY-MM-DD
  totalChaptersRead: number;
  lastCompletedDate?: string;
}

export type BibleReadingPlanId =
  | 'canonical-365'
  | 'chronological-365'
  | 'nt-psalms-90'
  | 'wisdom-30'
  | 'gospels-30'
  | 'custom';

export interface BibleReadingPlanRecord {
  id: string; // 'active' or planId
  planId: BibleReadingPlanId;
  title: string;
  startDate: string; // YYYY-MM-DD
  targetDays: number;
  scope?: string;
  completedDays: number[]; // e.g. [1, 2, 3]
  completedChapters: string[]; // e.g. ['GEN.1', 'GEN.2']
  currentDay: number;
  lastReadDate?: string; // YYYY-MM-DD
  updatedAt: number;
  dirty: 0 | 1;
}

export interface BibleChapterReadRecord {
  id: string; // `${bookOsis}.${chapter}` e.g. 'GEN.1'
  bookOsis: string;
  chapter: number;
  readCount: number;
  firstReadAt: number;
  lastReadAt: number;
}

export interface GoogleUserProfile {
  id: string;
  name: string;
  email: string;
  picture?: string;
  authProvider?: 'email' | 'google';
  onboarding?: UserOnboardingProfile;
  signedInAt: number;
}

export interface UserAccount {
  id: ID;
  name: string;
  email: string;
  passwordHash: string;
  authProvider: 'email' | 'google';
  picture?: string;
  onboarding?: UserOnboardingProfile;
  createdAt: number;
  lastLoginAt: number;
}

export interface MeditationTrack {
  id: ID;
  title: string;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  audioData?: ArrayBuffer;
  audioUrl?: string;
  sourceType?: 'local' | 'youtube' | 'preset';
  youtubeId?: string;
  channelTitle?: string;
  durationText?: string;
  thumbnailUrl?: string;
  sortOrder?: number;
  createdAt: number;
}

export type VoiceGenderPreference = 'male' | 'female' | 'system';

export interface Settings {
  id: 'default';
  theme: 'light' | 'dark' | 'sepia' | 'system';
  fontScale: number; // 0.85 to 1.6
  fontFamily: 'serif' | 'sans';
  lineHeight: number; // 1.4 to 2.0
  voiceURI?: string;
  voiceGender?: VoiceGenderPreference;
  rate: number; // 0.5 to 2.0
  pitch: number; // 0.5 to 1.5
  defaultTranslation: TranslationCode;
  parallelTranslation?: TranslationCode | 'NONE';
  keepOriginalPdf: boolean;
  hasSeenTtsNotice: boolean;
  hasCompletedOnboarding: boolean;
  onboardingProfile?: UserOnboardingProfile | null;
  bibleHabit?: BibleHabitState;
  googleUser?: GoogleUserProfile | null;
  updatedAt: number;
  dirty: 0 | 1;
}

export const DEFAULT_SETTINGS: Settings = {
  id: 'default',
  theme: 'dark',
  fontScale: 1.05,
  fontFamily: 'serif',
  lineHeight: 1.75,
  voiceURI: 'preset:caleb-pastor',
  voiceGender: 'male',
  rate: 0.93,
  pitch: 1.0,
  defaultTranslation: 'KJV',
  parallelTranslation: 'NONE',
  keepOriginalPdf: false,
  hasSeenTtsNotice: false,
  hasCompletedOnboarding: false,
  onboardingProfile: null,
  bibleHabit: {
    currentStreak: 0,
    longestStreak: 0,
    completedDates: [],
    totalChaptersRead: 0,
  },
  googleUser: null,
  updatedAt: Date.now(),
  dirty: 0,
};

export interface ChatMessage {
  id: ID;
  role: 'user' | 'assistant';
  content: string;
  readingContextLabel?: string;
  citedBooks?: Array<{
    bookId: string;
    bookTitle: string;
    author: string;
    chapterIndex: number;
    chapterTitle: string;
    snippet: string;
  }>;
  citedScriptures?: Array<{
    osisId: string;
    reference: string;
    text: string;
    translation?: TranslationCode;
    alternativeTranslations?: Array<{
      translation: TranslationCode;
      text: string;
    }>;
  }>;
  theologicalPillars?: Array<{
    author: string;
    coreInsight: string;
    classicTitle?: string;
  }>;
  dailyApplications?: string[];
  prayerConfession?: string;
  createdAt: number;
}

export interface EmailLogRecord {
  id: ID;
  recipientEmail: string;
  recipientName?: string;
  subject: string;
  category: 'daily-bread' | 'prayer-affirmation' | 'reading-summary' | 'system' | 'welcome';
  bodyText: string;
  bodyHtml?: string;
  status: 'sent' | 'simulated' | 'queued' | 'failed';
  provider: 'resend' | 'sendgrid' | 'smtp' | 'client-dispatch' | 'in-app-relay';
  sentAt: number;
  metadata?: Record<string, unknown>;
}

export class SelahDatabase extends Dexie {
  books!: Table<Book, ID>;
  chapterText!: Table<ChapterText, string>;
  bookFiles!: Table<BookFileBlob, ID>;
  scriptureCitations!: Table<ScriptureCitation, string>;
  progress!: Table<ReadingProgress, string>;
  bookmarks!: Table<Bookmark, ID>;
  highlights!: Table<Highlight, ID>;
  notes!: Table<Note, ID>;
  meditationSessions!: Table<MeditationSession, ID>;
  meditationTracks!: Table<MeditationTrack, ID>;
  alarms!: Table<ReadingAlarm, ID>;
  growthTracks!: Table<GrowthTrackProgress, string>;
  customBibleBooks!: Table<CustomBibleBookRecord, string>;
  chatMessages!: Table<ChatMessage, ID>;
  users!: Table<UserAccount, ID>;
  settings!: Table<Settings, string>;
  bibleReadingPlans!: Table<BibleReadingPlanRecord, string>;
  bibleChaptersRead!: Table<BibleChapterReadRecord, string>;
  emailLogs!: Table<EmailLogRecord, ID>;

  constructor() {
    super('SelahDB');

    this.version(2).stores({
      books: 'id, title, author, category, contentHash, updatedAt',
      chapterText: 'id, bookId, index',
      bookFiles: 'bookId',
      scriptureCitations: 'id, osisId, bookId, category',
      progress: 'key, kind, updatedAt, dirty',
      bookmarks: 'id, targetKind, bookId, osisId, updatedAt, dirty',
      highlights: 'id, updatedAt, dirty',
      notes: 'id, *tags, updatedAt, dirty',
      meditationSessions: 'id, startedAt, updatedAt, dirty',
      alarms: 'id, enabled, timeOfDay, updatedAt, dirty',
      growthTracks: 'trackId, updatedAt, dirty',
      customBibleBooks: 'id, translation, bookOsis',
      chatMessages: 'id, role, createdAt',
      settings: 'id',
    });

    this.version(3).stores({
      books: 'id, title, author, category, contentHash, updatedAt',
      chapterText: 'id, bookId, index',
      bookFiles: 'bookId',
      scriptureCitations: 'id, osisId, bookId, category',
      progress: 'key, kind, updatedAt, dirty',
      bookmarks: 'id, targetKind, bookId, osisId, updatedAt, dirty',
      highlights: 'id, updatedAt, dirty',
      notes: 'id, *tags, updatedAt, dirty',
      meditationSessions: 'id, startedAt, updatedAt, dirty',
      meditationTracks: 'id, title, createdAt',
      alarms: 'id, enabled, timeOfDay, updatedAt, dirty',
      growthTracks: 'trackId, updatedAt, dirty',
      customBibleBooks: 'id, translation, bookOsis',
      chatMessages: 'id, role, createdAt',
      settings: 'id',
    });

    this.version(4).stores({
      books: 'id, title, author, category, contentHash, updatedAt',
      chapterText: 'id, bookId, index',
      bookFiles: 'bookId',
      scriptureCitations: 'id, osisId, bookId, category',
      progress: 'key, kind, updatedAt, dirty',
      bookmarks: 'id, targetKind, bookId, osisId, updatedAt, dirty',
      highlights: 'id, updatedAt, dirty',
      notes: 'id, *tags, updatedAt, dirty',
      meditationSessions: 'id, startedAt, updatedAt, dirty',
      meditationTracks: 'id, title, createdAt',
      alarms: 'id, enabled, timeOfDay, updatedAt, dirty',
      growthTracks: 'trackId, updatedAt, dirty',
      customBibleBooks: 'id, translation, bookOsis',
      chatMessages: 'id, role, createdAt',
      users: 'id, &email, createdAt',
      settings: 'id',
    });

    this.version(5).stores({
      books: 'id, title, author, category, contentHash, updatedAt',
      chapterText: 'id, bookId, index',
      bookFiles: 'bookId',
      scriptureCitations: 'id, osisId, bookId, category',
      progress: 'key, kind, updatedAt, dirty',
      bookmarks: 'id, targetKind, bookId, osisId, updatedAt, dirty',
      highlights: 'id, updatedAt, dirty',
      notes: 'id, *tags, updatedAt, dirty',
      meditationSessions: 'id, startedAt, updatedAt, dirty',
      meditationTracks: 'id, title, createdAt',
      alarms: 'id, enabled, timeOfDay, updatedAt, dirty',
      growthTracks: 'trackId, updatedAt, dirty',
      customBibleBooks: 'id, translation, bookOsis',
      chatMessages: 'id, role, createdAt',
      users: 'id, &email, createdAt',
      settings: 'id',
      bibleReadingPlans: 'id, planId, updatedAt, dirty',
      bibleChaptersRead: 'id, bookOsis, chapter, lastReadAt',
    });

    this.version(6).stores({
      books: 'id, title, author, category, contentHash, updatedAt',
      chapterText: 'id, bookId, index',
      bookFiles: 'bookId',
      scriptureCitations: 'id, osisId, bookId, category',
      progress: 'key, kind, updatedAt, dirty',
      bookmarks: 'id, targetKind, bookId, osisId, updatedAt, dirty',
      highlights: 'id, updatedAt, dirty',
      notes: 'id, *tags, updatedAt, dirty',
      meditationSessions: 'id, startedAt, updatedAt, dirty',
      meditationTracks: 'id, title, createdAt',
      alarms: 'id, enabled, timeOfDay, updatedAt, dirty',
      growthTracks: 'trackId, updatedAt, dirty',
      customBibleBooks: 'id, translation, bookOsis',
      chatMessages: 'id, role, createdAt',
      users: 'id, &email, createdAt',
      settings: 'id',
      bibleReadingPlans: 'id, planId, updatedAt, dirty',
      bibleChaptersRead: 'id, bookOsis, chapter, lastReadAt',
      emailLogs: 'id, recipientEmail, category, status, sentAt',
    });
  }
}

export const db = new SelahDatabase();

/**
 * Request persistent storage after first meaningful user action so iOS/Android
 * browsers are less likely to evict IndexedDB data.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.storage &&
    typeof navigator.storage.persist === 'function'
  ) {
    try {
      const alreadyPersisted = await navigator.storage.persisted();
      if (alreadyPersisted) return true;
      return await navigator.storage.persist();
    } catch {
      return false;
    }
  }
  return false;
}

export async function getOrCreateSettings(): Promise<Settings> {
  const existing = await db.settings.get('default');
  if (existing) return existing;
  await db.settings.put(DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}
