'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Volume2,
  Pause,
  Play,
  Square,
  Copy,
  Check,
  Share2,
  MessageCircleHeart,
  Calendar,
  CheckCircle2,
  Palette,
  BookMarked,
  ArrowRight,
  Mic,
} from 'lucide-react';
import {
  loadAllDevotionals,
  getDevotionalForDate,
  getDateKey,
  getRecommendedPeriod,
  formatFullDate,
  parseScriptureReference,
  isDevotionalCompleted,
  toggleDevotionalCompleted,
  type DailyDevotionalEntry,
  type DevotionalReading,
} from '@/modules/devotional/devotional-engine';
import { useTts } from '@/lib/use-tts';
import { ScriptureCardModal } from '@/components/scripture-card-modal';
import { FAITH_CONFESSIONS_365 } from '@/modules/devotional/faith-confessions-365';

export default function DevotionalPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center space-y-3">
          <div className="w-8 h-8 rounded-full border-2 border-[var(--accent-primary)] border-t-transparent animate-spin mx-auto" />
          <p className="text-sm text-[var(--text-muted)] font-serif">
            Opening Daily Devotional...
          </p>
        </div>
      }
    >
      <DevotionalContent />
    </Suspense>
  );
}

function DevotionalContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tts = useTts();

  // Selected date state
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [period, setPeriod] = useState<'morning' | 'evening'>('morning');
  const [entry, setEntry] = useState<DailyDevotionalEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [isCardOpen, setIsCardOpen] = useState(false);
  const [fontSize, setFontSize] = useState<'normal' | 'large' | 'xlarge'>('normal');
  const [prayedBurdens, setPrayedBurdens] = useState<Record<string, boolean>>({});
  const [copiedConfession, setCopiedConfession] = useState(false);

  const activeConfession = useMemo(() => {
    const now = selectedDate || new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 0);
    const diff = now.getTime() - startOfYear.getTime();
    const oneDay = 1000 * 60 * 60 * 24;
    const dayOfYear = Math.floor(diff / oneDay);
    return (
      FAITH_CONFESSIONS_365[(dayOfYear - 1) % FAITH_CONFESSIONS_365.length] ||
      FAITH_CONFESSIONS_365[0]
    );
  }, [selectedDate]);

  // Initialize from URL params or default to current local time
  useEffect(() => {
    const dateParam = searchParams.get('date');
    const periodParam = searchParams.get('period');

    let initialDate = new Date();
    if (dateParam) {
      const parsed = new Date(dateParam);
      if (!isNaN(parsed.getTime())) {
        initialDate = parsed;
      }
    }

    let initialPeriod: 'morning' | 'evening' = getRecommendedPeriod(initialDate);
    if (periodParam === 'morning' || periodParam === 'evening') {
      initialPeriod = periodParam;
    }

    setSelectedDate(initialDate);
    setPeriod(initialPeriod);
  }, [searchParams]);

  // Load entry when selectedDate changes
  useEffect(() => {
    let active = true;
    void (async () => {
      setLoading(true);
      await loadAllDevotionals();
      const dev = await getDevotionalForDate(selectedDate);
      if (active) {
        setEntry(dev);
        setLoading(false);
        const dateKey = getDateKey(selectedDate);
        setCompleted(isDevotionalCompleted(dateKey, period));
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedDate, period]);

  const activeReading: DevotionalReading | null = useMemo(() => {
    if (!entry) return null;
    return period === 'morning' ? entry.morning : entry.evening;
  }, [entry, period]);

  const isToday = useMemo(() => {
    const today = new Date();
    return (
      today.getFullYear() === selectedDate.getFullYear() &&
      today.getMonth() === selectedDate.getMonth() &&
      today.getDate() === selectedDate.getDate()
    );
  }, [selectedDate]);

  const dateInputValue = useMemo(() => {
    const year = selectedDate.getFullYear();
    const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const day = String(selectedDate.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, [selectedDate]);

  const scriptureLink = useMemo(() => {
    if (!activeReading?.reference) return '/bible';
    const parsed = parseScriptureReference(activeReading.reference);
    return `/bible?book=${encodeURIComponent(parsed.book)}&chapter=${parsed.chapter}&verse=${parsed.verse}`;
  }, [activeReading]);

  const handlePrevDay = () => {
    const prev = new Date(selectedDate);
    prev.setDate(prev.getDate() - 1);
    setSelectedDate(prev);
  };

  const handleNextDay = () => {
    const next = new Date(selectedDate);
    next.setDate(next.getDate() + 1);
    setSelectedDate(next);
  };

  const handleDateSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (!val) return;
    const parts = val.split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const newD = new Date(year, month, day);
      if (!isNaN(newD.getTime())) {
        setSelectedDate(newD);
      }
    }
  };

  const handleToggleComplete = () => {
    const dateKey = getDateKey(selectedDate);
    const newState = toggleDevotionalCompleted(dateKey, period);
    setCompleted(newState);
  };

  const toggleBurdenPrayed = (key: string) => {
    setPrayedBurdens((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCopy = async () => {
    if (!activeReading || !entry) return;
    const burdensText = (activeReading.prayerBurdens || [])
      .map((b, i) => `• Burden ${i + 1}: ${b}`)
      .join('\n\n');

    const fullText = `*${entry.dateString} — ${
      period === 'morning' ? 'Morning' : 'Evening'
    } Devotional*\n\n*Scripture Focus:*\n"${activeReading.verse}"\n— ${
      activeReading.reference
    }\n\n*The Inspiration:*\n${activeReading.text}\n\n*Prayer Burdens Raised from this Word:*\n${burdensText}\n\n— C. H. Spurgeon, Morning and Evening\nRead & Pray via My Bible Buddy`;

    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (e) {
      console.error('Clipboard copy failed:', e);
    }
  };

  const handleShare = async () => {
    if (!activeReading || !entry) return;
    const shareData = {
      title: `${entry.dateString} ${period === 'morning' ? 'Morning' : 'Evening'} Devotional`,
      text: `"${activeReading.verse}" — ${activeReading.reference}\n\n${activeReading.text.slice(0, 200)}...`,
      url: window.location.href,
    };
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        void handleCopy();
      }
    } else {
      void handleCopy();
    }
  };

  const handleListen = () => {
    if (!activeReading || !entry) return;
    const isPlayingCurrent =
      tts.state === 'speaking' &&
      tts.title.includes(entry.dateString) &&
      tts.title.toLowerCase().includes(period);

    if (isPlayingCurrent) {
      tts.pause();
      return;
    }

    if (tts.state === 'paused' && tts.title.includes(entry.dateString)) {
      tts.resume();
      return;
    }

    const paragraphs = [
      `${entry.dateString}. ${period === 'morning' ? 'Morning' : 'Evening'} Reading.`,
      `Scripture focus: ${activeReading.reference}. "${activeReading.verse}"`,
      `The Inspiration:`,
      ...activeReading.text.split('\n\n'),
      `Prayer burdens raised from this Word:`,
      ...(activeReading.prayerBurdens || []).map(
        (b, i) => `Prayer burden ${i + 1}: ${b}`
      ),
    ];

    void tts.speakParagraphs({
      title: `${entry.dateString} (${period === 'morning' ? 'Morning' : 'Evening'})`,
      subtitle: activeReading.reference,
      sourceKind: 'dev',
      sourceId: entry.id,
      chapterIndex: period === 'morning' ? 0 : 1,
      paragraphs,
    });
  };

  const isCurrentAudioActive =
    tts.state !== 'idle' &&
    entry &&
    tts.title.includes(entry.dateString) &&
    tts.title.toLowerCase().includes(period);

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Top Breadcrumb & Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Spurgeon’s 365-Day Devotional</span>
            </span>
            <span className="text-xs text-[var(--text-muted)] font-serif italic">
              Scripture · Inspiration · Prayer Burdens
            </span>
          </div>
          <h1 className="font-serif font-bold text-2xl sm:text-3xl text-[var(--text-primary)]">
            Daily Devotional
          </h1>
        </div>

        {/* Font size toggle for reading comfort */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="segmented-track p-1 text-xs font-semibold">
            <button
              onClick={() => setFontSize('normal')}
              className={`segmented-pill ${
                fontSize === 'normal' ? 'segmented-pill-active' : ''
              }`}
            >
              Aa
            </button>
            <button
              onClick={() => setFontSize('large')}
              className={`segmented-pill font-bold ${
                fontSize === 'large' ? 'segmented-pill-active' : ''
              }`}
            >
              Aa+
            </button>
            <button
              onClick={() => setFontSize('xlarge')}
              className={`segmented-pill font-extrabold text-sm ${
                fontSize === 'xlarge' ? 'segmented-pill-active' : ''
              }`}
            >
              A++
            </button>
          </div>
        </div>
      </div>

      {/* Date Navigation & Calendar Selector Bar */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm">
        <button
          onClick={handlePrevDay}
          className="touch-target px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-secondary)] text-xs font-bold flex items-center gap-1.5 w-full sm:w-auto justify-center"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Previous Day</span>
        </button>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <input
              type="date"
              value={dateInputValue}
              onChange={handleDateSelect}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              aria-label="Pick date"
            />
            <div className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center gap-2 cursor-pointer hover:border-[var(--accent-primary)] transition-all">
              <Calendar className="w-4 h-4 text-[var(--accent-primary)]" />
              <span className="font-serif font-bold text-sm sm:text-base">
                {formatFullDate(selectedDate)}
              </span>
            </div>
          </div>

          {isToday ? (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              Today
            </span>
          ) : (
            <button
              onClick={() => setSelectedDate(new Date())}
              className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[var(--accent-soft)] text-[var(--accent-primary)] hover:underline"
            >
              Jump to Today
            </button>
          )}
        </div>

        <button
          onClick={handleNextDay}
          className="touch-target px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-secondary)] text-xs font-bold flex items-center gap-1.5 w-full sm:w-auto justify-center"
        >
          <span>Next Day</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Morning / Evening Switcher */}
      <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] shadow-inner">
        <button
          onClick={() => setPeriod('morning')}
          className={`touch-target py-3 px-4 rounded-xl flex items-center justify-center gap-2.5 font-serif font-bold text-sm sm:text-base transition-all ${
            period === 'morning'
              ? 'btn-sanctuary-gold text-white shadow-sm'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
          }`}
        >
          <Sun className="w-5 h-5 text-amber-200" />
          <span>Morning Devotional</span>
          {entry?.morning && (
            <span className="hidden sm:inline-block text-[11px] font-sans font-medium px-2 py-0.5 rounded-md bg-black/20 text-white">
              {entry.morning.readingLengthMinutes} min
            </span>
          )}
        </button>

        <button
          onClick={() => setPeriod('evening')}
          className={`touch-target py-3 px-4 rounded-xl flex items-center justify-center gap-2.5 font-serif font-bold text-sm sm:text-base transition-all ${
            period === 'evening'
              ? 'btn-sanctuary text-white shadow-sm'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
          }`}
        >
          <Moon className="w-5 h-5 text-amber-200/80" />
          <span>Evening Devotional</span>
          {entry?.evening && (
            <span className="hidden sm:inline-block text-[11px] font-sans font-medium px-2 py-0.5 rounded-md bg-white/10 text-white">
              {entry.evening.readingLengthMinutes} min
            </span>
          )}
        </button>
      </div>

      {/* Main Content Reading Area */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <div className="w-8 h-8 rounded-full border-2 border-[var(--accent-primary)] border-t-transparent animate-spin mx-auto" />
          <p className="text-sm text-[var(--text-muted)] font-serif">
            Opening Spurgeon’s daily meditation...
          </p>
        </div>
      ) : activeReading ? (
        <article className="space-y-6">
          {/* PART 1: SCRIPTURE FOUNDATION CARD */}
          <section className="rounded-2xl bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-4 border border-[var(--border-subtle)] relative overflow-hidden shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[var(--border-subtle)]">
                <BookMarked className="w-3.5 h-3.5" />
                <span>Part 1 · Scripture Foundation</span>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsCardOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 hover:bg-amber-500/25 text-xs font-bold text-amber-800 dark:text-amber-200 transition-all shadow-sm"
                  title="Generate high-resolution Scripture Card"
                >
                  <Palette className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>Scripture Card</span>
                </button>

                <Link
                  href={scriptureLink}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] text-xs font-bold text-[var(--accent-primary)] transition-all shadow-sm"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Read in Holy Bible</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>

            <blockquote className="font-serif text-xl sm:text-2xl md:text-3xl text-[var(--text-primary)] leading-relaxed italic border-s-4 border-[var(--accent-primary)] ps-4 sm:ps-6 my-2">
              “{activeReading.verse}”
            </blockquote>

            <div className="flex items-center justify-between pt-1">
              <span className="font-serif font-bold text-base sm:text-lg text-[var(--accent-primary)]">
                {activeReading.reference}
              </span>
              <span className="text-xs text-[var(--text-muted)] font-serif italic">
                King James Translation
              </span>
            </div>
          </section>

          {/* ACTION TOOLBAR: Listen Aloud, Mark Read, Copy, Share, AI Intercession */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleListen}
                className={`touch-target px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
                  isCurrentAudioActive && tts.state === 'speaking'
                    ? 'btn-sanctuary-gold text-white shadow-sm'
                    : 'btn-sanctuary text-white shadow-sm'
                }`}
              >
                {isCurrentAudioActive && tts.state === 'speaking' ? (
                  <>
                    <Pause className="w-4 h-4" />
                    <span>Pause Reading</span>
                  </>
                ) : isCurrentAudioActive && tts.state === 'paused' ? (
                  <>
                    <Play className="w-4 h-4" />
                    <span>Resume Reading</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4" />
                    <span>Listen Aloud (Scripture + Burdens)</span>
                  </>
                )}
              </button>

              {isCurrentAudioActive && (
                <button
                  onClick={tts.stop}
                  aria-label="Stop audio"
                  className="touch-target p-2.5 rounded-xl border border-[var(--border-subtle)] hover:bg-rose-500/20 text-rose-400 flex items-center justify-center"
                >
                  <Square className="w-4 h-4" />
                </button>
              )}

              {/* Devotional Voice Selector */}
              <select
                value={tts.voiceURI}
                onChange={(e) => tts.changeVoice(e.target.value)}
                aria-label="Select Devotional Voice"
                className="touch-target px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-bold max-w-[200px] truncate"
              >
                {tts.voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name}
                  </option>
                ))}
              </select>

              <button
                onClick={handleToggleComplete}
                className={`touch-target px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all ${
                  completed
                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-emerald-500/40 text-[var(--text-secondary)]'
                }`}
              >
                <CheckCircle2
                  className={`w-4 h-4 ${
                    completed ? 'text-emerald-400' : 'text-[var(--text-muted)]'
                  }`}
                />
                <span>{completed ? 'Read & Prayed ✓' : 'Mark as Completed'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => void handleCopy()}
                className="touch-target px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-xs font-semibold flex items-center gap-1.5"
                title="Copy devotional reflection and prayer burdens"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400 font-bold">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    <span>Copy</span>
                  </>
                )}
              </button>

              <button
                onClick={() => void handleShare()}
                className="touch-target px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-xs font-semibold flex items-center gap-1.5"
                title="Share devotional"
              >
                <Share2 className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                <span>Share</span>
              </button>

              <button
                type="button"
                onClick={() => setIsCardOpen(true)}
                className="touch-target px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 hover:bg-amber-500/25 text-xs font-bold text-amber-800 dark:text-amber-200 flex items-center gap-1.5 transition-colors"
                title="Create high-resolution Scripture Art Card"
              >
                <Palette className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Scripture Card</span>
              </button>

              <Link
                href={`/chat?q=${encodeURIComponent(
                  `Help me reflect on today's devotional (${entry?.dateString} ${period}) on ${activeReading.reference}: "${activeReading.verse}". How can I apply its inspiration and pray through these burdens today?`
                )}`}
                className="touch-target px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-xs font-bold text-[var(--accent-primary)] flex items-center gap-1.5"
              >
                <MessageCircleHeart className="w-3.5 h-3.5" />
                <span>Reflect with Scripture Companion</span>
              </Link>
            </div>
          </div>

          {/* PART 2: THE INSPIRATION & EXPOSITORY MEDITATION (BODY) */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[var(--border-subtle)]">
                <span>Part 2 · The Inspiration & Meditation</span>
              </span>
              <span className="text-xs text-[var(--text-muted)] font-serif italic">
                Charles H. Spurgeon
              </span>
            </div>

            <div
              className={`rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 sm:p-10 shadow-sm leading-relaxed text-[var(--text-primary)] font-serif ${
                fontSize === 'normal'
                  ? 'text-base sm:text-lg leading-8'
                  : fontSize === 'large'
                  ? 'text-lg sm:text-xl leading-9'
                  : 'text-xl sm:text-2xl leading-10'
              }`}
            >
              <div className="space-y-6">
                {activeReading.text.split('\n\n').map((paragraph, idx) => (
                  <p key={idx} className="first-letter:font-bold first-letter:text-2xl">
                    {paragraph}
                  </p>
                ))}
              </div>

              <div className="mt-8 pt-6 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-sans text-[var(--text-muted)]">
                <div>
                  Exposition by <strong>Charles H. Spurgeon</strong> (1834–1892)
                </div>
                <div>
                  Reading Time: ~{activeReading.readingLengthMinutes} minutes
                </div>
              </div>
            </div>
          </section>

          {/* PART 3: PRAYER BURDENS RAISED FROM THIS WORD */}
          {activeReading.prayerBurdens && activeReading.prayerBurdens.length > 0 && (
            <section className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-[var(--bg-elevated)] to-[var(--bg-secondary)] p-6 sm:p-8 space-y-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-500/20 pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-500/20 text-amber-500 border border-amber-500/30">
                      <MessageCircleHeart className="w-4 h-4 text-amber-500" />
                      <span>Part 3 · Prayer Burdens</span>
                    </span>
                    <span className="text-xs text-[var(--text-muted)] font-serif italic">
                      Raised from {activeReading.reference}
                    </span>
                  </div>
                  <h3 className="font-serif font-bold text-xl sm:text-2xl text-[var(--text-primary)]">
                    Pray Through Today’s Revelation
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                    Take each spiritual burden before the Lord in heartfelt prayer and decree.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const prayerScript = [
                        `Prayer burdens raised from today's devotional on ${activeReading.reference}.`,
                        ...activeReading.prayerBurdens.map(
                          (b, i) => `Prayer burden ${i + 1}: ${b}`
                        ),
                      ];
                      void tts.speakParagraphs({
                        title: `Praying Through — ${entry?.dateString} (${period})`,
                        subtitle: activeReading.reference,
                        sourceKind: 'dev',
                        sourceId: entry?.id || 'dev',
                        chapterIndex: period === 'morning' ? 0 : 1,
                        paragraphs: prayerScript,
                      });
                    }}
                    className="touch-target px-4 py-2 rounded-xl btn-sanctuary-gold text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Pray Burdens Aloud</span>
                  </button>
                </div>
              </div>

              {/* Individual Prayer Burden Cards with Checkboxes */}
              <div className="space-y-3.5">
                {activeReading.prayerBurdens.map((burden, index) => {
                  const burdenKey = `${entry?.id}_${period}_${index}`;
                  const isPrayed = !!prayedBurdens[burdenKey];
                  return (
                    <div
                      key={index}
                      onClick={() => toggleBurdenPrayed(burdenKey)}
                      className={`p-4 sm:p-5 rounded-xl border transition-all cursor-pointer flex items-start gap-4 ${
                        isPrayed
                          ? 'border-emerald-500/40 bg-emerald-500/10'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-amber-500/40'
                      }`}
                    >
                      <button
                        type="button"
                        aria-label="Toggle burden prayed"
                        className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border transition-all ${
                          isPrayed
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-transparent'
                        }`}
                      >
                        <Check className="w-4 h-4 text-white" />
                      </button>

                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                              isPrayed
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                            }`}
                          >
                            Prayer Burden {index + 1}
                          </span>
                          {isPrayed && (
                            <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Prayed Through</span>
                            </span>
                          )}
                        </div>
                        <p
                          className={`font-serif text-sm sm:text-base leading-relaxed ${
                            isPrayed
                              ? 'text-[var(--text-secondary)] line-through decoration-emerald-500/50'
                              : 'text-[var(--text-primary)] font-medium'
                          }`}
                        >
                          “{burden}”
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Action Strip for Prayer */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-amber-500/20">
                <p className="text-xs text-[var(--text-muted)] font-serif italic">
                  Tap any burden to check it off as you intercede before the Lord.
                </p>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/notes?prompt=${encodeURIComponent(
                      `Personal Prayer Reflections for ${entry?.dateString} (${period}) on ${activeReading.reference}:\n\n${activeReading.prayerBurdens.join('\n\n')}`
                    )}`}
                    className="touch-target px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-amber-500/40 text-xs font-bold flex items-center gap-1.5"
                  >
                    <Mic className="w-3.5 h-3.5 text-amber-500" />
                    <span>Record Voice Prayer Memo</span>
                  </Link>

                  <Link
                    href={`/chat?q=${encodeURIComponent(
                      `Let's pray together. Help me intercede deeply over these prayer burdens raised from today's scripture ${activeReading.reference}: "${activeReading.prayerBurdens.join('; ')}". Lead me in a powerful, scripture-guided prayer.`
                    )}`}
                    className="touch-target px-3.5 py-2 rounded-xl btn-sanctuary-secondary text-[var(--text-primary)] text-xs font-bold flex items-center gap-1.5"
                  >
                    <MessageCircleHeart className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span>Spiritual Reflection & Prayer</span>
                  </Link>
                </div>
              </div>
            </section>
          )}

          {/* DAILY SCRIPTURE AFFIRMATION & FAITH CONFESSION */}
          <section
            id="faith-confession"
            className="rounded-2xl border border-amber-500/35 bg-gradient-to-br from-amber-500/10 via-[var(--bg-elevated)] to-[var(--bg-secondary)] p-6 sm:p-8 space-y-6 shadow-sm anim-parchment-glide"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-500/20 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-500/20 text-amber-500 border border-amber-500/30">
                    <Sun className="w-4 h-4 text-amber-500" />
                    <span>Daily Scripture Affirmation</span>
                  </span>
                  <span className="text-xs text-[var(--text-muted)] font-mono font-bold">
                    Day {activeConfession.day} of 365
                  </span>
                </div>
                <h3 className="font-serif font-bold text-lg sm:text-xl text-[var(--text-primary)]">
                  {activeConfession.title}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void tts.speakParagraphs({
                      title: `Daily Faith Confession — ${activeConfession.title}`,
                      subtitle: activeConfession.scriptureRef,
                      sourceKind: 'dev',
                      sourceId: `confession-${activeConfession.day}`,
                      chapterIndex: 0,
                      paragraphs: [
                        `Today's Faith Confession: ${activeConfession.title}.`,
                        activeConfession.declaration,
                        `Anchored in ${activeConfession.scriptureRef}.`,
                      ],
                    });
                  }}
                  className="touch-target px-3.5 py-2 rounded-xl btn-sanctuary-gold text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Speak Aloud</span>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(
                      `*${activeConfession.title}* (Day ${activeConfession.day})\n\n"${activeConfession.declaration}"\n\n- ${activeConfession.scriptureRef}`
                    );
                    setCopiedConfession(true);
                    setTimeout(() => setCopiedConfession(false), 2500);
                  }}
                  className="touch-target px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-amber-500/40 text-xs font-semibold flex items-center gap-1.5"
                >
                  {copiedConfession ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400 font-bold">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div className="p-5 sm:p-6 rounded-xl bg-[var(--bg-primary)]/80 border border-amber-500/20 shadow-inner">
                <p className="font-serif text-base sm:text-lg sm:leading-relaxed text-[var(--text-primary)] font-medium italic">
                  “{activeConfession.declaration}”
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-muted)] font-serif">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[var(--accent-gold)]">Scripture Anchor:</span>
                  <Link
                    href={`/bible?book=${activeConfession.osisId.split('.')[0] || 'ROM'}&chapter=${activeConfession.osisId.split('.')[1] || 8}`}
                    className="underline text-[var(--text-primary)] hover:text-[var(--accent-gold)] font-mono font-bold"
                  >
                    {activeConfession.scriptureRef}
                  </Link>
                </div>
                <span className="text-[11px] text-[var(--text-secondary)]">
                  Inspiration: {activeConfession.sourceInspiration}
                </span>
              </div>
            </div>
          </section>

          {/* Companion Switch Card (Switch between Morning & Evening) */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-5 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Next in Today’s Walk
              </span>
              <p className="font-serif font-bold text-base text-[var(--text-primary)]">
                {period === 'morning'
                  ? `Evening: "${entry?.evening.verse}"`
                  : `Morning: "${entry?.morning.verse}"`}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                {period === 'morning'
                  ? entry?.evening.reference
                  : entry?.morning.reference}
              </p>
            </div>

            <button
              onClick={() => setPeriod(period === 'morning' ? 'evening' : 'morning')}
              className="touch-target px-4 py-2 rounded-xl btn-sanctuary text-white text-xs font-bold shrink-0"
            >
              {period === 'morning' ? 'Read Evening' : 'Read Morning'}
            </button>
          </div>
        </article>
      ) : (
        <div className="py-16 text-center text-sm text-[var(--text-muted)]">
          No devotional entry found for this date.
        </div>
      )}

      {/* Shareable Scripture Art Card Modal */}
      {activeReading && (
        <ScriptureCardModal
          isOpen={isCardOpen}
          onClose={() => setIsCardOpen(false)}
          verseText={activeReading.verse}
          reference={activeReading.reference}
          translation="KJV"
        />
      )}
    </div>
  );
}
