'use client';

import React, { useState, useMemo } from 'react';
import { X, Check, Columns, BookOpen, Search, Sparkles } from 'lucide-react';
import { BIBLE_TRANSLATIONS, type TranslationMeta } from '@/modules/bible/bible-data';
import type { TranslationCode } from '@/db/schema';

interface YouVersionTranslationPickerProps {
  isOpen: boolean;
  onClose: () => void;
  primaryTrans: TranslationCode;
  onSelectPrimary: (code: TranslationCode) => void;
  parallelTrans: TranslationCode | 'NONE';
  onSelectParallel: (code: TranslationCode | 'NONE') => void;
}

type CategoryTab = 'all' | 'devotional' | 'amplified' | 'dynamic' | 'scholarly' | 'classic';

export function YouVersionTranslationPicker({
  isOpen,
  onClose,
  primaryTrans,
  onSelectPrimary,
  parallelTrans,
  onSelectParallel,
}: YouVersionTranslationPickerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryTab>('all');

  const filteredTranslations = useMemo(() => {
    return BIBLE_TRANSLATIONS.filter((t) => {
      // Category filter
      if (activeCategory === 'devotional' && t.category !== 'devotional') return false;
      if (activeCategory === 'amplified' && t.category !== 'amplified') return false;
      if (activeCategory === 'dynamic' && t.category !== 'dynamic') return false;
      if (activeCategory === 'scholarly' && t.category !== 'scholarly') return false;
      if (activeCategory === 'classic' && t.category !== 'classic') return false;

      // Text search
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        t.code.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        t.shortDesc.toLowerCase().includes(q) ||
        (t.badge && t.badge.toLowerCase().includes(q))
      );
    });
  }, [activeCategory, searchQuery]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 sm:p-6 space-y-4 shadow-2xl anim-modal-in max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[var(--accent-primary)]" />
            <div>
              <h3 className="font-serif font-bold text-lg text-[var(--text-primary)]">
                Bible Versions & Living Translations
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Explore devotional paraphrases, word-for-word study, and parallel texts
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] tactile-press"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, code (TPT, MSG, AMP, NLT, KJV) or style..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Clear
            </button>
          )}
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
          {[
            { id: 'all', label: 'All Versions' },
            { id: 'devotional', label: 'Heart & Paraphrase' },
            { id: 'amplified', label: 'Expanded Meaning' },
            { id: 'dynamic', label: 'Dynamic Modern' },
            { id: 'scholarly', label: 'Study & Roots' },
            { id: 'classic', label: 'Classic Poetic' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id as CategoryTab)}
              className={`px-3 py-1 rounded-full whitespace-nowrap font-medium text-[11px] transition-all tactile-press ${
                activeCategory === cat.id
                  ? 'btn-sanctuary text-white shadow-xs'
                  : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Primary Translation List */}
        <div className="space-y-2 flex-1 overflow-y-auto pr-1">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Primary Reading Translation ({filteredTranslations.length})
            </label>
            <span className="text-[10px] text-[var(--text-muted)] flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-[var(--accent-gold)]" />
              <span>Click to activate for reading & audio</span>
            </span>
          </div>

          <div className="space-y-2">
            {filteredTranslations.map((t) => {
              const isSelected = primaryTrans === t.code;
              return (
                <button
                  key={t.code}
                  onClick={() => {
                    onSelectPrimary(t.code);
                    onClose();
                  }}
                  className={`w-full p-3.5 rounded-2xl border text-start flex items-center justify-between transition-all tactile-card ${
                    isSelected
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] shadow-xs ring-1 ring-[var(--accent-primary)]/40'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)]'
                  }`}
                >
                  <div className="min-w-0 pr-2 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-[var(--text-primary)]">
                        {t.code}
                      </span>
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        {t.name.split(' (')[0]}
                      </span>
                      {t.badge && (
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            t.badgeColor || 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]/30'
                          }`}
                        >
                          {t.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-1 line-clamp-1">
                      {t.shortDesc}
                    </p>
                    <p className="text-[10px] text-[var(--text-muted)] mt-0.5">
                      {t.licenseNote}
                    </p>
                  </div>
                  {isSelected && (
                    <div className="w-6 h-6 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center shrink-0 ms-2">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Parallel Translation Mode Selector */}
        <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
              <Columns className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>Side-by-Side Parallel Column</span>
            </span>
            <span className="text-[10px] text-[var(--text-muted)]">
              {parallelTrans === 'NONE' ? 'Single View' : `Active: +${parallelTrans}`}
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-bold no-scrollbar">
            <button
              onClick={() => onSelectParallel('NONE')}
              className={`px-3 py-1.5 rounded-xl border whitespace-nowrap transition-all tactile-press ${
                parallelTrans === 'NONE'
                  ? 'btn-sanctuary text-white shadow-xs'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Single
            </button>
            {BIBLE_TRANSLATIONS.filter((t) => t.code !== primaryTrans).map((t) => (
              <button
                key={`par-${t.code}`}
                onClick={() => onSelectParallel(t.code)}
                className={`px-2.5 py-1.5 rounded-xl border whitespace-nowrap transition-all tactile-press ${
                  parallelTrans === t.code
                    ? 'btn-sanctuary-gold text-white shadow-xs'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                title={`Parallel with ${t.name}`}
              >
                + {t.code}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
