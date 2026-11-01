'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CalendarCheck,
  BookOpen,
  CheckCircle2,
  Circle,
  Award,
  Clock,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Sliders,
  Filter,
  Check,
  Play,
  RotateCcw,
  Compass,
  ArrowRight,
  Shield,
  Layers,
  Search,
} from 'lucide-react';
import {
  getBibleMonitorStats,
  switchActivePlan,
  toggleChapterRead,
  markPlanDayCompleted,
  PLAN_PRESETS,
  CANONICAL_GROUPS,
  type BibleMonitorStats,
  type BookMonitorStat,
  type PlanReadingItem,
} from '@/modules/bible/reading-plans';
import { type BibleReadingPlanId } from '@/db/schema';
import { useTts } from '@/lib/use-tts';

export default function BiblePlannerPage() {
  const tts = useTts();
  const [stats, setStats] = useState<BibleMonitorStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'today' | 'monitor' | 'plans'>('today');

  // Selected day in plan viewer (defaults to currentDay)
  const [viewDay, setViewDay] = useState<number>(1);

  // Monitor tab filters
  const [monitorFilter, setMonitorFilter] = useState<'all' | 'OT' | 'NT'>('all');
  const [searchBookQuery, setSearchBookQuery] = useState('');
  const [selectedBookForMatrix, setSelectedBookForMatrix] = useState<BookMonitorStat | null>(null);

  // Custom plan builder state
  const [customDays, setCustomDays] = useState(90);
  const [customScope, setCustomScope] = useState<'all' | 'ot' | 'nt' | 'gospels' | 'wisdom' | 'epistles'>('nt');
  const [isCreatingCustom, setIsCreatingCustom] = useState(false);

  const loadData = async () => {
    try {
      const data = await getBibleMonitorStats();
      setStats(data);
      setViewDay(data.activePlan.currentDay);
    } catch (err) {
      console.error('Failed to load Bible planner stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleToggleChapter = async (item: PlanReadingItem) => {
    await toggleChapterRead(item.bookOsis, item.chapter);
    await loadData();
  };

  const handleMarkDayAllDone = async (dayNumber: number) => {
    await markPlanDayCompleted(dayNumber);
    await loadData();
  };

  const handleSwitchPlan = async (planId: BibleReadingPlanId, days?: number, scope?: string) => {
    await switchActivePlan(planId, days, scope);
    await loadData();
    setActiveTab('today');
  };

  if (loading || !stats) {
    return (
      <div className="p-8 text-center space-y-3 max-w-xl mx-auto">
        <div className="w-10 h-10 border-3 border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-bold text-[var(--text-muted)]">
          Loading your Bible Reading Plan & Progress Monitor...
        </p>
      </div>
    );
  }

  const {
    totalRead,
    totalChapters,
    overallPercent,
    otRead,
    otTotal,
    otPercent,
    ntRead,
    ntTotal,
    ntPercent,
    books,
    activePlan,
    activePlanSchedule,
    currentStreak,
    longestStreak,
    dailyAveragePace,
    estimatedCompletionDate,
  } = stats;

  const currentViewSchedule =
    activePlanSchedule[viewDay - 1] || activePlanSchedule[0] || {
      dayNumber: 1,
      title: 'Genesis 1–3',
      readings: [],
    };

  const isViewDayDone =
    currentViewSchedule.readings.length > 0 &&
    currentViewSchedule.readings.every((r) =>
      activePlan.completedChapters.includes(r.osisId)
    );

  // Filtered books for Monitor tab
  const filteredBooks = books.filter((b) => {
    if (monitorFilter === 'OT' && b.testament !== 'OT') return false;
    if (monitorFilter === 'NT' && b.testament !== 'NT') return false;
    if (searchBookQuery.trim()) {
      const q = searchBookQuery.toLowerCase();
      return b.name.toLowerCase().includes(q) || b.osis.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Header & Breadcrumb */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)]">
              <CalendarCheck className="w-4 h-4" />
              <span>Scripture Journey & Habit Monitor</span>
            </div>
            <h1 className="font-serif font-bold text-2xl sm:text-3xl text-[var(--text-primary)]">
              Bible Reading Planner & Monitor
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              Stay immersed in the Word of God daily with structured reading schedules, canonical completion tracking, and daily fidelity in the scriptures.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/bible"
              className="touch-target px-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-xs font-bold flex items-center gap-2 transition-colors"
            >
              <BookOpen className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>Open Bible Reader</span>
            </Link>
          </div>
        </div>

        {/* 3 Metric Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          {/* Card 1: Overall Bible Completed */}
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)]">
              <span className="flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>Bible Completion</span>
              </span>
              <span className="text-sm font-mono font-bold text-[var(--text-primary)]">
                {overallPercent}%
              </span>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1">
              <div className="w-full h-2.5 rounded-full bg-[var(--border-subtle)] overflow-hidden">
                <div
                  className="h-full bg-linear-to-r from-amber-500 to-emerald-400 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(3, overallPercent))}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                <span>
                  <strong>{totalRead}</strong> of {totalChapters} chapters read
                </span>
                <span>{1189 - totalRead} remaining</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border-subtle)] text-[11px]">
              <div>
                <p className="text-[10px] text-[var(--text-muted)]">Old Testament</p>
                <p className="font-bold text-[var(--text-primary)]">
                  {otRead}/{otTotal} ({otPercent}%)
                </p>
              </div>
              <div>
                <p className="text-[10px] text-[var(--text-muted)]">New Testament</p>
                <p className="font-bold text-[var(--text-primary)]">
                  {ntRead}/{ntTotal} ({ntPercent}%)
                </p>
              </div>
            </div>
          </div>

          {/* Card 2: Daily Fidelity & Reading Pace */}
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)]">
              <span className="flex items-center gap-1.5 text-amber-500">
                <BookOpen className="w-4 h-4 text-amber-500" />
                <span>Reading Habit</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold text-[10px] border border-amber-500/20">
                {currentStreak > 0 ? `${currentStreak} Days Active` : 'Start Today'}
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="font-serif font-bold text-2xl text-[var(--text-primary)]">
                {currentStreak}
              </span>
              <span className="text-xs text-[var(--text-muted)]">
                days in Word (Consecutive: {longestStreak} days)
              </span>
            </div>

            <div className="pt-2 border-t border-[var(--border-subtle)] text-[11px] space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Daily Pace:</span>
                <span className="font-bold text-[var(--text-primary)]">
                  ~{dailyAveragePace} ch/day
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Projected Finish:</span>
                <span className="font-bold text-emerald-400">
                  {estimatedCompletionDate || 'On Track'}
                </span>
              </div>
            </div>
          </div>

          {/* Card 3: Active Plan Overview */}
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-3 flex flex-col justify-between">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-[var(--accent-gold)]">
                <span className="flex items-center gap-1.5">
                  <CalendarCheck className="w-3.5 h-3.5" />
                  <span>Active Plan</span>
                </span>
                <span className="text-[10px] text-[var(--text-muted)]">
                  Day {activePlan.currentDay} of {activePlan.targetDays}
                </span>
              </div>
              <p className="font-serif font-bold text-sm text-[var(--text-primary)] line-clamp-1">
                {activePlan.title}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {activePlan.completedDays.length} days completed · Started {activePlan.startDate}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('plans')}
              className="w-full py-2 px-3 rounded-lg border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors flex items-center justify-center gap-1.5"
            >
              <Compass className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
              <span>Switch or Customize Plan</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab('today')}
          className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all ${
            activeTab === 'today'
              ? 'btn-sanctuary text-white shadow-xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <CalendarCheck className="w-4 h-4" />
          <span>Today&apos;s Reading Schedule</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('monitor')}
          className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all ${
            activeTab === 'monitor'
              ? 'btn-sanctuary text-white shadow-xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Layers className="w-4 h-4 text-[var(--accent-primary)]" />
          <span>66-Book Canonical Monitor</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('plans')}
          className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all ${
            activeTab === 'plans'
              ? 'btn-sanctuary text-white shadow-xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Compass className="w-4 h-4 text-[var(--accent-gold)]" />
          <span>Plans Library & Builder</span>
        </button>
      </div>

      {/* 1. TODAY'S READING SCHEDULE TAB */}
      {activeTab === 'today' && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-6 shadow-xs animate-in fade-in">
          {/* Day Selector Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)]">
                  Day {currentViewSchedule.dayNumber} of {activePlan.targetDays}
                </span>
                {isViewDayDone ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold text-[10px] flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    <span>Completed</span>
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-bold text-[10px]">
                    In Progress
                  </span>
                )}
              </div>
              <h2 className="font-serif font-bold text-xl text-[var(--text-primary)]">
                {currentViewSchedule.title}
              </h2>
            </div>

            {/* Previous / Next Day Navigation */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={viewDay <= 1}
                onClick={() => setViewDay((d) => Math.max(1, d - 1))}
                className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] disabled:opacity-30"
                title="Previous Day"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setViewDay(activePlan.currentDay)}
                className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                title="Jump to Today's Planned Day"
              >
                Today (Day {activePlan.currentDay})
              </button>

              <button
                type="button"
                disabled={viewDay >= activePlan.targetDays}
                onClick={() => setViewDay((d) => Math.min(activePlan.targetDays, d + 1))}
                className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] disabled:opacity-30"
                title="Next Day"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Assigned Readings List for the day */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)]">
              <span>Chapters Assigned for this Day ({currentViewSchedule.readings.length}):</span>
              <button
                type="button"
                onClick={() => void handleMarkDayAllDone(currentViewSchedule.dayNumber)}
                className="text-[var(--accent-primary)] hover:underline flex items-center gap-1 text-xs"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mark Entire Day Complete</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {currentViewSchedule.readings.map((reading) => {
                const isRead = activePlan.completedChapters.includes(reading.osisId);
                return (
                  <div
                    key={reading.osisId}
                    className={`p-4 rounded-xl border transition-all flex flex-col justify-between space-y-3 ${
                      isRead
                        ? 'border-emerald-500/40 bg-emerald-500/10 shadow-xs'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => void handleToggleChapter(reading)}
                          className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
                            isRead
                              ? 'bg-emerald-500 text-white'
                              : 'border-2 border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-transparent'
                          }`}
                          title={isRead ? 'Mark as Unread' : 'Mark as Read'}
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </button>
                        <div>
                          <p className="font-serif font-bold text-base text-[var(--text-primary)]">
                            {reading.bookName} {reading.chapter}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {isRead ? 'Completed' : 'Pending reading'}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
                      <Link
                        href={`/bible?book=${reading.bookOsis}&chapter=${reading.chapter}`}
                        className="flex-1 py-1.5 px-3 rounded-lg btn-sanctuary-gold text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Read Now</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => {
                          void tts.speakParagraphs({
                            title: `${reading.bookName} Chapter ${reading.chapter}`,
                            subtitle: 'Scripture Reading Plan',
                            sourceKind: 'bible',
                            sourceId: reading.osisId,
                            chapterIndex: reading.chapter,
                            paragraphs: [
                              `Now listening to Holy Scripture: ${reading.bookName} chapter ${reading.chapter}.`,
                            ],
                          });
                        }}
                        className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] hover:border-[var(--accent-gold)] text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
                        title="Listen to this chapter"
                      >
                        <Play className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Day Pager & Catch-up Helper */}
          <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="text-[var(--text-muted)]">
              <span>
                Want to adjust your pace or catch up? You can switch days using the arrows or click{' '}
                <strong className="text-[var(--text-primary)]">Mark Entire Day Complete</strong>.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setViewDay(Math.min(activePlan.targetDays, viewDay + 1))}
                className="px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] flex items-center gap-1"
              >
                <span>Next Day</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. 66-BOOK CANONICAL MONITOR TAB */}
      {activeTab === 'monitor' && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-6 shadow-xs animate-in fade-in">
          <div className="border-b border-[var(--border-subtle)] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-serif font-bold text-xl text-[var(--text-primary)] flex items-center gap-2">
                <Layers className="w-5 h-5 text-[var(--accent-primary)]" />
                <span>66-Book Canonical Progress Monitor</span>
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Inspect every book of the Bible, see which chapters you have finished, and click any book to toggle chapters or jump straight to reading.
              </p>
            </div>

            {/* Filter buttons */}
            <div className="flex items-center gap-2">
              <div className="segmented-track p-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setMonitorFilter('all')}
                  className={`segmented-pill ${
                    monitorFilter === 'all' ? 'segmented-pill-active' : ''
                  }`}
                >
                  All 66
                </button>
                <button
                  type="button"
                  onClick={() => setMonitorFilter('OT')}
                  className={`segmented-pill ${
                    monitorFilter === 'OT' ? 'segmented-pill-active' : ''
                  }`}
                >
                  OT ({otRead}/929)
                </button>
                <button
                  type="button"
                  onClick={() => setMonitorFilter('NT')}
                  className={`segmented-pill ${
                    monitorFilter === 'NT' ? 'segmented-pill-active' : ''
                  }`}
                >
                  NT ({ntRead}/260)
                </button>
              </div>
            </div>
          </div>

          {/* Search Box */}
          <div className="relative max-w-sm">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchBookQuery}
              onChange={(e) => setSearchBookQuery(e.target.value)}
              placeholder="Search by book name (e.g. Genesis, Romans)..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-medium focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          {/* Books Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {filteredBooks.map((book) => {
              const isSelected = selectedBookForMatrix?.osis === book.osis;
              return (
                <div
                  key={book.osis}
                  onClick={() =>
                    setSelectedBookForMatrix(isSelected ? null : book)
                  }
                  className={`p-3 rounded-xl border cursor-pointer transition-all space-y-2 flex flex-col justify-between ${
                    isSelected
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] shadow-md ring-2 ring-[var(--accent-primary)]/20'
                      : book.isComplete
                      ? 'border-emerald-500/50 bg-emerald-500/10 hover:border-emerald-500'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)]/50 hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)]">
                      <span>{book.testament}</span>
                      {book.isComplete ? (
                        <span className="text-emerald-400 font-bold flex items-center gap-0.5">
                          <Check className="w-3 h-3" /> Done
                        </span>
                      ) : (
                        <span>{book.percent}%</span>
                      )}
                    </div>
                    <p className="font-serif font-bold text-sm text-[var(--text-primary)] truncate mt-0.5">
                      {book.name}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <div className="w-full h-1.5 rounded-full bg-[var(--border-subtle)] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          book.isComplete ? 'bg-emerald-400' : 'bg-[var(--accent-primary)]'
                        }`}
                        style={{ width: `${Math.max(book.percent, 0)}%` }}
                      />
                    </div>
                    <p className="text-[10px] text-[var(--text-muted)] flex justify-between">
                      <span>{book.readChapters.length}/{book.totalChapters} ch</span>
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Expanded Chapter Matrix for Selected Book */}
          {selectedBookForMatrix && (
            <div className="p-6 rounded-2xl border border-[var(--accent-primary)]/40 bg-[var(--bg-secondary)] space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                <div>
                  <h3 className="font-serif font-bold text-lg text-[var(--text-primary)] flex items-center gap-2">
                    <span>{selectedBookForMatrix.name} Chapters</span>
                    <span className="text-xs font-mono font-normal text-[var(--text-muted)]">
                      ({selectedBookForMatrix.readChapters.length}/{selectedBookForMatrix.totalChapters} Read)
                    </span>
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Click any chapter number below to mark it as read/unread, or jump to read it.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/bible?book=${selectedBookForMatrix.osis}&chapter=1`}
                    className="px-3 py-1.5 rounded-lg btn-sanctuary-gold text-white text-xs font-bold flex items-center gap-1.5 shadow-xs"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Read Book</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSelectedBookForMatrix(null)}
                    className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] text-xs font-bold"
                  >
                    Close
                  </button>
                </div>
              </div>

              {/* Grid of Chapter Number Badges */}
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: selectedBookForMatrix.totalChapters }, (_, i) => i + 1).map((chNum) => {
                  const isRead = selectedBookForMatrix.readChapters.includes(chNum);
                  return (
                    <div
                      key={chNum}
                      className="group relative"
                    >
                      <button
                        type="button"
                        onClick={async () => {
                          await toggleChapterRead(selectedBookForMatrix.osis, chNum);
                          await loadData();
                          // Keep local matrix updated
                          setSelectedBookForMatrix((prev) => {
                            if (!prev) return null;
                            const isNowRead = prev.readChapters.includes(chNum);
                            const updated = isNowRead
                              ? prev.readChapters.filter((c) => c !== chNum)
                              : [...prev.readChapters, chNum];
                            return {
                              ...prev,
                              readChapters: updated,
                              percent: Math.round((updated.length / prev.totalChapters) * 100),
                              isComplete: updated.length === prev.totalChapters,
                            };
                          });
                        }}
                        className={`w-10 h-10 rounded-xl font-mono text-xs font-bold flex items-center justify-center transition-all ${
                          isRead
                            ? 'bg-emerald-500 text-white shadow-xs'
                            : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]'
                        }`}
                        title={`${selectedBookForMatrix.name} ${chNum}: Click to toggle Read/Unread`}
                      >
                        {chNum}
                      </button>

                      {/* Small Quick Link To Bible */}
                      <Link
                        href={`/bible?book=${selectedBookForMatrix.osis}&chapter=${chNum}`}
                        className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[var(--accent-primary)] text-white text-[9px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        title={`Open ${selectedBookForMatrix.name} ${chNum} in Bible`}
                      >
                        ↗
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. PLANS LIBRARY & CUSTOM BUILDER TAB */}
      {activeTab === 'plans' && (
        <div className="space-y-6 animate-in fade-in">
          {/* Preset Reading Plans */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-4 shadow-xs">
            <div className="border-b border-[var(--border-subtle)] pb-4">
              <h2 className="font-serif font-bold text-xl text-[var(--text-primary)] flex items-center gap-2">
                <Compass className="w-5 h-5 text-[var(--accent-gold)]" />
                <span>Curated Bible Reading Plans</span>
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Choose a plan tailored to your spiritual season. Switching plans preserves all your previously read chapters in the Monitor!
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {PLAN_PRESETS.map((preset) => {
                const isActive = activePlan.planId === preset.id;
                return (
                  <div
                    key={preset.id}
                    className={`p-5 rounded-2xl border flex flex-col justify-between space-y-4 transition-all ${
                      isActive
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] ring-2 ring-[var(--accent-primary)]/20 shadow-sm'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)]/50'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]">
                          {preset.badge}
                        </span>
                        <span className="text-xs font-mono font-bold text-[var(--text-muted)]">
                          {preset.targetDays} Days
                        </span>
                      </div>

                      <h3 className="font-serif font-bold text-base text-[var(--text-primary)]">
                        {preset.title}
                      </h3>
                      <p className="text-[11px] font-semibold text-[var(--accent-gold)]">
                        {preset.subtitle}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                        {preset.description}
                      </p>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-[var(--border-subtle)]">
                      <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                        <span>Daily Commitment:</span>
                        <span className="font-bold text-[var(--text-primary)]">
                          ~{preset.dailyAverage} chapters/day
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleSwitchPlan(preset.id)}
                        disabled={isActive}
                        className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                          isActive
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'btn-sanctuary text-white shadow-xs'
                        }`}
                      >
                        {isActive ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Currently Active Plan</span>
                          </>
                        ) : (
                          <>
                            <Compass className="w-4 h-4" />
                            <span>Start This Plan</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Custom Plan Builder Card */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-4 shadow-xs">
            <div className="border-b border-[var(--border-subtle)] pb-4">
              <h2 className="font-serif font-bold text-xl text-[var(--text-primary)] flex items-center gap-2">
                <Sliders className="w-5 h-5 text-[var(--accent-primary)]" />
                <span>Build Your Own Custom Plan</span>
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Select your desired timeframe and section of the Bible to automatically generate a custom pace.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Left: Duration Slider */}
              <div className="space-y-3 p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[var(--text-primary)]">
                    Target Timeframe:
                  </label>
                  <span className="font-mono font-bold text-sm text-[var(--accent-primary)]">
                    {customDays} Days
                  </span>
                </div>
                <input
                  type="range"
                  min={14}
                  max={365}
                  step={7}
                  value={customDays}
                  onChange={(e) => setCustomDays(Number(e.target.value))}
                  className="w-full accent-[var(--accent-primary)]"
                />
                <div className="flex justify-between text-[10px] text-[var(--text-muted)]">
                  <span>2 Weeks (14d)</span>
                  <span>1 Month (30d)</span>
                  <span>3 Months (90d)</span>
                  <span>6 Months (180d)</span>
                  <span>1 Year (365d)</span>
                </div>
              </div>

              {/* Right: Scripture Scope Selection */}
              <div className="space-y-3 p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
                <label className="text-xs font-bold text-[var(--text-primary)] block">
                  Scripture Scope:
                </label>
                <select
                  value={customScope}
                  onChange={(e) => setCustomScope(e.target.value as any)}
                  className="w-full p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-semibold focus:outline-none focus:border-[var(--accent-primary)]"
                >
                  <option value="nt">New Testament (260 Chapters)</option>
                  <option value="all">Entire Bible (1,189 Chapters)</option>
                  <option value="ot">Old Testament (929 Chapters)</option>
                  <option value="gospels">The 4 Gospels (89 Chapters)</option>
                  <option value="wisdom">Wisdom & Poetry (181 Chapters)</option>
                  <option value="epistles">Epistles & Revelation (127 Chapters)</option>
                </select>

                <div className="text-[11px] text-[var(--text-muted)]">
                  Pace will be approximately{' '}
                  <strong className="text-[var(--text-primary)]">
                    ~
                    {customScope === 'all'
                      ? (1189 / customDays).toFixed(1)
                      : customScope === 'ot'
                      ? (929 / customDays).toFixed(1)
                      : customScope === 'nt'
                      ? (260 / customDays).toFixed(1)
                      : customScope === 'gospels'
                      ? (89 / customDays).toFixed(1)
                      : (181 / customDays).toFixed(1)}{' '}
                    chapters/day
                  </strong>
                  .
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => void handleSwitchPlan('custom', customDays, customScope)}
                className="py-3 px-6 rounded-xl btn-sanctuary-gold text-white text-xs font-bold flex items-center gap-2 shadow-xs active:scale-95 transition-all"
              >
                <CalendarCheck className="w-4 h-4" />
                <span>Create & Activate Custom Plan</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
