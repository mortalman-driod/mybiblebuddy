'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Columns,
  Volume2,
  Search,
  Bookmark,
  MessageSquarePlus,
  ChevronLeft,
  ChevronRight,
  Upload,
  Mic,
  Trash2,
  CalendarCheck,
  Check,
  Share2,
  Palette,
  Sun,
  Library,
  X,
  Copy,
  ChevronDown,
  Pause,
  Play,
  VolumeX,
  ExternalLink,
} from 'lucide-react';
import {
  BIBLE_BOOKS,
  parseBibleReference,
  formatOsisReference,
} from '@/modules/bible/osis';
import {
  BIBLE_TRANSLATIONS,
  loadBibleChapter,
  type BibleChapterData,
} from '@/modules/bible/bible-data';
import {
  toggleChapterRead,
  recordChapterRead,
  getOrCreateActivePlan,
} from '@/modules/bible/reading-plans';
import {
  db,
  type Highlight,
  type HighlightColor,
  type Note,
  type ScriptureCitation,
  type TranslationCode,
} from '@/db/schema';
import { useTts } from '@/lib/use-tts';
import { VoiceNoteRecorderModal } from '@/components/voice-note-recorder-modal';
import { VoiceNotePlayer } from '@/components/voice-note-player';
import { VerseComparisonModal } from '@/components/verse-comparison-modal';
import { ScriptureCardModal } from '@/components/scripture-card-modal';
import { HighlightsDrawer } from '@/components/highlights-drawer';
import { YouVersionBookPicker } from '@/components/youversion-book-picker';
import { YouVersionTranslationPicker } from '@/components/youversion-translation-picker';
import { YouVersionDisplaySettings } from '@/components/youversion-display-settings';
import { primeSpeechAndAudio, playChime } from '@/lib/sound-feedback';

