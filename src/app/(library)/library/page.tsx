'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Library,
  Search,
  BookOpen,
  Volume2,
  Check,
  Download,
  Trash2,
  Bookmark,
  FolderHeart,
  ArrowRight,
  Loader2,
  Award,
  HeartPulse,
  Flame,
  Clock,
  User,
  Sparkles,
  BookMarked,
} from 'lucide-react';
import {
  db,
  CATEGORY_LABELS,
  getOrCreateSettings,
  type Book,
  type BookCategory,
  type ReadingProgress,
} from '@/db/schema';
import { BookCoverImage } from '@/components/book-cover-image';
import {
  ensureSeedLibraryIndexed,
  type DeployedBookManifestItem,
} from '@/modules/library/catalog-159';
import {
  downloadBookToShelf,
  removeBookFromShelf,
  getMyShelfBooks,
  getOfflineStorageSummary,
} from '@/modules/library/offline-books';

type LibraryTab = 'CATALOG' | 'MY_SHELF' | 'COLLECTIONS';

interface CuratedThematicWing {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ElementType;
  accentBorder: string;
  badgeBg: string;
  category: BookCategory;
  authors: string[];
}

const THEMATIC_WINGS: CuratedThematicWing[] = [
  {
    id: 'generals',
    title: "God's Generals & Historical Revivals",
    subtitle: 'Apostolic accounts of supernatural moves of God, healing revivals, and spiritual legacies.',
    icon: Award,
    accentBorder: 'border-amber-600/50',
    badgeBg: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    category: 'gods-generals',
    authors: ['Roberts Liardon', 'Smith Wigglesworth', 'John G. Lake', 'Maria Woodworth-Etter'],
  },
  {
    id: 'holy-spirit',
    title: 'The Holy Spirit & Fellowship with the Father',
    subtitle: 'Communion with the Counselor, spiritual gifts, and learning to walk in the anointing.',
    icon: Flame,
    accentBorder: 'border-amber-500/50',
    badgeBg: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    category: 'holy-spirit',
    authors: ['Benny Hinn', 'Kenneth E. Hagin', 'Andrew Murray', 'Jim Cymbala'],
  },
  {
    id: 'divine-healing',
    title: 'Divine Healing & Wholeness',
    subtitle: 'Scriptural foundations of covenant healing, the laying on of hands, and miracle ministry.',
    icon: HeartPulse,
    accentBorder: 'border-emerald-600/50',
    badgeBg: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    category: 'healing',
    authors: ['Kathryn Kuhlman', 'F.F. Bosworth', 'Charles Hunter', 'John G. Lake'],
  },
  {
    id: 'faith-power',
    title: 'Faith, Authority & Mountain-Moving Prayer',
    subtitle: 'The integrity of God’s Word, prevailing intercession, and overcoming spiritual warfare.',
    icon: Bookmark,
    accentBorder: 'border-blue-600/50',
    badgeBg: 'bg-blue-500/15 text-blue-700 dark:text-blue-300',
    category: 'faith',
    authors: ['Kenneth Copeland', 'Andrew Wommack', 'Oral Roberts', 'T.L. Osborn', 'Watchman Nee'],
  },
];

const PROMINENT_AUTHORS = [
  'All Authors',
  'Smith Wigglesworth',
  'Kenneth E. Hagin',
  'Benny Hinn',
  'Kathryn Kuhlman',
  'Andrew Murray',
  'Watchman Nee',
  'Roberts Liardon',
  'Kenneth Copeland',
  'John G. Lake',
  'F.F. Bosworth',
];

