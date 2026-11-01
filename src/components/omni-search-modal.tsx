'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  X,
  BookOpen,
  Library,
  Sun,
  Bookmark,
  FileText,
  ArrowRight,
  Clock,
  Compass,
  Command,
} from 'lucide-react';
import { BIBLE_BOOKS, parseBibleReference, formatOsisReference } from '@/modules/bible/osis';
import { ensureSeedLibraryIndexed } from '@/modules/library/catalog-159';
import { loadAllDevotionals, type DailyDevotionalEntry } from '@/modules/devotional/devotional-engine';
import { db, type Book, type Highlight, type Note } from '@/db/schema';

interface OmniSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type SearchCategory = 'all' | 'bible' | 'books' | 'devotional' | 'user';

interface SearchResultItem {
  id: string;
  category: 'bible' | 'books' | 'devotional' | 'user';
  title: string;
  subtitle: string;
  badge: string;
  url: string;
}

const POPULAR_SUGGESTIONS = [
  { label: 'Romans 8', desc: 'Life in the Spirit & No Condemnation', url: '/bible?book=ROM&chapter=8' },
  { label: 'Hebrews 11', desc: 'The Hall of Faith', url: '/bible?book=HEB&chapter=11' },
  { label: 'Psalm 23', desc: 'The Lord is My Shepherd', url: '/bible?book=PSA&chapter=23' },
  { label: 'Andrew Murray', desc: 'Classics on Humility & Abiding in Christ', url: '/library' },
  { label: 'Spurgeon Today', desc: 'Daily Morning & Evening Devotional', url: '/devotional' },
  { label: 'Bible Planner', desc: 'Track your yearly scripture habit', url: '/bible/planner' },
];

