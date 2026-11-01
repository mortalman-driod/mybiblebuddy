'use client';

import React from 'react';
import Link from 'next/link';
import {
  Award,
  Search,
  Compass,
  BookOpen,
  Volume2,
  MapPin,
  ArrowLeft,
} from 'lucide-react';
import { GODS_GENERALS_PROFILES } from '@/modules/study/study-hub-data';
import { useTts } from '@/lib/use-tts';

export default function GodsGeneralsExplorerPage() {
  const tts = useTts();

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
          className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-semibold flex items-center gap-1.5 hover:border-[var(--accent-primary)]"
        >
          <Compass className="w-4 h-4" />
          <span>Spiritual Growth Tracks</span>
        </Link>
        <Link
          href="/generals"
          className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Award className="w-4 h-4" />
          <span>God’s Generals Explorer</span>
        </Link>
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
          <Award className="w-4 h-4" />
          <span>Revival History & Biographical Timeline</span>
        </div>
        <h1 className="font-serif font-bold text-2xl">
          God’s Generals Interactive Explorer
        </h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Explore the lives, core Scriptures, and revival lessons of the
          pioneers featured across Roberts Liardon’s 12 <em>God’s Generals</em>{' '}
          volumes and their own books in your collection.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {GODS_GENERALS_PROFILES.map((gen) => {
          const [bOsis, chNum] = gen.osisId.split('.');
          return (
            <div
              key={gen.id}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 flex flex-col justify-between space-y-4 shadow-sm"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded-full font-bold bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                    {gen.era}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                    <MapPin className="w-3.5 h-3.5" />
                    {gen.region}
                  </span>
                </div>

                <div>
                  <h2 className="font-serif font-bold text-xl">{gen.name}</h2>
                  <p className="text-xs font-semibold text-[var(--accent-primary)]">
                    {gen.title} · Key Scripture: {gen.keyScripture}
                  </p>
                </div>

                <p className="font-reading-serif text-sm leading-relaxed text-[var(--text-primary)]">
                  {gen.summary}
                </p>

                <div className="rounded-xl bg-[var(--bg-secondary)] p-3 text-xs space-y-1">
                  <p className="font-bold text-[var(--accent-primary)]">
                    Enduring Revival Lesson:
                  </p>
                  <p className="text-[var(--text-secondary)] italic">
                    “{gen.keyLesson}”
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Books in Your Collection:
                  </p>
                  <ul className="text-xs text-[var(--text-secondary)] list-disc list-inside space-y-0.5">
                    {gen.relatedBooksInWorkspace.map((bk) => (
                      <li key={bk}>{bk}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs">
                <button
                  onClick={() =>
                    void tts.speakParagraphs({
                      title: `${gen.name} (${gen.era}) — ${gen.title}`,
                      subtitle: gen.keyScripture,
                      sourceKind: 'book',
                      sourceId: gen.id,
                      chapterIndex: 0,
                      paragraphs: [gen.summary, gen.keyLesson],
                    })
                  }
                  className="px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] font-semibold flex items-center gap-1.5"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  Listen Bio
                </button>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/bible?book=${bOsis}&chapter=${chNum}`}
                    className="px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] font-semibold"
                  >
                    {gen.keyScripture}
                  </Link>
                  <Link
                    href={`/read/${gen.linkedSeedBookId}`}
                    className="px-3.5 py-1.5 rounded-xl bg-[var(--accent-primary)] text-white font-semibold flex items-center gap-1.5"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Open Book
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