export default function LibraryPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [snippets, setSnippets] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  // Active top tab: 'CATALOG' | 'MY_SHELF' | 'COLLECTIONS'
  const [activeTab, setActiveTab] = useState<LibraryTab>('CATALOG');

  // My Shelf state
  const [shelfBooks, setShelfBooks] = useState<Book[]>([]);
  const [downloadedSet, setDownloadedSet] = useState<Set<string>>(new Set());
  const [downloadProgressMap, setDownloadProgressMap] = useState<Record<string, number>>({});
  const [storageSummary, setStorageSummary] = useState<{ totalBooks: number; totalBytes: number }>({
    totalBooks: 0,
    totalBytes: 0,
  });
  const [readingProgressList, setReadingProgressList] = useState<ReadingProgress[]>([]);

  // Filtering & Search
  const [categoryFilter, setCategoryFilter] = useState<BookCategory | 'ALL'>('ALL');
  const [authorFilter, setAuthorFilter] = useState('All Authors');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'title' | 'author' | 'pages'>('title');

  // Load catalog & shelf on mount
  useEffect(() => {
    void (async () => {
      setLoading(true);
      const [loaded] = await Promise.all([
        ensureSeedLibraryIndexed(),
        getOrCreateSettings(),
      ]);
      setBooks(loaded);

      // Load snippets
      try {
        const res = await fetch('/books-data/manifest.json', { cache: 'no-store' });
        if (res.ok) {
          const data = (await res.json()) as { books?: DeployedBookManifestItem[] };
          const map: Record<string, string> = {};
          for (const item of data.books ?? []) {
            if (item.summarySnippet) {
              map[item.id] = item.summarySnippet;
            }
          }
          setSnippets(map);
        }
      } catch {
        // Ignore
      }

      await refreshShelfData();
      setLoading(false);
    })();
  }, []);

  const refreshShelfData = async () => {
    try {
      const [shelf, storage, files, progress] = await Promise.all([
        getMyShelfBooks(),
        getOfflineStorageSummary(),
        db.bookFiles.toArray(),
        db.progress.filter((p) => p.kind === 'book' && !p.deletedAt).toArray(),
      ]);
      setShelfBooks(shelf);
      setStorageSummary(storage);
      setDownloadedSet(new Set(files.map((f) => f.bookId)));
      setReadingProgressList(progress);
    } catch {
      // Ignore
    }
  };

  // Download a book to local shelf
  const handleDownloadToShelf = async (book: Book, e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();

    if (downloadedSet.has(book.id) || downloadProgressMap[book.id] !== undefined) {
      return;
    }

    setDownloadProgressMap((prev) => ({ ...prev, [book.id]: 15 }));

    const res = await downloadBookToShelf(book, (p) => {
      setDownloadProgressMap((prev) => ({ ...prev, [book.id]: p }));
    });

    if (res.success) {
      setDownloadProgressMap((prev) => {
        const copy = { ...prev };
        delete copy[book.id];
        return copy;
      });
      await refreshShelfData();
    } else {
      alert(`Could not save book to study shelf: ${res.error}`);
      setDownloadProgressMap((prev) => {
        const copy = { ...prev };
        delete copy[book.id];
        return copy;
      });
    }
  };

  // Remove book from shelf
  const handleRemoveFromShelf = async (bookId: string, e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (confirm('Remove this volume from your offline study shelf?')) {
      await removeBookFromShelf(bookId);
      await refreshShelfData();
    }
  };

  // Filtered books
  const filteredBooks = useMemo(() => {
    return books
      .filter((b) => {
        if (categoryFilter !== 'ALL' && b.category !== categoryFilter) {
          return false;
        }
        if (authorFilter !== 'All Authors') {
          if (!b.author?.toLowerCase().includes(authorFilter.toLowerCase())) {
            return false;
          }
        }
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          b.title.toLowerCase().includes(q) ||
          (b.author ?? '').toLowerCase().includes(q) ||
          (CATEGORY_LABELS[b.category] ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'author') {
          return (a.author ?? '').localeCompare(b.author ?? '');
        }
        if (sortBy === 'pages') {
          return (b.pageCount ?? 0) - (a.pageCount ?? 0);
        }
        return a.title.localeCompare(b.title);
      });
  }, [books, categoryFilter, authorFilter, searchQuery, sortBy]);

  // Books currently being read (Active Desk)
  const inProgressBooks = useMemo(() => {
    return readingProgressList
      .filter((p) => (p.percentComplete || 0) > 0)
      .map((p) => {
        const bookId = p.key.replace('book:', '');
        const book = books.find((b) => b.id === bookId);
        return { progress: p, book };
      })
      .filter((item): item is { progress: ReadingProgress; book: Book } => !!item.book)
      .slice(0, 3);
  }, [readingProgressList, books]);

  // Color spine generator for book volumes
  const getSpineColor = (category: BookCategory) => {
    switch (category) {
      case 'healing':
        return 'border-l-emerald-600 bg-emerald-500/5';
      case 'holy-spirit':
      case 'bible-commentary':
        return 'border-l-blue-600 bg-blue-500/5';
      case 'gods-generals':
        return 'border-l-amber-600 bg-amber-500/5';
      case 'faith':
        return 'border-l-amber-500 bg-amber-500/5';
      default:
        return 'border-l-stone-600 bg-stone-500/5';
    }
  };

  return (
    <div className="space-y-7 max-w-7xl mx-auto anim-page-enter">
      {/* Editorial Sanctuary Library Header */}
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-6 shadow-sm relative overflow-hidden">
        {/* Subtle decorative background watermark */}
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 rounded-full bg-amber-500/5 blur-2xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[11px] font-bold text-[var(--accent-primary)] uppercase tracking-wider">
              <Library className="w-3.5 h-3.5" />
              <span>Theological Study &amp; Classical Archives</span>
            </div>
            <h1 className="font-serif font-bold text-2xl sm:text-4xl text-[var(--text-primary)] tracking-tight">
              The Christian Classics Library
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              157 complete, unabridged treatises, revival journals, and spiritual manuals by God&apos;s generals, evangelists, and teachers. Open authentic editions, listen with natural voices, or keep volumes on your offline study shelf.
            </p>
          </div>

          {/* Offline Desk Summary */}
          {downloadedSet.size > 0 && (
            <div className="flex items-center gap-3 px-4 py-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 text-xs font-semibold shrink-0 shadow-2xs">
              <BookMarked className="w-5 h-5 text-emerald-500" />
              <div>
                <p className="font-bold">{downloadedSet.size} Volumes On Study Desk</p>
                <p className="text-[10px] text-emerald-600/80 dark:text-emerald-400/80">Available offline without internet</p>
              </div>
            </div>
          )}
        </div>

        {/* Library Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--border-subtle)] relative z-10">
          <button
            onClick={() => setActiveTab('CATALOG')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all tactile-press ${
              activeTab === 'CATALOG'
                ? 'btn-sanctuary text-white shadow-xs'
                : 'border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Library className="w-4 h-4" />
            <span>Browse Library ({books.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('MY_SHELF')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all tactile-press ${
              activeTab === 'MY_SHELF'
                ? 'btn-sanctuary-cedar text-white shadow-xs'
                : 'border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <FolderHeart className="w-4 h-4 text-emerald-500" />
            <span>My Study Desk ({shelfBooks.length})</span>
            {downloadedSet.size > 0 && (
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                {downloadedSet.size} offline
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('COLLECTIONS')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all tactile-press ${
              activeTab === 'COLLECTIONS'
                ? 'btn-sanctuary-gold text-white shadow-xs'
                : 'border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Award className="w-4 h-4 text-amber-500" />
            <span>Thematic Revival Wings</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION: CURRENTLY ON YOUR STUDY DESK (Active Reading Ribbons)             */}
      {/* ========================================================================= */}
      {inProgressBooks.length > 0 && activeTab === 'CATALOG' && (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-4 shadow-sm anim-ink-settle">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-[var(--accent-primary)]" />
              <h2 className="font-serif font-bold text-base sm:text-lg text-[var(--text-primary)]">
                Currently on Your Study Desk
              </h2>
            </div>
            <span className="text-xs text-[var(--text-muted)] font-medium">Continue where you paused</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {inProgressBooks.map(({ book, progress }) => {
              const currentPage = progress.position?.chunkIndex || 1;
              const pct = progress.percentComplete || 0;
              return (
                <div
                  key={`progress-${book.id}`}
                  className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 hover:border-[var(--accent-primary)] transition-all flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                      {CATEGORY_LABELS[book.category] ?? book.category}
                    </span>
                    <h3 className="font-serif font-bold text-sm text-[var(--text-primary)] line-clamp-2">
                      {book.title}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] font-medium">
                      By {book.author}
                    </p>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
                    <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
                      <span>Page {currentPage} of {book.pageCount}</span>
                      <span className="text-[var(--accent-primary)] font-bold">{pct}% Read</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[var(--bg-primary)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <Link
                      href={`/read/${book.id}`}
                      className="w-full mt-2 py-2 rounded-xl btn-sanctuary-gold text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Resume Page {currentPage}</span>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 1: BROWSE ALL CLASSICAL VOLUMES (CATALOG)                             */}
      {/* ========================================================================= */}
      {activeTab === 'CATALOG' && (
        <div className="space-y-6">
          {/* Archival Catalog Search Bar & Sorting */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 sm:p-5 space-y-4 shadow-sm">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute start-4 top-3.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search 157 volumes by author (e.g. Kenneth Hagin, Wigglesworth, Kuhlman), book title, or theme..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] ps-11 pe-4 py-2.5 text-xs sm:text-sm font-medium focus:outline-none focus:border-[var(--accent-primary)] text-[var(--text-primary)]"
                />
              </div>

              {/* Sort selector */}
              <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                <span className="text-xs font-bold text-[var(--text-muted)] me-1">Sort:</span>
                {(
                  [
                    { id: 'title', label: 'Title (A-Z)' },
                    { id: 'author', label: 'Author' },
                    { id: 'pages', label: 'Length' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSortBy(s.id)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                      sortBy === s.id
                        ? 'btn-sanctuary text-white shadow-2xs'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Author Quick-Filter Ribbon */}
            <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1">
                <User className="w-3 h-3" />
                <span>Filter by Prominent Teacher &amp; General:</span>
              </span>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
                {PROMINENT_AUTHORS.map((author) => (
                  <button
                    key={author}
                    onClick={() => setAuthorFilter(author)}
                    className={`px-3 py-1.5 rounded-full shrink-0 font-medium transition-all ${
                      authorFilter === author
                        ? 'btn-sanctuary-gold text-white shadow-2xs font-bold'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]'
                    }`}
                  >
                    {author}
                  </button>
                ))}
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--border-subtle)]">
              <button
                onClick={() => setCategoryFilter('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  categoryFilter === 'ALL'
                    ? 'btn-sanctuary text-white shadow-2xs'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                All Subjects ({books.length})
              </button>

              {(Object.keys(CATEGORY_LABELS) as BookCategory[]).map((cat) => {
                const count = books.filter((b) => b.category === cat).length;
                if (count === 0) return null;
                return (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      categoryFilter === cat
                        ? 'btn-sanctuary text-white shadow-2xs'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {CATEGORY_LABELS[cat]} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Book Catalog Grid (Tactile Bound Volumes) */}
          {loading && books.length === 0 ? (
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-16 text-center text-sm font-medium text-[var(--text-secondary)]">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-[var(--accent-primary)] mb-3" />
              Opening classical theological archives...
            </div>
          ) : filteredBooks.length === 0 ? (
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-14 text-center space-y-3 shadow-sm">
              <Library className="w-10 h-10 mx-auto text-[var(--text-muted)] opacity-50" />
              <p className="font-serif font-bold text-base text-[var(--text-primary)]">
                No volumes matched your search
              </p>
              <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                Try searching for another author, clearing your author ribbon filter, or selecting &ldquo;All Subjects&rdquo;.
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('ALL');
                  setAuthorFilter('All Authors');
                }}
                className="px-4 py-2 rounded-xl btn-sanctuary text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                Reset Catalog Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredBooks.map((book) => {
                const isDownloaded = downloadedSet.has(book.id);
                const isDownloading = downloadProgressMap[book.id] !== undefined;
                const progressPct = downloadProgressMap[book.id] || 0;
                const snippet = snippets[book.id];
                const readingTimeMin = Math.round((book.pageCount || 100) * 1.5);

                return (
                  <div
                    key={book.id}
                    className={`rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] transition-all overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md group border-l-4 ${getSpineColor(
                      book.category
                    )}`}
                  >
                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-4">
                      {/* Top Spine Ribbon & Metadata */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[var(--bg-secondary)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                          {CATEGORY_LABELS[book.category] ?? book.category}
                        </span>

                        <div className="flex items-center gap-1.5">
                          {isDownloaded ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                              <Check className="w-3 h-3" />
                              <span>On Study Desk</span>
                            </span>
                          ) : (
                            <span className="text-[11px] font-medium text-[var(--accent-primary)] flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>~{readingTimeMin} min</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Cover & Book Details Layout */}
                      <div className="flex gap-3.5 sm:gap-4 items-start">
                        {/* Book Original Hardcover Embossed Image */}
                        <Link
                          href={`/read/${book.id}`}
                          className="w-20 sm:w-24 shrink-0 block transition-transform group-hover:scale-105 active:scale-95"
                          title={`Read ${book.title}`}
                        >
                          <BookCoverImage
                            id={book.id}
                            title={book.title}
                            author={book.author}
                            category={book.category}
                          />
                        </Link>

                        {/* Title & Author & Excerpt */}
                        <Link href={`/read/${book.id}`} className="block space-y-1.5 min-w-0 flex-1">
                          <h3 className="font-serif font-bold text-sm sm:text-base group-hover:text-[var(--accent-primary)] transition-colors line-clamp-2 leading-snug">
                            {book.title}
                          </h3>
                          <p className="text-xs font-semibold text-[var(--text-secondary)] truncate">
                            {book.author}
                          </p>
                          {snippet ? (
                            <p className="text-[11px] text-[var(--text-muted)] line-clamp-2 leading-relaxed pt-0.5">
                              &ldquo;{snippet}&rdquo;
                            </p>
                          ) : (
                            <p className="text-[11px] text-[var(--text-muted)] line-clamp-2">
                              {book.pageCount} pages · Complete unabridged text
                            </p>
                          )}
                        </Link>
                      </div>

                      {/* Physical Volume Footer & Action Bar */}
                      <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                        {/* Read Volume */}
                        <Link
                          href={`/read/${book.id}`}
                          className="touch-target flex-1 px-3.5 py-2 rounded-xl btn-sanctuary-gold text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-2xs"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Open Volume</span>
                        </Link>

                        {/* Listen Aloud (TTS Narrator) */}
                        <Link
                          href={`/read/${book.id}`}
                          className="touch-target px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-primary)] inline-flex items-center gap-1.5 shadow-2xs"
                          title="Listen with Natural Pastoral Voice"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                          <span className="hidden sm:inline">Listen</span>
                        </Link>

                        {/* Save to Study Desk / Offline Storage */}
                        <button
                          onClick={(e) => handleDownloadToShelf(book, e)}
                          disabled={isDownloaded || isDownloading}
                          className={`touch-target p-2 rounded-xl border text-xs font-bold transition-all ${
                            isDownloaded
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]'
                          }`}
                          title={
                            isDownloaded
                              ? 'Saved on your personal study desk'
                              : 'Keep on Study Desk for offline study'
                          }
                        >
                          {isDownloading ? (
                            <span className="text-[10px] font-bold text-[var(--accent-primary)]">
                              {progressPct}%
                            </span>
                          ) : isDownloaded ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <Download className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: MY STUDY DESK (SAVED VOLUMES & OFFLINE COPIES)                     */}
      {/* ========================================================================= */}
      {activeTab === 'MY_SHELF' && (
        <div className="space-y-6 anim-ink-settle">
          {/* Study Desk Overview */}
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
            <div className="space-y-1">
              <h2 className="font-serif font-bold text-xl flex items-center gap-2 text-[var(--text-primary)]">
                <FolderHeart className="w-5 h-5 text-emerald-500" />
                <span>My Personal Study Desk</span>
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Volumes kept on your private desk for quiet meditation, ongoing study, and offline reading.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-xs text-[var(--text-muted)] font-medium">
                <strong className="text-emerald-500 font-bold">{downloadedSet.size}</strong> volumes available without network
              </div>
            </div>
          </div>

          {shelfBooks.length === 0 ? (
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-14 text-center space-y-4 shadow-sm">
              <BookOpen className="w-12 h-12 mx-auto text-[var(--text-muted)] opacity-50" />
              <div className="space-y-1.5">
                <h3 className="font-serif font-bold text-lg text-[var(--text-primary)]">
                  Your Study Desk is Clean &amp; Empty
                </h3>
                <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
                  Browse the catalog of 157 classical treatises and tap <strong>&ldquo;Keep on Study Desk&rdquo;</strong> to store volumes directly on your device.
                </p>
              </div>
              <button
                onClick={() => setActiveTab('CATALOG')}
                className="px-5 py-2.5 rounded-xl btn-sanctuary text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs"
              >
                <span>Browse All 157 Volumes</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {shelfBooks.map((book) => {
                const isDownloaded = downloadedSet.has(book.id);
                const progressRecord = readingProgressList.find(
                  (p) => p.key === `book:${book.id}`
                );
                const pct = progressRecord?.percentComplete || 0;
                const lastPage = progressRecord?.position?.chunkIndex || 1;

                return (
                  <div
                    key={book.id}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-emerald-500/50 transition-all overflow-hidden flex flex-col justify-between shadow-xs border-l-4 border-l-emerald-600"
                  >
                    <div className="p-5 space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--bg-secondary)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                          {CATEGORY_LABELS[book.category] ?? book.category}
                        </span>
                        {isDownloaded && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                            <Check className="w-3 h-3" />
                            <span>Offline Ready</span>
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="font-serif font-bold text-base text-[var(--text-primary)] line-clamp-2">
                          {book.title}
                        </h3>
                        <p className="text-xs text-[var(--text-secondary)] mt-0.5 font-medium">
                          {book.author}
                        </p>
                      </div>

                      {pct > 0 && (
                        <div className="space-y-1.5 pt-1">
                          <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)]">
                            <span>Page {lastPage} of {book.pageCount}</span>
                            <span className="text-[var(--accent-primary)]">{pct}% read</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[var(--accent-primary)]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="p-4 pt-0 border-t border-[var(--border-subtle)] mt-2 flex items-center justify-between gap-2">
                      <Link
                        href={`/read/${book.id}`}
                        className="touch-target flex-1 px-3.5 py-2 rounded-xl btn-sanctuary-gold text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-xs"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>{pct > 0 ? `Resume Page ${lastPage}` : 'Open Volume'}</span>
                      </Link>

                      <button
                        onClick={(e) => handleRemoveFromShelf(book.id, e)}
                        className="p-2 rounded-xl border border-rose-500/20 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 transition-colors"
                        title="Remove from Study Desk"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: THEMATIC REVIVAL WINGS (CLASSICAL COLLECTIONS)                     */}
      {/* ========================================================================= */}
      {activeTab === 'COLLECTIONS' && (
        <div className="space-y-8 anim-ink-settle">
          {THEMATIC_WINGS.map((wing) => {
            const Icon = wing.icon;
            const matchingBooks = books.filter(
              (b) =>
                b.category === wing.category ||
                wing.authors.some((a) => (b.author ?? '').toLowerCase().includes(a.toLowerCase()))
            );

            return (
              <div
                key={wing.id}
                className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 sm:p-7 space-y-5 shadow-sm"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
                  <div className="flex items-start gap-3">
                    <div className={`p-3 rounded-2xl border ${wing.accentBorder} bg-[var(--bg-secondary)] text-[var(--accent-primary)] shadow-2xs`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-serif font-bold text-lg sm:text-xl text-[var(--text-primary)]">
                        {wing.title}
                      </h2>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5 max-w-xl">
                        {wing.subtitle}
                      </p>
                    </div>
                  </div>

                  <span className={`text-xs font-bold px-3 py-1 rounded-full border border-[var(--border-subtle)] ${wing.badgeBg} self-start sm:self-auto`}>
                    {matchingBooks.length} Classical Volumes
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {matchingBooks.slice(0, 8).map((book) => {
                    const isDownloaded = downloadedSet.has(book.id);
                    return (
                      <div
                        key={book.id}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/40 p-4 flex flex-col justify-between hover:border-[var(--accent-primary)] transition-all space-y-3"
                      >
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-semibold text-[var(--accent-primary)] uppercase tracking-wide">
                            {book.pageCount} Pages · Authentic Edition
                          </span>
                          <h4 className="font-serif font-bold text-sm text-[var(--text-primary)] line-clamp-2">
                            {book.title}
                          </h4>
                          <p className="text-xs text-[var(--text-secondary)]">
                            {book.author}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
                          <Link
                            href={`/read/${book.id}`}
                            className="flex-1 px-3 py-1.5 rounded-lg btn-sanctuary text-white text-xs font-bold text-center shadow-2xs"
                          >
                            Open
                          </Link>
                          <button
                            onClick={(e) => handleDownloadToShelf(book, e)}
                            disabled={isDownloaded}
                            className={`p-1.5 rounded-lg border text-xs font-bold transition-all ${
                              isDownloaded
                                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-white'
                            }`}
                            title={isDownloaded ? 'On Study Desk' : 'Save to Study Desk'}
                          >
                            {isDownloaded ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
