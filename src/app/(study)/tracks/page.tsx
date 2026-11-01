'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Compass,
  Search,
  Award,
  CheckCircle2,
  Circle,
  Volume2,
  BookOpen,
  ArrowLeft,
} from 'lucide-react';
import {
  GROWTH_TRACKS,
} from '@/modules/study/study-hub-data';
import {
  FAITH_CONFESSIONS_365,
  getDayOfYear,
  type DailyFaithConfession,
} from '@/modules/devotional/faith-confessions-365';
import { db } from '@/db/schema';
import { useTts } from '@/lib/use-tts';

export default function GrowthTracksPage() {
  const tts = useTts();
  const [selectedTrackId, setSelectedTrackId] = useState(GROWTH_TRACKS[0].id);
  const [completedMap, setCompletedMap] = useState<Record<string, number[]>>(
    {}
  );

  useEffect(() => {
    void (async () => {
      const records = await db.growthTracks.toArray();
      const map: Record<string, number[]> = {};
      for (const r of records) {
        map[r.trackId] = r.completedDays;
      }
      setCompletedMap(map);
    })();
  }, []);

  const activeTrack =
    GROWTH_TRACKS.find((t) => t.id === selectedTrackId) ?? GROWTH_TRACKS[0];
  const completedDays = completedMap[activeTrack.id] ?? [];

  const toggleDayCompletion = async (dayNum: number) => {
    const current = completedMap[activeTrack.id] ?? [];
    const next = current.includes(dayNum)
      ? current.filter((d) => d !== dayNum)
      : [...current, dayNum];

    setCompletedMap((prev) => ({ ...prev, [activeTrack.id]: next }));
    await db.growthTracks.put({
      trackId: activeTrack.id,
      currentDay: Math.max(1, ...next, 1),
      completedDays: next,
      startedAt: Date.now(),
      updatedAt: Date.now(),
      dirty: 1,
    });
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation across Study Hub */}
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/library"
          className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-semibold flex items-center gap-1.5 hover:border-[var(--accent-primary)] text-[var(--accent-primary)]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Classics Library</span>
        </Link>
        <Link
          href="/tracks"
          className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Compass className="w-4 h-4" />
          <span>Spiritual Growth Tracks</span>
        </Link>
        <Link
          href="/generals"
          className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-semibold flex items-center gap-1.5 hover:border-[var(--accent-primary)]"
        >
          <Award className="w-4 h-4" />
          <span>God’s Generals Explorer</span>
        </Link>
      </div>

      {/* Track Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {GROWTH_TRACKS.map((track) => {
          const doneCount = (completedMap[track.id] ?? []).length;
          const isSelected = track.id === activeTrack.id;
          return (
            <button
              key={track.id}
              onClick={() => setSelectedTrackId(track.id)}
              className={`text-start rounded-2xl border p-5 transition-all space-y-2 ${
                isSelected
                  ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] shadow-md ring-1 ring-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                  {track.durationDays}-Day Track
                </span>
                <span className="font-semibold text-[var(--text-muted)]">
                  {doneCount}/{track.days.length} Done
                </span>
              </div>
              <h2 className="font-serif font-bold text-lg">{track.title}</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {track.subtitle}
              </p>
              <p className="text-[11px] text-[var(--text-muted)] pt-1">
                Teachers: {track.featuredAuthors.join(', ')}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Track Day-by-Day Plan */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-4">
        <div>
          <h2 className="font-serif font-bold text-2xl">{activeTrack.title}</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Check off each day as you read the Scripture, listen to the linked
            book chapter, and speak the daily confession aloud.
          </p>
        </div>

        <div className="space-y-3">
          {activeTrack.days.map((d) => {
            const isDone = completedDays.includes(d.day);
            const [bOsis, chNum] = d.scriptureOsis.split('.');
            return (
              <div
                key={d.day}
                className={`rounded-xl border p-4 space-y-3 transition-colors ${
                  isDone
                    ? 'border-emerald-600/40 bg-emerald-500/5'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-primary)]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    onClick={() => void toggleDayCompletion(d.day)}
                    className="flex items-center gap-2 text-start font-serif font-bold text-base"
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-[var(--text-muted)] shrink-0" />
                    )}
                    <span>
                      Day {d.day}: {d.title}
                    </span>
                  </button>

                  <div className="flex items-center gap-2 text-xs">
                    <Link
                      href={`/bible?book=${bOsis}&chapter=${chNum}`}
                      className="px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold"
                    >
                      {d.scriptureRef}
                    </Link>
                    <Link
                      href={`/read/${d.bookId}`}
                      className="px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-semibold flex items-center gap-1"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      {d.bookTitle}
                    </Link>
                  </div>
                </div>

                <blockquote className="font-reading-serif text-sm italic bg-[var(--bg-elevated)] p-3 rounded-lg border border-[var(--border-subtle)]">
                  “{d.confession}”
                </blockquote>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                  <span>
                    <strong>Action Step:</strong> {d.actionStep}
                  </span>
                  <button
                    onClick={() =>
                      void tts.speakParagraphs({
                        title: `Day ${d.day} Confession — ${d.title}`,
                        subtitle: d.scriptureRef,
                        sourceKind: 'book',
                        sourceId: activeTrack.id,
                        chapterIndex: d.day,
                        paragraphs: [d.confession, d.actionStep],
                      })
                    }
                    className="px-3 py-1 rounded-lg bg-[var(--accent-primary)] text-white font-semibold flex items-center gap-1"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Speak Confession
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Complete 365-Day Faith Confession Deck */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif font-bold text-xl text-[var(--text-primary)]">
              365-Day Scriptural Faith Confession Deck
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Daily declarations rooted in God’s Word for health, victory, divine guidance, and abundance.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-[var(--accent-gold)]/10 text-[var(--accent-gold)] border border-[var(--accent-gold)]/30">
            Today: Day {getDayOfYear()} of 365
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FAITH_CONFESSIONS_365.slice(Math.max(0, getDayOfYear() - 3), getDayOfYear() + 7).map((card) => (
            <div
              key={card.day}
              className={`rounded-2xl border p-5 space-y-3 transition-all ${
                card.day === getDayOfYear()
                  ? 'border-[var(--accent-gold)] bg-[var(--bg-elevated)] ring-2 ring-[var(--accent-gold)]/30 shadow-md'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)]'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-wider text-[var(--accent-gold)] flex items-center gap-1.5">
                  <span>Day {card.day}</span>
                  {card.day === getDayOfYear() && (
                    <span className="px-1.5 py-0.2 rounded bg-amber-500 text-black font-extrabold text-[9px]">
                      TODAY
                    </span>
                  )}
                </span>
                <span className="text-[var(--text-muted)]">
                  {card.sourceInspiration}
                </span>
              </div>
              <h3 className="font-serif font-bold text-base text-[var(--text-primary)]">{card.title}</h3>
              <p className="font-reading-serif text-sm leading-relaxed text-[var(--text-secondary)] italic">
                “{card.declaration}”
              </p>
              <div className="pt-2 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)]">
                <span className="text-xs font-semibold text-[var(--accent-primary)] truncate">
                  📖 {card.scriptureRef}
                </span>
                <button
                  onClick={() =>
                    void tts.speakParagraphs({
                      title: `Day ${card.day} — ${card.title}`,
                      subtitle: `${card.scriptureRef} · ${card.sourceInspiration}`,
                      sourceKind: 'bible',
                      sourceId: card.osisId,
                      chapterIndex: 0,
                      paragraphs: [card.declaration],
                    })
                  }
                  className="px-3.5 py-1.5 rounded-xl btn-sanctuary-gold text-white text-xs font-bold flex items-center gap-1.5 shrink-0 shadow-xs"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Declare Aloud
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
