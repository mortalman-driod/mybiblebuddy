import React from 'react';
import Link from 'next/link';
import { WifiOff, BookOpen, Library, Headphones } from 'lucide-react';

export default function OfflineFallbackPage() {
  return (
    <div className="max-w-lg mx-auto my-12 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-8 text-center space-y-5 shadow-sm">
      <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center">
        <WifiOff className="w-7 h-7" />
      </div>

      <h1 className="font-serif font-bold text-2xl">
        You Are in Offline Sanctuary Mode
      </h1>
      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
        Your internet connection is offline, but your Bible translations,
        imported books, Reverse Scripture Concordance, procedural meditation
        soundscapes, notes, and device TTS work 100% offline.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 text-xs font-semibold">
        <Link
          href="/bible"
          className="touch-target p-3 rounded-xl bg-[var(--accent-primary)] text-white flex items-center justify-center gap-1.5"
        >
          <BookOpen className="w-4 h-4" />
          Open Bible
        </Link>
        <Link
          href="/library"
          className="touch-target p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center justify-center gap-1.5"
        >
          <Library className="w-4 h-4" />
          Open Library
        </Link>
        <Link
          href="/meditate"
          className="touch-target p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center justify-center gap-1.5"
        >
          <Headphones className="w-4 h-4" />
          Meditate
        </Link>
      </div>
    </div>
  );
}
