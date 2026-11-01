'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Headphones,
  Volume2,
  ArrowRight,
  CheckCircle2,
  Sun,
  Moon,
  Library,
  MessageCircleHeart,
  Play,
  Pause,
  CalendarCheck,
  Palette,
  FileText,
  Flame,
} from 'lucide-react';
import {
  getDevotionalForDate,
  getRecommendedPeriod,
  type DailyDevotionalEntry,
} from '@/modules/devotional/devotional-engine';
import {
  FAITH_CONFESSIONS_365,
  getDayOfYear,
} from '@/modules/devotional/faith-confessions-365';
import {
  db,
  getOrCreateSettings,
  type ReadingProgress,
  type UserOnboardingProfile,
  type BibleHabitState,
} from '@/db/schema';
import { resolveBookId } from '@/modules/library/catalog-159';
import {
  getTodayBibleHabitPlan,
  markTodayBibleHabitCompleted,
} from '@/modules/ai-chat/selah-ai-engine';
import { useTts } from '@/lib/use-tts';
import { useMeditationPlayer } from '@/lib/use-meditation-player';
import { ScriptureCardModal } from '@/components/scripture-card-modal';

function getGreeting(name?: string | null): string {
  const hour = new Date().getHours();
  let timeStr = 'Good morning';
  if (hour >= 12 && hour < 17) timeStr = 'Good afternoon';
  else if (hour >= 17) timeStr = 'Good evening';

  const firstName = name ? name.split(' ')[0] : 'Friend';
  return `${timeStr}, ${firstName}`;
}

