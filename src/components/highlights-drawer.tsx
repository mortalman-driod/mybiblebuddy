'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  X,
  Bookmark,
  Share2,
  Copy,
  Trash2,
  ExternalLink,
  Search,
  Check,
  Palette,
  BookOpen,
} from 'lucide-react';
import { db, type Highlight, type HighlightColor } from '@/db/schema';
import { formatOsisReference } from '@/modules/bible/osis';

interface HighlightsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCardGenerator?: (verseText: string, reference: string, translation?: string) => void;
  onNavigateToVerse?: (bookOsis: string, chapter: number, verseNum?: number) => void;
}

const COLOR_CONFIG: Record<
  HighlightColor,
  { label: string; meaning: string; bgClass: string; textClass: string; dotClass: string }
> = {
  gold: {
    label: 'Gold',
    meaning: 'Revelation & Glory',
    bgClass: 'bg-amber-500/15 border-amber-500/30',
    textClass: 'text-amber-800 dark:text-amber-300',
    dotClass: 'bg-amber-400',
  },
  green: {
    label: 'Green',
    meaning: 'Faith & Life',
    bgClass: 'bg-emerald-500/15 border-emerald-500/30',
    textClass: 'text-emerald-800 dark:text-emerald-300',
    dotClass: 'bg-emerald-400',
  },
  blue: {
    label: 'Blue',
    meaning: 'Peace & Comfort',
    bgClass: 'bg-sky-500/15 border-sky-500/30',
    textClass: 'text-sky-800 dark:text-sky-300',
    dotClass: 'bg-sky-400',
  },
  rose: {
    label: 'Rose',
    meaning: 'Love & Grace',
    bgClass: 'bg-rose-500/15 border-rose-500/30',
    textClass: 'text-rose-800 dark:text-rose-300',
    dotClass: 'bg-rose-400',
  },
  purple: {
    label: 'Purple',
    meaning: 'Wisdom & Prayer',
    bgClass: 'bg-purple-500/15 border-purple-500/30',
    textClass: 'text-purple-800 dark:text-purple-300',
    dotClass: 'bg-purple-400',
  },
};

