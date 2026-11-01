'use client';

import React, { useState, useMemo } from 'react';
import { Search, X, ChevronLeft, BookOpen, Check } from 'lucide-react';
import { BIBLE_BOOKS, type BibleBookMeta } from '@/modules/bible/osis';

interface YouVersionBookPickerProps {
  isOpen: boolean;
  onClose: () => void;
  currentBookOsis: string;
  currentChapter: number;
  onSelect: (bookOsis: string, chapter: number) => void;
}

export function YouVersionBookPicker({
  isOpen,
  onClose,
  currentBookOsis,
  currentChapter,
  onSelect,
}: YouVersionBookPickerProps) {
  const [selectedBook, setSelectedBook] = useState<BibleBookMeta | null>(null);
  const [testamentFilter, setTestamentFilter] = useState<'ALL' | 'OT' | 'NT'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Find currently active book metadata
  const activeBookMeta = useMemo(
    () => BIBLE_BOOKS.find((b) => b.osis === currentBookOsis) || BIBLE_BOOKS[0],
    [currentBookOsis]
  );

  // Filtered books
  const filteredBooks = useMemo(() => {
    return BIBLE_BOOKS.filter((b) => {
      const matchesTestament =
        testamentFilter === 'ALL' || b.testament === testamentFilter;
      const matchesSearch =
        searchQuery === '' ||
        b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.osis.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesTestament && matchesSearch;
    });
  }, [testamentFilter, searchQuery]);

  if (!isOpen) return null;

  const handleBookClick = (b: BibleBookMeta) => {
    setSelectedBook(b);
  };

  const handleChapterClick = (ch: number) => {
    const targetBook = selectedBook || activeBookMeta;
    onSelect(targetBook.osis, ch);
    setSelectedBook(null);
    setSearchQuery('');
    onClose();
  };

  const handleBackToBooks = () => {
    setSelectedBook(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[88vh] rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 sm:p-6 shadow-2xl flex flex-col space-y-4 anim-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2">
            {selectedBook ? (
              <button
                onClick={handleBackToBooks}
                className="p-1.5 rounded-xl hover:bg-[var(--bg-secondary)] text-[var(--accent-primary)] flex items-center gap-1 text-xs font-bold tactile-press"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>All Books</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[var(--accent-primary)]" />
                <h2 className="font-serif font-bold text-lg text-[var(--text-primary)]">
                  Select Book & Chapter
                </h2>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {selectedBook && (
              <span className="font-serif font-bold text-base text-[var(--text-primary)]">
                {selectedBook.name}
              </span>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] tactile-press"
              aria-label="Close book picker"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* STEP 1: SELECT BOOK */}
        {!selectedBook ? (
          <>
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Bible books (e.g. Genesis, Romans, John)..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] ps-10 pe-4 py-2.5 text-xs sm:text-sm font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                autoFocus
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Testament Filter Segmented Control */}
            <div className="flex items-center justify-center">
              <div className="segmented-track inline-flex">
                <button
                  type="button"
                  onClick={() => setTestamentFilter('ALL')}
                  className={`segmented-pill tactile-pill ${
                    testamentFilter === 'ALL' ? 'segmented-pill-active' : ''
                  }`}
                >
                  All Books (66)
                </button>
                <button
                  type="button"
                  onClick={() => setTestamentFilter('OT')}
                  className={`segmented-pill tactile-pill ${
                    testamentFilter === 'OT' ? 'segmented-pill-active' : ''
                  }`}
                >
                  Old Testament (39)
                </button>
                <button
                  type="button"
                  onClick={() => setTestamentFilter('NT')}
                  className={`segmented-pill tactile-pill ${
                    testamentFilter === 'NT' ? 'segmented-pill-active' : ''
                  }`}
                >
                  New Testament (27)
                </button>
              </div>
            </div>

            {/* Books Grid */}
            <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[56vh]">
              {filteredBooks.map((b) => {
                const isCurrent = b.osis === currentBookOsis;
                return (
                  <button
                    key={b.osis}
                    onClick={() => handleBookClick(b)}
                    className={`p-3 rounded-xl border text-start flex flex-col justify-between transition-all tactile-card ${
                      isCurrent
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] shadow-xs'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)]'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-serif font-bold text-xs sm:text-sm text-[var(--text-primary)] truncate">
                        {b.name}
                      </span>
                      {isCurrent && (
                        <Check className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                      )}
                    </div>
                    <span className="text-[10px] text-[var(--text-muted)] mt-1">
                      {b.chapters} {b.chapters === 1 ? 'Chapter' : 'Chapters'} · {b.testament}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          /* STEP 2: SELECT CHAPTER MATRIX (YouVersion Grid) */
          <div className="flex-1 overflow-y-auto pr-1 space-y-4 max-h-[60vh] anim-parchment-glide">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Select Chapter (1 to {selectedBook.chapters})
              </span>
              <span className="text-xs text-[var(--accent-primary)] font-semibold">
                {selectedBook.testament === 'OT' ? 'Old Testament' : 'New Testament'}
              </span>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-8 gap-2">
              {Array.from({ length: selectedBook.chapters }, (_, i) => i + 1).map((ch) => {
                const isCurrent =
                  selectedBook.osis === currentBookOsis && ch === currentChapter;
                return (
                  <button
                    key={ch}
                    onClick={() => handleChapterClick(ch)}
                    className={`h-12 rounded-xl border font-sans font-bold text-sm sm:text-base flex items-center justify-center transition-all tactile-press ${
                      isCurrent
                        ? 'btn-sanctuary-gold text-white shadow-sm ring-2 ring-amber-500/30'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    {ch}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