export default function HomePage() {
  const tts = useTts();
  const player = useMeditationPlayer();

  const [userName, setUserName] = useState<string | null>(null);
  const [onboarding, setOnboarding] = useState<UserOnboardingProfile | null>(null);
  const [devotional, setDevotional] = useState<DailyDevotionalEntry | null>(null);
  const [period, setPeriod] = useState<'morning' | 'evening'>('morning');
  const [bibleHabit, setBibleHabit] = useState<BibleHabitState>({
    currentStreak: 1,
    longestStreak: 1,
    completedDates: [],
    totalChaptersRead: 1,
  });
  const [recentProgress, setRecentProgress] = useState<ReadingProgress[]>([]);
  const [isCardOpen, setIsCardOpen] = useState(false);

  useEffect(() => {
    const now = new Date();
    setPeriod(getRecommendedPeriod(now));
    void getDevotionalForDate(now).then((d) => {
      if (d) setDevotional(d);
    });

    void (async () => {
      const [settings, prog, allReadCount] = await Promise.all([
        getOrCreateSettings(),
        db.progress
          .orderBy('updatedAt')
          .reverse()
          .limit(1)
          .toArray()
          .catch(() => []),
        db.bibleChaptersRead.count().catch(() => 0),
      ]);

      const userProfile =
        settings.onboardingProfile ?? settings.googleUser?.onboarding ?? null;
      if (userProfile) {
        setOnboarding(userProfile);
      }
      if (settings.googleUser?.name) {
        setUserName(settings.googleUser.name);
      }
      if (settings.bibleHabit) {
        setBibleHabit({
          ...settings.bibleHabit,
          totalChaptersRead: Math.max(allReadCount, settings.bibleHabit.totalChaptersRead || 0),
        });
      } else if (allReadCount > 0) {
        setBibleHabit((prev) => ({
          ...prev,
          totalChaptersRead: allReadCount,
        }));
      }
      setRecentProgress(prog);
    })();
  }, []);

  const todayPlan = useMemo(
    () => getTodayBibleHabitPlan(onboarding),
    [onboarding]
  );
  const todayPlanRef = `${todayPlan.bookName} ${todayPlan.chapter}`;

  const todayIso = new Date().toISOString().slice(0, 10);
  const completedToday =
    bibleHabit.lastCompletedDate === todayIso ||
    bibleHabit.completedDates.includes(todayIso);

  const handleCompleteTodayHabit = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next = await markTodayBibleHabitCompleted(todayPlan);
    setBibleHabit(next);
  };

  const confessionIndex = getDayOfYear() - 1;
  const activeConfession =
    FAITH_CONFESSIONS_365[confessionIndex % FAITH_CONFESSIONS_365.length] ||
    FAITH_CONFESSIONS_365[0];

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  const activeReading = devotional
    ? period === 'morning'
      ? devotional.morning
      : devotional.evening
    : null;

  const speakDevotional = () => {
    if (!devotional || !activeReading) return;
    const speech = [
      `${devotional.dateString}. ${period} reading.`,
      `Scripture: ${activeReading.reference}. ${activeReading.verse}`,
      `Inspiration: ${activeReading.text}`,
      ...(activeReading.prayerBurdens && activeReading.prayerBurdens.length > 0
        ? [`Prayer burden: ${activeReading.prayerBurdens[0]}`]
        : []),
    ];

    void tts.speakParagraphs({
      title: `Devotional — ${activeReading.reference} (${period})`,
      subtitle: devotional.dateString,
      sourceKind: 'dev',
      sourceId: devotional.id,
      chapterIndex: period === 'morning' ? 0 : 1,
      paragraphs: speech,
    });
  };

  const speakConfession = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    void tts.speakParagraphs({
      title: `Day ${activeConfession.day} Confession — ${activeConfession.title}`,
      subtitle: activeConfession.scriptureRef,
      sourceKind: 'bible',
      sourceId: activeConfession.osisId,
      chapterIndex: 0,
      paragraphs: [activeConfession.declaration],
    });
  };

  const resumeTarget = useMemo(() => {
    if (recentProgress.length === 0) return null;
    const item = recentProgress[0];
    if (item.key.startsWith('book:')) {
      const bId = resolveBookId(item.key.replace('book:', ''));
      return {
        url: `/read/${bId}`,
        title: item.title,
        subtitle: item.subtitle || 'Book reading in progress',
      };
    }
    return null;
  }, [recentProgress]);

  const currentTrack = player.playlist[player.currentTrackIdx];

  return (
    <div className="max-w-4xl mx-auto space-y-7 py-2 sm:py-4">
      {/* 1. Serene Greeting Header */}
      <header className="space-y-1">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
          {formattedDate} · Daily Walk
        </p>
        <h1 className="font-serif font-bold text-2xl sm:text-3xl text-[var(--text-primary)] tracking-tight">
          {getGreeting(userName)}
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Be still and know that He is God. Here is your daily spiritual focus for today.
        </p>
      </header>

      {/* Active Bible Habit & Streak Status Bar */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs font-bold">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 shrink-0">
              <Flame className="w-4 h-4 fill-amber-500/30" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-medium">Daily Streak</p>
              <p className="text-xs font-bold text-[var(--text-primary)]">
                {bibleHabit.currentStreak} {bibleHabit.currentStreak === 1 ? 'Day' : 'Days'} Active
              </p>
            </div>
          </div>

          <div className="h-6 w-px bg-[var(--border-subtle)] hidden sm:block" />

          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500 shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-medium">Bible Chapters Read</p>
              <p className="text-xs font-bold text-[var(--text-primary)]">
                {bibleHabit.totalChaptersRead} of 1,189 Chapters
              </p>
            </div>
          </div>

          <div className="h-6 w-px bg-[var(--border-subtle)] hidden sm:block" />

          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${
              completedToday
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-500'
                : 'bg-amber-500/15 border-amber-500/30 text-amber-500'
            }`}>
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-medium">Today&apos;s Reading</p>
              <p className="text-xs font-bold text-[var(--text-primary)]">
                {completedToday ? 'Completed for Today' : todayPlanRef}
              </p>
            </div>
          </div>
        </div>

        <Link
          href="/bible/planner"
          className="touch-target px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-gold)] text-xs font-bold text-[var(--accent-gold)] flex items-center gap-1.5 transition-colors shadow-2xs ms-auto sm:ms-0"
        >
          <CalendarCheck className="w-3.5 h-3.5" />
          <span>Bible Planner & 66-Book Progress →</span>
        </Link>
      </div>

      {/* 2. Hero Focal Point: Today's Scripture & Devotional */}
      {devotional && activeReading && (
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-6 shadow-sm anim-parchment-glide">
          {/* Header & Morning/Evening Switcher */}
          <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)] anim-sanctuary-breathe" />
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                Daily Devotional · C. H. Spurgeon
              </span>
            </div>

            <div className="segmented-track">
              <button
                type="button"
                onClick={() => setPeriod('morning')}
                className={`segmented-pill tactile-pill ${
                  period === 'morning' ? 'segmented-pill-active' : ''
                }`}
                title="Morning Devotional"
              >
                <Sun className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Morning</span>
              </button>
              <button
                type="button"
                onClick={() => setPeriod('evening')}
                className={`segmented-pill tactile-pill ${
                  period === 'evening' ? 'segmented-pill-active' : ''
                }`}
                title="Evening Devotional"
              >
                <Moon className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                <span>Evening</span>
              </button>
            </div>
          </div>

          {/* Scripture Verse Foundation */}
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
              {activeReading.reference}
            </p>
            <blockquote className="font-serif text-xl sm:text-2xl text-[var(--text-primary)] italic leading-relaxed">
              “{activeReading.verse}”
            </blockquote>
          </div>

          {/* Inspiration Snippet */}
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] font-serif leading-relaxed line-clamp-3">
            {activeReading.text}
          </p>

          {/* Actions: Listen aloud, Scripture Card, or Open full devotional */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={speakDevotional}
                className="touch-target px-4 py-2 rounded-xl btn-sanctuary-secondary text-xs font-bold flex items-center gap-2 text-[var(--text-primary)] tactile-press"
              >
                <Volume2 className="w-4 h-4 text-[var(--accent-primary)]" />
                <span>Listen & Pray Aloud</span>
              </button>

              <button
                type="button"
                onClick={() => setIsCardOpen(true)}
                className="touch-target px-3 py-2 rounded-xl border border-amber-600/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-900 dark:text-amber-200 text-xs font-bold flex items-center gap-1.5 transition-colors tactile-press"
                title="Generate high-resolution Scripture Card"
              >
                <Palette className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Scripture Card</span>
              </button>
            </div>

            <Link
              href={`/devotional?period=${period}`}
              className="touch-target px-5 py-2 rounded-xl btn-sanctuary-gold text-xs font-bold flex items-center gap-1.5 tactile-press"
            >
              <span>Read Inspiration & Prayer Burdens</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      )}

      {/* 3. Daily Spiritual Rhythm (3 Direct Cards) */}
      <section className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] px-1">
          Daily Spiritual Rhythm
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Today's Assigned Chapter */}
          <Link
            href={`/bible?book=${todayPlan.bookOsis}&chapter=${todayPlan.chapter}`}
            className="group rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 flex flex-col justify-between space-y-4 hover:border-[var(--accent-primary)] transition-all shadow-xs tactile-card anim-parchment-glide anim-stagger-1"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
                  <BookOpen className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-200 border border-amber-500/25 flex items-center gap-1">
                  <BookOpen className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                  <span>Daily Word</span>
                </span>
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)] font-medium">
                  Today&apos;s Bible Chapter
                </p>
                <h3 className="font-serif font-bold text-base text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                  {todayPlanRef}
                </h3>
              </div>
              <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                {todayPlan.theme} · {todayPlan.encouragement}
              </p>
            </div>

            <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--accent-primary)]">
                Read Chapter →
              </span>
              <div className="flex items-center gap-1.5">
                <Link
                  href="/bible/planner"
                  onClick={(e) => e.stopPropagation()}
                  className="px-2 py-1 rounded-lg text-[10px] font-bold bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--accent-gold)] flex items-center gap-1 transition-colors"
                  title="Open Bible Reading Planner & Monitor"
                >
                  <CalendarCheck className="w-3 h-3 text-[var(--accent-gold)]" />
                  <span>Planner</span>
                </Link>
                <button
                  type="button"
                  onClick={handleCompleteTodayHabit}
                  className={`touch-target px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all ${
                    completedToday
                      ? 'bg-emerald-600/20 text-emerald-700 dark:text-emerald-300 border border-emerald-600/30'
                      : 'bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
                  }`}
                  title="Mark Today's Chapter Complete"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{completedToday ? 'Done' : 'Mark Done'}</span>
                </button>
              </div>
            </div>
          </Link>

          {/* Card 2: Today's Faith Confession */}
          <Link
            href="/devotional#faith-confession"
            className="group rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 flex flex-col justify-between space-y-4 hover:border-[var(--accent-primary)] transition-all shadow-xs tactile-card anim-parchment-glide anim-stagger-2"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-xl bg-amber-600/15 text-amber-700 dark:text-amber-300 flex items-center justify-center">
                  <Sun className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-600/15 text-amber-800 dark:text-amber-300 border border-amber-600/20">
                  Day {activeConfession.day} of 365
                </span>
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)] font-medium">
                  Daily Scripture Affirmation & Confession
                </p>
                <h3 className="font-serif font-bold text-base text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                  {activeConfession.title}
                </h3>
              </div>
              <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--text-secondary)] font-serif italic">
                “{activeConfession.declaration}”
              </p>
            </div>

            <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--accent-primary)]">
                Read Full Affirmation →
              </span>
              <button
                type="button"
                onClick={speakConfession}
                className="touch-target px-2.5 py-1 rounded-lg bg-[var(--bg-secondary)] hover:bg-[var(--accent-soft)] text-[10px] font-bold text-[var(--accent-primary)] flex items-center gap-1 border border-[var(--border-subtle)] tactile-press"
                title="Speak Confession Aloud"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Speak</span>
              </button>
            </div>
          </Link>

          {/* Card 3: Sanctuary Soaking & Worship */}
          <Link
            href="/meditate"
            className="group rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 flex flex-col justify-between space-y-4 hover:border-[var(--accent-primary)] transition-all shadow-xs tactile-card anim-parchment-glide anim-stagger-3"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Headphones className="w-4 h-4" />
                </div>
                {player.isPlaying && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-600/25 anim-sanctuary-breathe">
                    Playing Live
                  </span>
                )}
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)] font-medium">
                  Sanctuary Soaking
                </p>
                <h3 className="font-serif font-bold text-base text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors truncate">
                  {currentTrack ? currentTrack.title : 'Peaceful Worship'}
                </h3>
              </div>
              <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                Curated instrumental soaking & YouTube worship streams that play across all pages.
              </p>
            </div>

            <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--accent-primary)]">
                Open Sanctuary →
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  player.togglePlay();
                }}
                className="touch-target w-7 h-7 rounded-full btn-sanctuary-gold flex items-center justify-center text-xs tactile-press"
                title={player.isPlaying ? 'Pause' : 'Play Music'}
              >
                {player.isPlaying ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5 ms-0.5" />
                )}
              </button>
            </div>
          </Link>
        </div>
      </section>

      {/* 4. Subtle "Pick Up Where You Left Off" Bar */}
      {resumeTarget && (
        <Link
          href={resumeTarget.url}
          className="flex items-center justify-between p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/90 hover:border-[var(--accent-primary)] transition-all shadow-xs group"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--accent-primary)] shrink-0 shadow-xs">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Continue Reading
              </p>
              <p className="text-xs font-bold text-[var(--text-primary)] truncate group-hover:text-[var(--accent-primary)] transition-colors">
                {resumeTarget.title}
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-[var(--accent-primary)] flex items-center gap-1 shrink-0 ps-3">
            <span>Resume</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>
      )}

      {/* 5. Minimal Direct Launchpad */}
      <section className="pt-2">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <Link
            href="/bible"
            className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] flex items-center gap-3 transition-all group"
          >
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] truncate">
                Holy Bible
              </p>
              <p className="text-[10px] text-[var(--text-muted)]">6 Translations</p>
            </div>
          </Link>

          <Link
            href="/devotional"
            className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] flex items-center gap-3 transition-all group"
          >
            <div className="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0">
              <Sun className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] truncate">
                Devotional
              </p>
              <p className="text-[10px] text-[var(--text-muted)]">365 Days M&E</p>
            </div>
          </Link>

          <Link
            href="/library"
            className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] flex items-center gap-3 transition-all group"
          >
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
              <Library className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] truncate">
                Classics
              </p>
              <p className="text-[10px] text-[var(--text-muted)]">157 Volumes</p>
            </div>
          </Link>

          <Link
            href="/notes"
            className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] flex items-center gap-3 transition-all group"
          >
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] truncate">
                Journal
              </p>
              <p className="text-[10px] text-[var(--text-muted)]">Voice & Revelations</p>
            </div>
          </Link>

          <Link
            href="/meditate"
            className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] flex items-center gap-3 transition-all group"
          >
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-[var(--accent-primary)] flex items-center justify-center shrink-0">
              <Headphones className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] truncate">
                Sanctuary
              </p>
              <p className="text-[10px] text-[var(--text-muted)]">Soaking & Worship</p>
            </div>
          </Link>

          <Link
            href="/chat"
            className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] flex items-center gap-3 transition-all group"
          >
            <div className="w-8 h-8 rounded-xl bg-rose-900/15 text-[var(--accent-rose)] flex items-center justify-center shrink-0">
              <MessageCircleHeart className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] truncate">
                Scripture Companion
              </p>
              <p className="text-[10px] text-[var(--text-muted)]">Fellowship & Prayer</p>
            </div>
          </Link>
        </div>
      </section>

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