export default function BiblePage() {
  const tts = useTts();

  // Navigation & Passage State with Last Read Persistence
  const [bookOsis, setBookOsis] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      try {
        const params = new URLSearchParams(window.location.search);
        const b = params.get('book');
        if (b && BIBLE_BOOKS.some((x) => x.osis === b.toUpperCase())) {
          return b.toUpperCase();
        }
        const saved = localStorage.getItem('selah_last_bible_ref');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.bookOsis && BIBLE_BOOKS.some((x) => x.osis === parsed.bookOsis)) {
            return parsed.bookOsis;
          }
        }
      } catch {}
    }
    return 'GAL';
  });

  const [chapter, setChapter] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      try {
        const params = new URLSearchParams(window.location.search);
        const c = params.get('chapter');
        if (c && !isNaN(Number(c)) && Number(c) > 0) {
          return Number(c);
        }
        const saved = localStorage.getItem('selah_last_bible_ref');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (typeof parsed.chapter === 'number' && parsed.chapter > 0) {
            return parsed.chapter;
          }
        }
      } catch {}
    }
    return 5;
  });
  const [primaryTrans, setPrimaryTrans] = useState<TranslationCode>('KJV');
  const [parallelTrans, setParallelTrans] = useState<TranslationCode | 'NONE'>('NONE');
  const [hasRestoredLastRef, setHasRestoredLastRef] = useState(false);

  // YouVersion UI Sheets State
  const [isBookPickerOpen, setIsBookPickerOpen] = useState(false);
  const [isTransPickerOpen, setIsTransPickerOpen] = useState(false);
  const [isDisplaySettingsOpen, setIsDisplaySettingsOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isCommentaryDrawerOpen, setIsCommentaryDrawerOpen] = useState(false);
  const [isHighlightsDrawerOpen, setIsHighlightsDrawerOpen] = useState(false);

  // Typography & Reading Preferences (YouVersion Style)
  const [fontSize, setFontSize] = useState<number>(18);
  const [fontType, setFontType] = useState<'serif' | 'sans'>('serif');
  const [showRedLetters, setShowRedLetters] = useState<boolean>(true);
  const [theme, setTheme] = useState<'light' | 'dark' | 'sepia'>('dark');

  // Search Query
  const [refQuery, setRefQuery] = useState('');
  const [refFeedback, setRefFeedback] = useState<string | null>(null);

  // Data & Annotations State
  const [primaryData, setPrimaryData] = useState<BibleChapterData | null>(null);
  const [parallelData, setParallelData] = useState<BibleChapterData | null>(null);
  const [citations, setCitations] = useState<ScriptureCitation[]>([]);
  const [highlights, setHighlights] = useState<Record<string, HighlightColor>>({});
  const [highlightCount, setHighlightCount] = useState<number>(0);
  const [notes, setNotes] = useState<Note[]>([]);

  // Selection & Action Dock State
  const [selectedVerseOsis, setSelectedVerseOsis] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [showNoteComposer, setShowNoteComposer] = useState(false);
  const [copiedNotification, setCopiedNotification] = useState<string | null>(null);

  // Modals state
  const [isVoiceNoteOpen, setIsVoiceNoteOpen] = useState(false);
  const [voiceNoteTargetVerse, setVoiceNoteTargetVerse] = useState<string | null>(null);
  const [voiceNoteTargetLabel, setVoiceNoteTargetLabel] = useState<string | null>(null);

  const [isComparisonOpen, setIsComparisonOpen] = useState(false);
  const [comparisonVerse, setComparisonVerse] = useState<{
    verseNum: number;
    verseText: string;
  } | null>(null);

  const [isCardOpen, setIsCardOpen] = useState(false);
  const [cardVerse, setCardVerse] = useState<{
    text: string;
    reference: string;
    translation?: string;
  } | null>(null);

  // Habits & Plans State
  const [isChapterRead, setIsChapterRead] = useState(false);
  const [planSummary, setPlanSummary] = useState<{
    title: string;
    day: number;
    targetDays: number;
  } | null>(null);

  const currentBookMeta =
    BIBLE_BOOKS.find((b) => b.osis === bookOsis) ?? BIBLE_BOOKS[0];

  // Load reading plan and chapter read status
  useEffect(() => {
    void (async () => {
      const osisId = `${bookOsis}.${chapter}`;
      const rec = await db.bibleChaptersRead.get(osisId);
      setIsChapterRead(!!rec);

      const plan = await getOrCreateActivePlan();
      setPlanSummary({
        title: plan.title,
        day: plan.currentDay,
        targetDays: plan.targetDays,
      });

      // Load theme preference
      if (typeof document !== 'undefined') {
        const curTheme = document.documentElement.getAttribute('data-theme') as 'light' | 'dark' | 'sepia' | null;
        if (curTheme) setTheme(curTheme);
      }
    })();
  }, [bookOsis, chapter]);

  // Handle initial restore from saved storage or URL parameters for direct deep-linking
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search);
      const b = params.get('book');
      const c = params.get('chapter');
      if (b && BIBLE_BOOKS.some((x) => x.osis === b.toUpperCase())) {
        setBookOsis(b.toUpperCase());
        if (c && !isNaN(Number(c)) && Number(c) > 0) {
          setChapter(Number(c));
        }
        setHasRestoredLastRef(true);
        return;
      }

      const saved = localStorage.getItem('selah_last_bible_ref');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.bookOsis && BIBLE_BOOKS.some((x) => x.osis === parsed.bookOsis)) {
          setBookOsis(parsed.bookOsis);
          if (typeof parsed.chapter === 'number' && parsed.chapter > 0) {
            setChapter(parsed.chapter);
          }
        }
      }
    } catch {} finally {
      setHasRestoredLastRef(true);
    }
  }, []);

  // Persist last opened scripture text across app sessions (only after verified client restore)
  useEffect(() => {
    if (!hasRestoredLastRef) return;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(
          'selah_last_bible_ref',
          JSON.stringify({ bookOsis, chapter })
        );
        void db.progress.put({
          key: `bible:${bookOsis}.${chapter}`,
          kind: 'bible',
          title: `${currentBookMeta.name} ${chapter}`,
          subtitle: primaryTrans,
          position: {
            chapterIndex: chapter,
            paragraphIndex: 0,
            chunkIndex: chapter,
          },
          percentComplete: 0,
          updatedAt: Date.now(),
          dirty: 1,
        });
      } catch {}
    }
  }, [bookOsis, chapter, hasRestoredLastRef, currentBookMeta.name, primaryTrans]);

  // Fetch chapter text and annotations
  useEffect(() => {
    const fetchChapterAndAnnotations = async () => {
      const p1 = await loadBibleChapter(primaryTrans, bookOsis, chapter);
      setPrimaryData(p1);

      if (parallelTrans !== 'NONE') {
        const p2 = await loadBibleChapter(parallelTrans, bookOsis, chapter);
        setParallelData(p2);
      } else {
        setParallelData(null);
      }

      const prefix = `${bookOsis}.${chapter}.`;
      let allCites: ScriptureCitation[] = [];
      try {
        const res = await fetch('/books-data/concordance.json');
        if (res.ok) {
          const concJson = (await res.json()) as ScriptureCitation[];
          allCites = concJson.filter((c) => c.osisId.startsWith(prefix));
        }
      } catch {
        allCites = await db.scriptureCitations
          .filter((c) => c.osisId.startsWith(prefix))
          .toArray();
      }

      const [allHighlights, allNotes] = await Promise.all([
        db.highlights
          .filter(
            (h) =>
              !h.deletedAt &&
              h.anchor.type === 'bible' &&
              h.anchor.start.startsWith(prefix)
          )
          .toArray(),
        db.notes
          .filter(
            (n) =>
              !n.deletedAt &&
              n.anchors.some(
                (a) => a.type === 'bible' && a.start.startsWith(prefix)
              )
          )
          .toArray(),
      ]);

      setCitations(allCites);
      const hlMap: Record<string, HighlightColor> = {};
      for (const h of allHighlights) {
        if (h.anchor.type === 'bible') {
          hlMap[h.anchor.start] = h.color;
        }
      }
      setHighlights(hlMap);
      setNotes(allNotes);

      try {
        const totalCount = await db.highlights
          .filter((h) => !h.deletedAt && h.anchor.type === 'bible')
          .count();
        setHighlightCount(totalCount);
      } catch {
        // fallback
      }
    };

    void fetchChapterAndAnnotations();
  }, [bookOsis, chapter, primaryTrans, parallelTrans]);

  // Handle Search Submission
  const handleReferenceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseBibleReference(refQuery);
    if (!parsed) {
      setRefFeedback(
        'Try references like "John 3:16", "Gal 5:1", "Romans 8:28", or "Heb 11:1"'
      );
      return;
    }
    setRefFeedback(null);
    setBookOsis(parsed.bookOsis);
    setChapter(parsed.chapter);
    if (parsed.verseStart) {
      setSelectedVerseOsis(
        `${parsed.bookOsis}.${parsed.chapter}.${parsed.verseStart}`
      );
    }
    setIsSearchOpen(false);
    setRefQuery('');
  };

  // Read Chapter Aloud (YouVersion Audio Bar)
  const handleReadChapterAloud = () => {
    if (!primaryData) return;
    if (tts.state === 'speaking' && tts.sourceId === `${bookOsis}.${chapter}`) {
      tts.pause();
      return;
    }
    if (tts.state === 'paused' && tts.sourceId === `${bookOsis}.${chapter}`) {
      tts.resume();
      return;
    }

    primeSpeechAndAudio();
    const paragraphs = primaryData.verses.map(
      (v) => `Verse ${v.verse}. ${v.text}`
    );
    void tts.speakParagraphs({
      title: `${primaryData.bookName} ${primaryData.chapter} (${primaryTrans})`,
      subtitle: `${primaryData.verses.length} verses`,
      sourceKind: 'bible',
      sourceId: `${bookOsis}.${chapter}`,
      chapterIndex: chapter,
      paragraphs,
    });
  };

  // Read Aloud starting from a specific selected verse
  const handleReadFromVerse = (verseNum: number) => {
    if (!primaryData) return;
    primeSpeechAndAudio();
    const startIndex = Math.max(0, verseNum - 1);
    const paragraphs = primaryData.verses
      .slice(startIndex)
      .map((v) => `Verse ${v.verse}. ${v.text}`);

    void tts.speakParagraphs({
      title: `${primaryData.bookName} ${primaryData.chapter}:${verseNum} (${primaryTrans})`,
      subtitle: `Reading to end of chapter`,
      sourceKind: 'bible',
      sourceId: `${bookOsis}.${chapter}`,
      chapterIndex: chapter,
      paragraphs,
    });
  };

  // Toggle Highlight Color
  const handleToggleHighlight = async (
    osisId: string,
    color: HighlightColor
  ) => {
    playChime('tap');
    const id = `hl-${osisId}`;
    if (highlights[osisId] === color) {
      await db.highlights.delete(id);
      setHighlights((prev) => {
        const copy = { ...prev };
        delete copy[osisId];
        return copy;
      });
      setHighlightCount((c) => Math.max(0, c - 1));
    } else {
      const isNew = !highlights[osisId];
      const verseObj = primaryData?.verses.find((v) => v.osisId === osisId);
      const record: Highlight = {
        id,
        anchor: { type: 'bible', start: osisId },
        color,
        verseRef: formatOsisReference(osisId),
        verseText: verseObj?.text,
        translation: primaryTrans,
        updatedAt: Date.now(),
        dirty: 1,
      };
      await db.highlights.put(record);
      setHighlights((prev) => ({ ...prev, [osisId]: color }));
      if (isNew) {
        setHighlightCount((c) => c + 1);
      }
    }
  };

  // Clear highlight on current selected verse
  const handleClearHighlight = async (osisId: string) => {
    playChime('tap');
    const id = `hl-${osisId}`;
    await db.highlights.delete(id);
    setHighlights((prev) => {
      const copy = { ...prev };
      delete copy[osisId];
      return copy;
    });
    setHighlightCount((c) => Math.max(0, c - 1));
  };

  // Save Text Note on Verse
  const handleSaveNoteOnVerse = async () => {
    if (!selectedVerseOsis || !noteDraft.trim()) return;
    playChime('sent');
    const newNote: Note = {
      id: `note-${Date.now()}`,
      title: `Reflection on ${formatOsisReference(selectedVerseOsis)}`,
      body: noteDraft.trim(),
      anchors: [{ type: 'bible', start: selectedVerseOsis }],
      tags: ['bible', bookOsis.toLowerCase()],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      dirty: 1,
    };
    await db.notes.put(newNote);
    setNotes((prev) => [newNote, ...prev]);
    setNoteDraft('');
    setShowNoteComposer(false);
  };

  // Voice Note Handlers
  const handleOpenVerseVoiceNote = (osisId: string, verseNum: number) => {
    primeSpeechAndAudio();
    setSelectedVerseOsis(osisId);
    setVoiceNoteTargetVerse(osisId);
    setVoiceNoteTargetLabel(`${currentBookMeta.name} ${chapter}:${verseNum}`);
    setIsVoiceNoteOpen(true);
  };

  // Toggle Chapter Read Status
  const handleToggleReadStatus = async () => {
    playChime('tap');
    const next = await toggleChapterRead(bookOsis, chapter);
    setIsChapterRead(next);
  };

  // Copy Verse to Clipboard
  const handleCopyVerse = (verseNum: number, text: string) => {
    if (typeof navigator !== 'undefined') {
      const formatted = `"${text}" — ${currentBookMeta.name} ${chapter}:${verseNum} (${primaryTrans})\nhttps://mybiblebuddy.vercel.app/bible?book=${bookOsis}&chapter=${chapter}`;
      void navigator.clipboard.writeText(formatted);
      playChime('tap');
      setCopiedNotification(`Copied ${currentBookMeta.name} ${chapter}:${verseNum} to clipboard!`);
      setTimeout(() => setCopiedNotification(null), 2500);
    }
  };

  // Navigate between chapters
  const handlePrevChapter = () => {
    if (chapter > 1) {
      setChapter((c) => c - 1);
      setSelectedVerseOsis(null);
    } else {
      const curIdx = BIBLE_BOOKS.findIndex((b) => b.osis === bookOsis);
      if (curIdx > 0) {
        const prevBook = BIBLE_BOOKS[curIdx - 1];
        setBookOsis(prevBook.osis);
        setChapter(prevBook.chapters);
        setSelectedVerseOsis(null);
      }
    }
  };

  const handleNextChapter = () => {
    if (chapter < currentBookMeta.chapters) {
      setChapter((c) => c + 1);
      setSelectedVerseOsis(null);
    } else {
      const curIdx = BIBLE_BOOKS.findIndex((b) => b.osis === bookOsis);
      if (curIdx < BIBLE_BOOKS.length - 1) {
        const nextBook = BIBLE_BOOKS[curIdx + 1];
        setBookOsis(nextBook.osis);
        setChapter(1);
        setSelectedVerseOsis(null);
      }
    }
  };

  const selectedVerseObj = primaryData?.verses.find(
    (v) => v.osisId === selectedVerseOsis
  );
  const selectedVerseCitations = citations.filter(
    (c) => c.osisId === selectedVerseOsis
  );

  return (
    <div className="min-h-screen pb-28">
      {/* ------------------------------------------------------------- */}
      {/* 1. YOUVERSION SIGNATURE STICKY READER TOP BAR                   */}
      {/* ------------------------------------------------------------- */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/95 backdrop-blur-md px-3 sm:px-6 py-2.5 shadow-xs">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          {/* Passage Selector Pill & Translation Switcher */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Book & Chapter Selector Pill (e.g. "Galatians 5 ▾") */}
            <button
              onClick={() => setIsBookPickerOpen(true)}
              className="touch-target px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[var(--text-primary)] transition-all tactile-press"
              title="Change Book or Chapter (YouVersion Picker)"
            >
              <BookOpen className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <span>
                {currentBookMeta.name} {chapter}
              </span>
              <ChevronDown className="w-3.5 h-3.5 opacity-60" />
            </button>

            {/* Translation Picker Pill (e.g. "KJV ▾") */}
            <button
              onClick={() => setIsTransPickerOpen(true)}
              className="touch-target px-2.5 sm:px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] flex items-center gap-1 text-xs sm:text-sm font-bold text-[var(--accent-primary)] transition-all tactile-press"
              title="Change Bible Translation"
            >
              <span>{primaryTrans}</span>
              {parallelTrans !== 'NONE' && (
                <span className="text-[10px] text-[var(--text-muted)] font-normal hidden sm:inline">
                  +{parallelTrans}
                </span>
              )}
              <ChevronDown className="w-3.5 h-3.5 opacity-60" />
            </button>
          </div>

          {/* Right Action Utility Suite (Audio, Display, Search, Highlights) */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            {/* Audio Read Aloud (Speaker) */}
            <button
              onClick={handleReadChapterAloud}
              className={`touch-target p-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all tactile-press ${
                tts.state === 'speaking' && tts.sourceId === `${bookOsis}.${chapter}`
                  ? 'border-amber-500 bg-amber-500/20 text-amber-900 dark:text-amber-200 ring-2 ring-amber-500/30'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]'
              }`}
              title={
                tts.state === 'speaking'
                  ? 'Pause Audio Reading'
                  : 'Listen Aloud (Pastoral Audio Bible)'
              }
            >
              {tts.state === 'speaking' && tts.sourceId === `${bookOsis}.${chapter}` ? (
                <>
                  <div className="flex items-end gap-0.5 h-3.5 w-3.5 pb-0.5">
                    <span className="w-1 bg-[var(--accent-gold)] rounded-xs anim-eq-bar-1" />
                    <span className="w-1 bg-[var(--accent-gold)] rounded-xs anim-eq-bar-2" />
                    <span className="w-1 bg-[var(--accent-gold)] rounded-xs anim-eq-bar-3" />
                  </div>
                  <span className="hidden sm:inline">Reading</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-[var(--accent-primary)]" />
                  <span className="hidden sm:inline">Listen</span>
                </>
              )}
            </button>

            {/* Parallel View Toggle (Split Screen) */}
            <button
              onClick={() => {
                if (parallelTrans === 'NONE') {
                  setParallelTrans('WEB');
                } else {
                  setParallelTrans('NONE');
                }
              }}
              className={`touch-target p-2 rounded-xl border text-xs font-bold transition-all tactile-press ${
                parallelTrans !== 'NONE'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
              title="Toggle Side-by-Side Parallel Translations"
            >
              <Columns className="w-4 h-4" />
            </button>

            {/* Font & Display Settings (Aa) */}
            <button
              onClick={() => setIsDisplaySettingsOpen(true)}
              className="touch-target p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] text-xs font-serif font-bold transition-all tactile-press"
              title="Typography & Reading Display Settings"
            >
              <span>Aa</span>
            </button>

            {/* Quick Reference Search */}
            <button
              onClick={() => setIsSearchOpen(true)}
              className="touch-target p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all tactile-press"
              title="Search Verse or Chapter Reference"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Highlights Journal Drawer Trigger */}
            <button
              onClick={() => setIsHighlightsDrawerOpen(true)}
              className="touch-target p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-amber-600 dark:text-amber-400 hover:border-amber-500 transition-all tactile-press"
              title={`My Saved Highlights (${highlightCount})`}
            >
              <Bookmark className="w-4 h-4 fill-amber-500/20" />
            </button>
          </div>
        </div>
      </header>

      {/* Copy notification toast */}
      {copiedNotification && (
        <div className="fixed top-16 inset-x-0 z-50 flex justify-center pointer-events-none anim-slide-up">
          <div className="px-4 py-2 rounded-xl bg-black/90 text-amber-200 text-xs font-bold shadow-xl border border-white/10 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{copiedNotification}</span>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 2. YOUVERSION IMMERSIVE READING CANVAS                           */}
      {/* ------------------------------------------------------------- */}
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        {/* Chapter Title & Subtitle */}
        <div className="text-center space-y-1 pb-4 border-b border-[var(--border-subtle)]">
          <h1 className="font-serif font-bold text-3xl sm:text-4xl text-[var(--text-primary)] tracking-tight">
            {currentBookMeta.name} {chapter}
          </h1>
          <p className="text-xs text-[var(--text-muted)] tracking-wider uppercase font-semibold">
            {primaryTrans}
            {parallelTrans !== 'NONE' ? ` ↔ ${parallelTrans} Parallel` : ''} ·{' '}
            {currentBookMeta.testament === 'OT' ? 'Old Testament' : 'New Testament'}
          </p>
          <div className="pt-1.5 flex items-center justify-center gap-2">
            <a
              href={`https://www.bible.com/bible/${
                {
                  TPT: '1849',
                  MSG: '97',
                  AMP: '1588',
                  NLT: '116',
                  TLB: '116',
                  VOICE: '406',
                  NIV: '111',
                  NIRV: '110',
                  KJV: '1',
                  BSB: '3034',
                  WEB: '206',
                  ASV: '12',
                  YLT: '821',
                }[primaryTrans] || '116'
              }/${bookOsis}.${chapter}.${primaryTrans}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-all"
              title={`Open ${currentBookMeta.name} ${chapter} in YouVersion App (${primaryTrans})`}
            >
              <span>Read on YouVersion ({primaryTrans})</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </div>
        </div>

        {/* Verses Reading Container */}
        <div
          key={`${bookOsis}.${chapter}.${primaryTrans}.${parallelTrans}`}
          className={`space-y-4 ${
            fontType === 'serif' ? 'font-reading-serif' : 'font-reading-sans'
          } leading-relaxed anim-parchment-glide`}
          style={{ fontSize: `${fontSize}px` }}
        >
          {primaryData?.verses.map((v, idx) => {
            const parallelVerse = parallelData?.verses.find(
              (pv) => pv.verse === v.verse
            );
            const verseCites = citations.filter((c) => c.osisId === v.osisId);
            const verseVoiceNotes = notes.filter(
              (n) =>
                !n.deletedAt &&
                (n.isVoiceNote || Boolean(n.audioDataUrl)) &&
                n.anchors.some((a) => a.type === 'bible' && a.start === v.osisId)
            );
            const hlColor = highlights[v.osisId];
            const isSelected = selectedVerseOsis === v.osisId;
            const isBeingSpoken =
              tts.state !== 'idle' &&
              tts.sourceKind === 'bible' &&
              tts.activeParagraphIndex === idx;

            // Highlight styling per YouVersion standard
            let highlightClass = 'transition-colors rounded-lg py-1 px-1.5 -mx-1.5 ';
            if (isBeingSpoken) {
              highlightClass += 'bg-amber-500/25 ring-2 ring-amber-500/50 ';
            } else if (hlColor === 'gold') {
              highlightClass += 'bg-[var(--highlight-gold)] ';
            } else if (hlColor === 'green') {
              highlightClass += 'bg-[var(--highlight-green)] ';
            } else if (hlColor === 'blue') {
              highlightClass += 'bg-[var(--highlight-blue)] ';
            } else if (hlColor === 'rose') {
              highlightClass += 'bg-[var(--highlight-rose)] ';
            } else if (hlColor === 'purple') {
              highlightClass += 'bg-[var(--highlight-purple)] ';
            }

            if (isSelected) {
              highlightClass += 'ring-2 ring-[var(--accent-primary)]/70 underline decoration-dotted underline-offset-4 ';
            } else {
              highlightClass += 'hover:bg-[var(--bg-secondary)]/50 ';
            }

            return (
              <div
                key={v.osisId}
                onClick={() => {
                  if (isSelected) {
                    setSelectedVerseOsis(null);
                  } else {
                    setSelectedVerseOsis(v.osisId);
                    playChime('tap');
                  }
                }}
                className={`group cursor-pointer ${highlightClass}`}
              >
                <div
                  className={
                    parallelTrans !== 'NONE'
                      ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
                      : ''
                  }
                >
                  {/* Primary Scripture Line */}
                  <div className="relative">
                    {/* YouVersion Superscript Verse Number */}
                    <sup className="font-sans font-bold text-[11px] text-[var(--accent-primary)] me-1.5 select-none opacity-80">
                      {v.verse}
                    </sup>

                    {/* Verse Text */}
                    <span className="text-[var(--text-primary)]">
                      {v.text}
                    </span>

                    {/* Badges for Attached Notes / Commentary */}
                    {(verseCites.length > 0 || verseVoiceNotes.length > 0) && (
                      <span className="inline-flex items-center gap-1 ms-2 align-middle">
                        {verseVoiceNotes.length > 0 && (
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedVerseOsis(v.osisId);
                            }}
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-500/20 text-amber-800 dark:text-amber-200"
                            title={`${verseVoiceNotes.length} Spoken voice note`}
                          >
                            <Mic className="w-2.5 h-2.5 text-amber-500" />
                            <span>{verseVoiceNotes.length}</span>
                          </span>
                        )}
                        {verseCites.length > 0 && (
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedVerseOsis(v.osisId);
                              setIsCommentaryDrawerOpen(true);
                            }}
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-bold bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                            title={`${verseCites.length} Classics commentaries on this verse`}
                          >
                            <Library className="w-2.5 h-2.5" />
                            <span>{verseCites.length}</span>
                          </span>
                        )}
                      </span>
                    )}
                  </div>

                  {/* Parallel Translation Column */}
                  {parallelTrans !== 'NONE' && (
                    <div className="md:border-s md:border-[var(--border-subtle)] md:ps-4 text-[var(--text-secondary)]">
                      <sup className="font-sans font-bold text-[10px] text-[var(--text-muted)] me-1.5 uppercase">
                        {parallelTrans} {v.verse}
                      </sup>
                      <span>{parallelVerse?.text ?? v.text}</span>
                    </div>
                  )}
                </div>

                {/* ------------------------------------------------------------- */}
                {/* INLINE CONTEXTUAL ACTION POPOVER (Slightly Below The Verse)   */}
                {/* ------------------------------------------------------------- */}
                {isSelected && (
                  <div
                    role="region"
                    aria-label={`Options for ${currentBookMeta.name} ${chapter}:${v.verse}`}
                    onClick={(e) => e.stopPropagation()}
                    className="relative mt-3 mb-2 p-3 sm:p-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xl z-20 anim-modal-in cursor-default"
                  >
                    {/* Upward pointing arrow caret */}
                    <div className="absolute -top-1.5 left-5 w-3 h-3 bg-[var(--bg-elevated)] border-t border-l border-[var(--border-strong)] rotate-45" />

                    <div className="space-y-3">
                      {/* Top Header Row: Verse reference & close button */}
                      <div className="flex items-center justify-between border-b border-[var(--border-subtle)]/70 pb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-serif font-bold text-sm text-[var(--text-primary)]">
                            {currentBookMeta.name} {chapter}:{v.verse}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] uppercase">
                            {primaryTrans}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedVerseOsis(null)}
                          className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] tactile-press transition-colors"
                          aria-label="Close verse options"
                          title="Dismiss options"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Middle Row: Highlight Color Palette */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          Highlight:
                        </span>
                        <div className="flex items-center gap-2">
                          {[
                            { col: 'gold', name: 'Revelation', bg: 'bg-amber-400' },
                            { col: 'green', name: 'Faith', bg: 'bg-emerald-400' },
                            { col: 'blue', name: 'Peace', bg: 'bg-sky-400' },
                            { col: 'rose', name: 'Love', bg: 'bg-rose-400' },
                            { col: 'purple', name: 'Wisdom', bg: 'bg-purple-400' },
                          ].map(({ col, name, bg }) => (
                            <button
                              key={col}
                              type="button"
                              onClick={() =>
                                void handleToggleHighlight(
                                  v.osisId,
                                  col as HighlightColor
                                )
                              }
                              className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full border border-black/20 ${bg} hover:scale-110 transition-transform tactile-press ${
                                highlights[v.osisId] === col
                                  ? 'ring-2 ring-black/70 dark:ring-white/80 scale-110'
                                  : ''
                              }`}
                              title={`${name} Highlight (${col})`}
                            />
                          ))}

                          {highlights[v.osisId] && (
                            <button
                              type="button"
                              onClick={() => handleClearHighlight(v.osisId)}
                              className="w-6 h-6 sm:w-7 sm:h-7 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center justify-center text-[var(--text-muted)] hover:text-rose-500 text-xs font-bold tactile-press transition-colors"
                              title="Remove Highlight"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Bottom Row: Contextual Actions Ribbon */}
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-2 border-t border-[var(--border-subtle)]/70">
                        {/* 1. Scripture Card / Image */}
                        <button
                          type="button"
                          onClick={() => {
                            setCardVerse({
                              text: v.text,
                              reference: `${currentBookMeta.name} ${chapter}:${v.verse}`,
                              translation: primaryTrans,
                            });
                            setIsCardOpen(true);
                          }}
                          className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] flex flex-col items-center justify-center gap-1 text-[11px] font-bold text-[var(--text-primary)] transition-all tactile-press"
                        >
                          <Palette className="w-4 h-4 text-amber-500" />
                          <span>Image</span>
                        </button>

                        {/* 2. Compare Translations */}
                        <button
                          type="button"
                          onClick={() => {
                            setComparisonVerse({
                              verseNum: v.verse,
                              verseText: v.text,
                            });
                            setIsComparisonOpen(true);
                          }}
                          className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] flex flex-col items-center justify-center gap-1 text-[11px] font-bold text-[var(--text-primary)] transition-all tactile-press"
                        >
                          <Columns className="w-4 h-4 text-[var(--accent-primary)]" />
                          <span>Compare</span>
                        </button>

                        {/* 3. Spoken Voice Note */}
                        <button
                          type="button"
                          onClick={() => handleOpenVerseVoiceNote(v.osisId, v.verse)}
                          className="p-2 rounded-xl border border-amber-600/30 bg-amber-500/10 hover:bg-amber-500/20 flex flex-col items-center justify-center gap-1 text-[11px] font-bold text-amber-900 dark:text-amber-200 transition-all tactile-press"
                        >
                          <Mic className="w-4 h-4 text-amber-500" />
                          <span>Voice</span>
                        </button>

                        {/* 4. Text Note Composer */}
                        <button
                          type="button"
                          onClick={() => setShowNoteComposer((s) => !s)}
                          className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition-all tactile-press ${
                            showNoteComposer
                              ? 'btn-sanctuary text-white'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]'
                          }`}
                        >
                          <MessageSquarePlus className="w-4 h-4" />
                          <span>Note</span>
                        </button>

                        {/* 5. Library Commentary (157 Classics) */}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedVerseOsis(v.osisId);
                            setIsCommentaryDrawerOpen(true);
                          }}
                          className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] flex flex-col items-center justify-center gap-1 text-[11px] font-bold text-[var(--text-primary)] transition-all tactile-press"
                        >
                          <Library className="w-4 h-4 text-blue-500" />
                          <span>Books ({verseCites.length})</span>
                        </button>

                        {/* 6. Copy Verse Text */}
                        <button
                          type="button"
                          onClick={() => handleCopyVerse(v.verse, v.text)}
                          className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] flex flex-col items-center justify-center gap-1 text-[11px] font-bold text-[var(--text-primary)] transition-all tactile-press"
                        >
                          <Copy className="w-4 h-4" />
                          <span>Copy</span>
                        </button>
                      </div>

                      {/* Note Composer Box if opened */}
                      {showNoteComposer && (
                        <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2 anim-parchment-glide">
                          <textarea
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            rows={2}
                            placeholder={`Write your meditation on ${currentBookMeta.name} ${chapter}:${v.verse}...`}
                            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] font-medium"
                            autoFocus
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setShowNoteComposer(false)}
                              className="px-3 py-1 rounded-lg text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleSaveNoteOnVerse()}
                              className="px-4 py-1.5 rounded-xl btn-sanctuary-gold text-white text-xs font-bold tactile-press"
                            >
                              Save Note
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* ------------------------------------------------------------- */}
        {/* 3. YOUVERSION CHAPTER BOTTOM BAR NAVIGATOR                    */}
        {/* ------------------------------------------------------------- */}
        <div className="pt-8 border-t border-[var(--border-subtle)] space-y-5">
          {/* Previous / Next Chapter Buttons */}
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={handlePrevChapter}
              className="touch-target flex-1 py-3 px-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-[var(--text-primary)] transition-all tactile-press shadow-2xs"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous Chapter</span>
            </button>

            <button
              onClick={handleNextChapter}
              className="touch-target flex-1 py-3 px-4 rounded-2xl btn-sanctuary-gold text-white flex items-center justify-center gap-2 text-xs sm:text-sm font-bold shadow-xs transition-all tactile-press"
            >
              <span>Next Chapter</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Habit Mark Completed & Devotional Companion */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs">
            <div className="flex items-center gap-2.5">
              <CalendarCheck className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <div>
                <p className="font-bold text-[var(--text-primary)]">
                  {currentBookMeta.name} {chapter} Reading Habit
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {planSummary
                    ? `${planSummary.title} · Day ${planSummary.day} of ${planSummary.targetDays}`
                    : 'Track your daily scripture walk'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleToggleReadStatus}
                className={`touch-target flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all tactile-press ${
                  isChapterRead
                    ? 'bg-emerald-600/20 text-emerald-700 dark:text-emerald-300 border border-emerald-600/30'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]'
                }`}
              >
                <Check className={`w-3.5 h-3.5 ${isChapterRead ? 'stroke-[3]' : 'opacity-40'}`} />
                <span>{isChapterRead ? 'Completed ✓' : 'Mark Completed'}</span>
              </button>

              <Link
                href="/devotional"
                className="touch-target px-3.5 py-2 rounded-xl btn-sanctuary-secondary text-xs font-bold flex items-center gap-1.5 text-[var(--text-primary)] tactile-press"
                title="Read Today's Devotional Companion"
              >
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span className="hidden sm:inline">Devotional</span>
              </Link>
            </div>
          </div>
        </div>
      </main>



      {/* ------------------------------------------------------------- */}
      {/* 5. SLIDE-OVER COMMENTARY DRAWER (159 Classics & Notes)        */}
      {/* ------------------------------------------------------------- */}
      {isCommentaryDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end animate-in fade-in"
          onClick={() => setIsCommentaryDrawerOpen(false)}
        >
          <div
            className="w-full max-w-md h-full bg-[var(--bg-elevated)] border-s border-[var(--border-subtle)] p-5 flex flex-col justify-between shadow-2xl space-y-4 anim-drawer-right"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2">
                <Library className="w-5 h-5 text-[var(--accent-primary)]" />
                <div>
                  <h3 className="font-serif font-bold text-base text-[var(--text-primary)]">
                    Classics Commentary
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {selectedVerseOsis
                      ? formatOsisReference(selectedVerseOsis)
                      : `${currentBookMeta.name} ${chapter}`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsCommentaryDrawerOpen(false)}
                className="p-1.5 rounded-xl hover:bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] tactile-press"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Commentary Citations List */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-3">
              {(selectedVerseOsis ? selectedVerseCitations : citations).length === 0 ? (
                <div className="py-12 text-center text-[var(--text-muted)] space-y-2 font-reading-serif text-xs">
                  <Library className="w-8 h-8 mx-auto opacity-40" />
                  <p>No direct book citations indexed for this verse yet.</p>
                  <p className="text-[11px]">
                    Try Galatians 5:16, Romans 8:2, Hebrews 11:1, or Mark 11:23.
                  </p>
                </div>
              ) : (
                (selectedVerseOsis ? selectedVerseCitations : citations).map((cite) => (
                  <div
                    key={cite.id}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 space-y-2 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[var(--accent-soft)] text-[var(--accent-primary)] text-[10px] font-bold">
                        {formatOsisReference(cite.osisId)}
                      </span>
                      <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                        {cite.author}
                      </span>
                    </div>
                    <h4 className="font-serif font-bold text-sm text-[var(--text-primary)]">
                      {cite.bookTitle}
                    </h4>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed font-reading-serif italic">
                      “{cite.snippet}”
                    </p>
                    <div className="pt-1 flex items-center justify-between text-xs">
                      <span className="text-[10px] text-[var(--text-muted)] truncate max-w-[200px]">
                        {cite.chapterTitle}
                      </span>
                      <Link
                        href={`/read/${cite.bookId}?chapter=${cite.chapterIndex}`}
                        className="font-bold text-xs text-[var(--accent-primary)] hover:underline shrink-0"
                      >
                        Read Chapter →
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 6. SEARCH MODAL DIALOG                                        */}
      {/* ------------------------------------------------------------- */}
      {isSearchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setIsSearchOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 space-y-4 shadow-2xl anim-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif font-bold text-base text-[var(--text-primary)]">
                Jump to Bible Scripture
              </h3>
              <button
                onClick={() => setIsSearchOpen(false)}
                className="p-1 rounded-lg text-[var(--text-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleReferenceSubmit} className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={refQuery}
                  onChange={(e) => setRefQuery(e.target.value)}
                  placeholder="e.g. John 3:16, Romans 8:28, Ps 23..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] ps-10 pe-4 py-2.5 text-sm font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                  autoFocus
                />
              </div>

              {refFeedback && (
                <p className="text-xs text-rose-500 font-medium">
                  {refFeedback}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl btn-sanctuary-gold text-white font-bold text-xs shadow-xs tactile-press"
              >
                Open Scripture
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 7. ALL MODALS & PICKERS                                       */}
      {/* ------------------------------------------------------------- */}

      {/* YouVersion Hierarchical Book & Chapter Picker */}
      <YouVersionBookPicker
        isOpen={isBookPickerOpen}
        onClose={() => setIsBookPickerOpen(false)}
        currentBookOsis={bookOsis}
        currentChapter={chapter}
        onSelect={(bOsis, ch) => {
          setBookOsis(bOsis);
          setChapter(ch);
          setSelectedVerseOsis(null);
        }}
      />

      {/* YouVersion Translation Picker */}
      <YouVersionTranslationPicker
        isOpen={isTransPickerOpen}
        onClose={() => setIsTransPickerOpen(false)}
        primaryTrans={primaryTrans}
        onSelectPrimary={(code) => setPrimaryTrans(code)}
        parallelTrans={parallelTrans}
        onSelectParallel={(code) => setParallelTrans(code)}
      />

      {/* YouVersion Display & Typography Settings */}
      <YouVersionDisplaySettings
        isOpen={isDisplaySettingsOpen}
        onClose={() => setIsDisplaySettingsOpen(false)}
        fontSize={fontSize}
        setFontSize={setFontSize}
        fontType={fontType}
        setFontType={setFontType}
        showRedLetters={showRedLetters}
        setShowRedLetters={setShowRedLetters}
        theme={theme}
        setTheme={(newTheme) => {
          setTheme(newTheme);
          document.documentElement.setAttribute('data-theme', newTheme);
        }}
      />

      {/* Voice Note Recorder Modal */}
      <VoiceNoteRecorderModal
        isOpen={isVoiceNoteOpen}
        onClose={() => {
          setIsVoiceNoteOpen(false);
          setVoiceNoteTargetVerse(null);
          setVoiceNoteTargetLabel(null);
        }}
        anchor={{
          type: 'bible',
          start: voiceNoteTargetVerse || `${bookOsis}.${chapter}.1`,
          end: voiceNoteTargetVerse || `${bookOsis}.${chapter}.1`,
        }}
        anchorLabel={
          voiceNoteTargetLabel || `${currentBookMeta.name} ${chapter}`
        }
        defaultTitle={
          voiceNoteTargetLabel
            ? `Voice Note on ${voiceNoteTargetLabel}`
            : `Revelation on ${currentBookMeta.name} ${chapter}`
        }
        onSaved={async (newNote) => {
          setNotes((prev) => [newNote, ...prev]);
        }}
      />

      {/* Multi-Translation Side-by-Side Verse Comparison Modal */}
      {comparisonVerse && (
        <VerseComparisonModal
          isOpen={isComparisonOpen}
          onClose={() => {
            setIsComparisonOpen(false);
            setComparisonVerse(null);
          }}
          bookOsis={bookOsis}
          chapter={chapter}
          verseNumber={comparisonVerse.verseNum}
          bookName={currentBookMeta.name}
          primaryTrans={primaryTrans}
          onSelectTranslation={(t) => setPrimaryTrans(t)}
        />
      )}

      {/* Shareable Scripture Art Card Generator Modal */}
      {cardVerse && (
        <ScriptureCardModal
          isOpen={isCardOpen}
          onClose={() => {
            setIsCardOpen(false);
            setCardVerse(null);
          }}
          verseText={cardVerse.text}
          reference={cardVerse.reference}
          translation={cardVerse.translation || primaryTrans}
        />
      )}

      {/* Highlights Journal Slide-Over Drawer */}
      <HighlightsDrawer
        isOpen={isHighlightsDrawerOpen}
        onClose={() => setIsHighlightsDrawerOpen(false)}
        onOpenCardGenerator={(text, ref, trans) => {
          setCardVerse({
            text,
            reference: ref,
            translation: trans,
          });
          setIsCardOpen(true);
        }}
        onNavigateToVerse={(bOsis, ch, vNum) => {
          setBookOsis(bOsis);
          setChapter(ch);
          if (vNum) {
            setSelectedVerseOsis(`${bOsis}.${ch}.${vNum}`);
          } else {
            setSelectedVerseOsis(null);
          }
        }}
      />
    </div>
  );
}