export function OmniSearchModal({ isOpen, onClose }: OmniSearchModalProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<SearchCategory>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Cached datasets
  const [catalogBooks, setCatalogBooks] = useState<Book[]>([]);
  const [devotionals, setDevotionals] = useState<DailyDevotionalEntry[]>([]);
  const [userHighlights, setUserHighlights] = useState<Highlight[]>([]);
  const [userNotes, setUserNotes] = useState<Note[]>([]);

  // Load datasets once on mount
  useEffect(() => {
    void (async () => {
      try {
        const [books, devs] = await Promise.all([
          ensureSeedLibraryIndexed(),
          loadAllDevotionals(),
        ]);
        setCatalogBooks(books);
        setDevotionals(devs);
      } catch {
        // graceful fallback
      }
    })();
  }, []);

  // Refresh user highlights & notes when opened
  useEffect(() => {
    if (isOpen) {
      void (async () => {
        try {
          const [hls, nts] = await Promise.all([
            db.highlights.filter((h) => !h.deletedAt).toArray(),
            db.notes.filter((n) => !n.deletedAt).toArray(),
          ]);
          setUserHighlights(hls);
          setUserNotes(nts);
        } catch {
          // fallback
        }
      })();

      // Auto-focus input
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    } else {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Compute search results
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const items: SearchResultItem[] = [];

    // 1. Check direct Bible reference parse (e.g. "John 3:16", "Gal 5:16", "Rom 8")
    const parsedRef = parseBibleReference(query.trim());
    if (parsedRef) {
      const bookObj = BIBLE_BOOKS.find((b) => b.osis === parsedRef.bookOsis);
      const bookName = bookObj?.name || parsedRef.bookOsis;
      items.push({
        id: `bible-jump-${parsedRef.bookOsis}-${parsedRef.chapter}`,
        category: 'bible',
        title: `${bookName} ${parsedRef.chapter}${parsedRef.verseStart ? `:${parsedRef.verseStart}` : ''}`,
        subtitle: `Jump directly to Scripture passage in Holy Bible`,
        badge: 'Scripture Verse',
        url: `/bible?book=${parsedRef.bookOsis}&chapter=${parsedRef.chapter}`,
      });
    }

    // 2. Search Bible Books (66 books)
    for (const b of BIBLE_BOOKS) {
      if (b.name.toLowerCase().includes(q) || b.osis.toLowerCase() === q) {
        items.push({
          id: `bible-book-${b.osis}`,
          category: 'bible',
          title: `${b.name} (${b.testament} Testament)`,
          subtitle: `${b.chapters} Chapters · Read & Listen in Holy Bible`,
          badge: 'Bible Book',
          url: `/bible?book=${b.osis}&chapter=1`,
        });
      }
    }

    // 3. Search 159 Christian Classics
    for (const bk of catalogBooks) {
      const titleMatch = (bk.title || '').toLowerCase().includes(q);
      const authorMatch = (bk.author || '').toLowerCase().includes(q);
      const categoryMatch = (bk.category || '').toLowerCase().includes(q);

      if (titleMatch || authorMatch || categoryMatch) {
        items.push({
          id: `book-${bk.id}`,
          category: 'books',
          title: bk.title,
          subtitle: `${bk.author ? `by ${bk.author} · ` : ''}${bk.chapterCount || 1} Chapters · ${bk.category || 'Christian Classic'}`,
          badge: '159 Classics',
          url: `/read/${bk.id}`,
        });
      }
    }

    // 4. Search 365 Spurgeon Devotionals
    for (const dev of devotionals) {
      const morningRef = dev.morning.reference.toLowerCase();
      const eveningRef = dev.evening.reference.toLowerCase();
      const morningVerse = dev.morning.verse.toLowerCase();
      const eveningVerse = dev.evening.verse.toLowerCase();
      const dateStr = dev.dateString.toLowerCase();

      if (
        morningRef.includes(q) ||
        morningVerse.includes(q) ||
        dateStr.includes(q)
      ) {
        items.push({
          id: `dev-morning-${dev.id}`,
          category: 'devotional',
          title: `${dev.dateString} · Morning Devotional`,
          subtitle: `${dev.morning.reference}: "${dev.morning.verse.slice(0, 90)}..."`,
          badge: 'Devotional',
          url: `/devotional?date=${dev.dateString}&period=morning`,
        });
      }

      if (
        eveningRef.includes(q) ||
        eveningVerse.includes(q)
      ) {
        items.push({
          id: `dev-evening-${dev.id}`,
          category: 'devotional',
          title: `${dev.dateString} · Evening Devotional`,
          subtitle: `${dev.evening.reference}: "${dev.evening.verse.slice(0, 90)}..."`,
          badge: 'Devotional',
          url: `/devotional?date=${dev.dateString}&period=evening`,
        });
      }
    }

    // 5. Search User Highlights & Personal Notes
    for (const hl of userHighlights) {
      let refStr = hl.verseRef || '';
      let targetUrl = '/bible';
      if (hl.anchor.type === 'bible') {
        if (!refStr) refStr = formatOsisReference(hl.anchor.start);
        const parts = hl.anchor.start.split('.');
        targetUrl = `/bible?book=${parts[0]}&chapter=${parts[1] || 1}`;
      }
      const ref = refStr.toLowerCase();
      const text = (hl.verseText || '').toLowerCase();
      if (ref.includes(q) || text.includes(q)) {
        items.push({
          id: `user-hl-${hl.id}`,
          category: 'user',
          title: `Highlighted: ${refStr || 'Saved Scripture'}`,
          subtitle: hl.verseText ? `"${hl.verseText.slice(0, 90)}..."` : 'Saved highlight in your journal',
          badge: `Highlight (${hl.color})`,
          url: targetUrl,
        });
      }
    }

    for (const note of userNotes) {
      const titleMatch = (note.title || '').toLowerCase().includes(q);
      const bodyMatch = (note.body || '').toLowerCase().includes(q);
      if (titleMatch || bodyMatch) {
        let targetUrl = '/notes';
        const firstAnchor = note.anchors[0];
        if (firstAnchor && firstAnchor.type === 'bible') {
          const parts = firstAnchor.start.split('.');
          targetUrl = `/bible?book=${parts[0]}&chapter=${parts[1] || 1}`;
        }
        items.push({
          id: `user-note-${note.id}`,
          category: 'user',
          title: note.title || 'Personal Study Reflection',
          subtitle: note.body ? `"${note.body.slice(0, 90)}..."` : 'Voice / Text reflection',
          badge: note.isVoiceNote ? 'Voice Note' : 'Study Note',
          url: targetUrl,
        });
      }
    }

    // Filter by activeCategory
    if (activeCategory !== 'all') {
      return items.filter((item) => item.category === activeCategory);
    }

    return items;
  }, [query, activeCategory, catalogBooks, devotionals, userHighlights, userNotes]);

  // Keyboard navigation handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((idx) => (idx + 1) % Math.max(1, results.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((idx) => (idx - 1 + results.length) % Math.max(1, results.length));
      } else if (e.key === 'Enter') {
        if (results.length > 0 && results[selectedIndex]) {
          e.preventDefault();
          const target = results[selectedIndex].url;
          router.push(target);
          onClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, results, selectedIndex, router, onClose]);

  if (!isOpen) return null;

  const handleSelectItem = (url: string) => {
    router.push(url);
    onClose();
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'bible':
        return <BookOpen className="w-4 h-4 text-[var(--accent-primary)]" />;
      case 'books':
        return <Library className="w-4 h-4 text-amber-500" />;
      case 'devotional':
        return <Sun className="w-4 h-4 text-amber-500" />;
      case 'user':
        return <Bookmark className="w-4 h-4 text-emerald-500" />;
      default:
        return <Compass className="w-4 h-4 text-[var(--accent-primary)]" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-6 md:p-12 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      {/* Click outside to close */}
      <div className="fixed inset-0" onClick={onClose} />

      {/* Search Modal Card */}
      <div className="relative w-full max-w-2xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] anim-modal-in">
        {/* Search Input Bar */}
        <div className="p-4 border-b border-[var(--border-subtle)] flex items-center gap-3 bg-[var(--bg-primary)]/40">
          <Search className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search Scriptures, 159 Classics, Devotionals, Notes (e.g. John 3:16, Faith, Spurgeon)..."
            className="flex-1 bg-transparent text-sm sm:text-base text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none font-medium"
          />
          {query ? (
            <button
              onClick={() => setQuery('')}
              className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[10px] font-mono text-[var(--text-muted)]">
              ESC
            </kbd>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div className="px-4 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 text-xs overflow-x-auto scrollbar-none">
          <div className="segmented-track inline-flex">
            {(
              [
                { key: 'all', label: 'All Results' },
                { key: 'bible', label: 'Scripture' },
                { key: 'books', label: '159 Classics' },
                { key: 'devotional', label: 'Devotionals' },
                { key: 'user', label: 'My Notes & Highlights' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                onClick={() => {
                  setActiveCategory(tab.key);
                  setSelectedIndex(0);
                }}
                className={`segmented-pill tactile-pill ${
                  activeCategory === tab.key ? 'segmented-pill-active' : ''
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Results / Suggestions Container */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5 divide-y divide-[var(--border-subtle)]/40">
          {!query.trim() ? (
            /* Empty Query View: Popular Quick Jumps */
            <div className="py-4 px-2 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Quick Sanctuary Jumps
                </span>
                <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Popular Paths
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {POPULAR_SUGGESTIONS.map((item) => (
                  <button
                    key={item.label}
                    onClick={() => handleSelectItem(item.url)}
                    className="p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 hover:bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-left transition-all group flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-serif font-bold text-xs text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                        {item.label}
                      </p>
                      <p className="text-[10px] text-[var(--text-muted)] line-clamp-1">
                        {item.desc}
                      </p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] transition-colors shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          ) : results.length === 0 ? (
            /* No Results Found View */
            <div className="py-16 text-center space-y-2">
              <p className="font-serif text-base text-[var(--text-primary)]">
                No sanctuary matches found for &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                Try searching by book name (e.g. &ldquo;Galatians&rdquo;), verse (e.g. &ldquo;John 3:16&rdquo;), author (e.g. &ldquo;Spurgeon&rdquo;), or topic (e.g. &ldquo;Faith&rdquo;).
              </p>
            </div>
          ) : (
            /* Result Items List */
            results.slice(0, 30).map((item, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={item.id}
                  onClick={() => handleSelectItem(item.url)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`p-3 rounded-xl cursor-pointer transition-all flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-[var(--accent-soft)] border border-[var(--accent-primary)]/40 shadow-xs'
                      : 'hover:bg-[var(--bg-secondary)] border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                      {getCategoryIcon(item.category)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-serif font-bold text-sm text-[var(--text-primary)] truncate">
                          {item.title}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-muted)] shrink-0">
                          {item.badge}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] truncate">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>

                  <ArrowRight
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      isSelected
                        ? 'text-[var(--accent-primary)] translate-x-1'
                        : 'text-[var(--text-muted)] opacity-40'
                    }`}
                  />
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="p-3 border-t border-[var(--border-subtle)] bg-[var(--bg-primary)]/40 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline">
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-secondary)] border border-[var(--border-subtle)] font-mono text-[10px]">
                ↑
              </kbd>{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-secondary)] border border-[var(--border-subtle)] font-mono text-[10px]">
                ↓
              </kbd>{' '}
              to navigate
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-secondary)] border border-[var(--border-subtle)] font-mono text-[10px]">
                ↵
              </kbd>{' '}
              to select
            </span>
          </div>
          <span>
            {results.length > 0
              ? `${results.length} result${results.length === 1 ? '' : 's'}`
              : 'Universal Sanctuary Search'}
          </span>
        </div>
      </div>
    </div>
  );
}