export function HighlightsDrawer({
  isOpen,
  onClose,
  onOpenCardGenerator,
  onNavigateToVerse,
}: HighlightsDrawerProps) {
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterColor, setFilterColor] = useState<HighlightColor | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchHighlights = async () => {
    setLoading(true);
    try {
      const all = await db.highlights
        .filter((h) => !h.deletedAt && h.anchor.type === 'bible')
        .reverse()
        .sortBy('updatedAt');
      setHighlights(all);
    } catch {
      setHighlights([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      void fetchHighlights();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDelete = async (id: string) => {
    await db.highlights.delete(id);
    setHighlights((prev) => prev.filter((h) => h.id !== id));
  };

  const getHighlightRef = (h: Highlight): string => {
    if (h.verseRef) return h.verseRef;
    if (h.anchor.type === 'bible') return formatOsisReference(h.anchor.start);
    return 'Saved Scripture';
  };

  const parseOsisCoordinates = (h: Highlight) => {
    if (h.anchor.type === 'bible') {
      const parts = h.anchor.start.split('.');
      const bookOsis = parts[0] || 'GEN';
      const chapter = parseInt(parts[1] || '1', 10);
      const verseNum = parts[2] ? parseInt(parts[2], 10) : undefined;
      return { bookOsis, chapter, verseNum };
    }
    return { bookOsis: 'GEN', chapter: 1, verseNum: undefined };
  };

  const handleCopy = async (h: Highlight) => {
    const ref = getHighlightRef(h);
    const text = h.verseText
      ? `"${h.verseText}" — ${ref} (${h.translation ?? 'KJV'})`
      : ref;
    await navigator.clipboard.writeText(text);
    setCopiedId(h.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredHighlights = highlights.filter((h) => {
    if (filterColor !== 'all' && h.color !== filterColor) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const ref = getHighlightRef(h).toLowerCase();
    const text = (h.verseText ?? '').toLowerCase();
    return ref.includes(q) || text.includes(q);
  });

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      {/* Click outside to close */}
      <div className="flex-1" onClick={onClose} />

      {/* Slide-over panel */}
      <div className="w-full max-w-lg bg-[var(--bg-elevated)] border-s border-[var(--border-subtle)] shadow-2xl flex flex-col h-full animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="p-5 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500">
              <Bookmark className="w-5 h-5 fill-current" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-lg text-[var(--text-primary)]">
                Highlights Journal
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                {highlights.length} scripture passage{highlights.length === 1 ? '' : 's'} preserved
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
            aria-label="Close highlights journal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search bar & Color filter pills */}
        <div className="p-4 border-b border-[var(--border-subtle)] space-y-3 bg-[var(--bg-primary)]/40">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search preserved scriptures or notes..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
            <button
              onClick={() => setFilterColor('all')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 ${
                filterColor === 'all'
                  ? 'btn-sanctuary-gold text-white shadow-xs'
                  : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
              }`}
            >
              All ({highlights.length})
            </button>
            {(Object.keys(COLOR_CONFIG) as HighlightColor[]).map((c) => {
              const cfg = COLOR_CONFIG[c];
              const count = highlights.filter((h) => h.color === c).length;
              return (
                <button
                  key={c}
                  onClick={() => setFilterColor(c)}
                  className={`px-2.5 py-1.5 rounded-xl font-semibold flex items-center gap-1.5 transition-all shrink-0 text-xs ${
                    filterColor === c
                      ? 'border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                      : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${cfg.dotClass}`} />
                  <span>{cfg.label}</span>
                  <span className="text-[10px] text-[var(--text-muted)]">({count})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Highlight List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-48 text-[var(--text-muted)] text-sm space-y-2">
              <div className="w-6 h-6 border-2 border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin" />
              <span>Retrieving saved highlights...</span>
            </div>
          ) : filteredHighlights.length === 0 ? (
            <div className="text-center py-16 px-4 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[var(--bg-secondary)] text-[var(--text-muted)] flex items-center justify-center mx-auto">
                <Bookmark className="w-6 h-6 opacity-40" />
              </div>
              <p className="font-serif text-base text-[var(--text-primary)]">
                {highlights.length === 0
                  ? 'No highlighted verses yet'
                  : 'No scriptures match this filter'}
              </p>
              <p className="text-xs text-[var(--text-muted)] max-w-xs mx-auto">
                {highlights.length === 0
                  ? 'Tap any verse while reading the Bible and select a color to preserve sacred revelations here.'
                  : 'Try selecting a different color tab or clearing your search term.'}
              </p>
            </div>
          ) : (
            filteredHighlights.map((h) => {
              const cfg = COLOR_CONFIG[h.color] || COLOR_CONFIG.gold;
              const refLabel = getHighlightRef(h);
              const { bookOsis, chapter, verseNum } = parseOsisCoordinates(h);

              return (
                <div
                  key={h.id}
                  className={`p-4 rounded-2xl border transition-all space-y-2.5 ${cfg.bgClass}`}
                >
                  {/* Top row: Reference + Color badge + Timestamp */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-serif font-bold text-sm text-[var(--text-primary)]">
                        {refLabel}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${cfg.bgClass} ${cfg.textClass}`}
                      >
                        {cfg.meaning}
                      </span>
                      {h.translation && (
                        <span className="text-[10px] uppercase font-bold text-[var(--text-muted)]">
                          {h.translation}
                        </span>
                      )}
                    </div>

                    <span className="text-[10px] text-[var(--text-muted)]">
                      {new Date(h.updatedAt).toLocaleDateString([], {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>

                  {/* Verse Text */}
                  {h.verseText ? (
                    <p className="font-reading-serif text-sm leading-relaxed text-[var(--text-primary)] italic">
                      &ldquo;{h.verseText}&rdquo;
                    </p>
                  ) : (
                    <p className="text-xs text-[var(--text-muted)] italic">
                      Preserved scripture reference ({refLabel})
                    </p>
                  )}

                  {/* Action Bar */}
                  <div className="pt-2 border-t border-[var(--border-subtle)]/60 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      {onNavigateToVerse ? (
                        <button
                          onClick={() => {
                            onNavigateToVerse(bookOsis, chapter, verseNum);
                            onClose();
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 transition-colors"
                        >
                          <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                          <span>Read Chapter</span>
                        </button>
                      ) : (
                        <Link
                          href={`/bible?book=${bookOsis}&chapter=${chapter}`}
                          onClick={onClose}
                          className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 transition-colors"
                        >
                          <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                          <span>Read Chapter</span>
                        </Link>
                      )}

                      {onOpenCardGenerator && h.verseText && (
                        <button
                          onClick={() => {
                            onOpenCardGenerator(h.verseText!, refLabel, h.translation || 'KJV');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-200 font-semibold flex items-center gap-1 transition-colors"
                          title="Generate high-resolution Scripture Card"
                        >
                          <Palette className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                          <span>Scripture Card</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => void handleCopy(h)}
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
                        title="Copy verse"
                        aria-label="Copy verse"
                      >
                        {copiedId === h.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        onClick={() => void handleDelete(h.id)}
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                        title="Remove highlight"
                        aria-label="Remove highlight"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
