'use client';

import React, { useEffect, useState } from 'react';
import {
  X,
  Copy,
  Check,
  BookOpen,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import {
  loadBibleChapter,
  BIBLE_TRANSLATIONS,
} from '@/modules/bible/bible-data';
import type { TranslationCode } from '@/db/schema';

interface VerseComparisonModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookOsis: string;
  chapter: number;
  verseNumber: number;
  bookName: string;
  primaryTrans: TranslationCode;
  onSelectTranslation?: (trans: TranslationCode) => void;
}

interface VerseResult {
  transCode: TranslationCode;
  transName: string;
  text: string;
}

export function VerseComparisonModal({
  isOpen,
  onClose,
  bookOsis,
  chapter,
  verseNumber,
  bookName,
  primaryTrans,
  onSelectTranslation,
}: VerseComparisonModalProps) {
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState<VerseResult[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    let isCancelled = false;
    setLoading(true);

    const fetchAll = async () => {
      try {
        const promises = BIBLE_TRANSLATIONS.map(async (t) => {
          try {
            const chData = await loadBibleChapter(t.code, bookOsis, chapter);
            const found = chData.verses.find((v) => v.verse === verseNumber);
            return {
              transCode: t.code,
              transName: t.name,
              text: found?.text || '(Verse not found in this translation)',
            };
          } catch {
            return {
              transCode: t.code,
              transName: t.name,
              text: '(Translation data unavailable offline)',
            };
          }
        });

        const res = await Promise.all(promises);
        if (!isCancelled) {
          setResults(res);
          setLoading(false);
        }
      } catch {
        if (!isCancelled) setLoading(false);
      }
    };

    void fetchAll();

    return () => {
      isCancelled = true;
    };
  }, [isOpen, bookOsis, chapter, verseNumber]);

  if (!isOpen) return null;

  const handleCopySingle = async (code: TranslationCode, text: string) => {
    try {
      await navigator.clipboard.writeText(
        `"${text}" — ${bookName} ${chapter}:${verseNumber} (${code})`
      );
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  const handleCopyAll = async () => {
    try {
      const formatted = results
        .map(
          (r) =>
            `${r.transCode} (${r.transName}):\n"${r.text}"\n— ${bookName} ${chapter}:${verseNumber}`
        )
        .join('\n\n');
      await navigator.clipboard.writeText(formatted);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    } catch {
      // Ignore
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[85vh] rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 shadow-2xl flex flex-col space-y-4 animate-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                Multi-Translation Comparison
              </span>
              <h2 className="font-serif font-bold text-xl sm:text-2xl text-[var(--text-primary)]">
                {bookName} {chapter}:{verseNumber}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyAll}
              disabled={loading || results.length === 0}
              className="touch-target px-3.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-xs font-bold flex items-center gap-1.5 transition-colors"
              title="Copy all translations formatted for study"
            >
              {copiedAll ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="text-emerald-500">Copied All</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy All 6</span>
                </>
              )}
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              aria-label="Close comparison"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content list */}
        <div className="flex-1 overflow-y-auto space-y-3.5 pr-1">
          {loading ? (
            <div className="py-16 text-center space-y-3">
              <Loader2 className="w-6 h-6 animate-spin text-[var(--accent-primary)] mx-auto" />
              <p className="text-xs text-[var(--text-muted)]">
                Loading verse across 6 complete translations...
              </p>
            </div>
          ) : (
            results.map((r) => {
              const isPrimary = r.transCode === primaryTrans;
              const isCopied = copiedCode === r.transCode;

              return (
                <div
                  key={r.transCode}
                  className={`p-4 rounded-2xl border transition-all space-y-2.5 ${
                    isPrimary
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/40 ring-1 ring-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 hover:border-[var(--border-primary)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent-primary)]">
                        {r.transCode}
                      </span>
                      <span className="text-xs font-bold text-[var(--text-primary)]">
                        {r.transName}
                      </span>
                      {isPrimary && (
                        <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.2 rounded-full">
                          Active Reading Translation
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleCopySingle(r.transCode, r.text)}
                        className="touch-target px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11px] font-semibold flex items-center gap-1 hover:border-[var(--accent-primary)]"
                        title={`Copy ${r.transCode} verse`}
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-500" />
                            <span className="text-emerald-500">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 text-[var(--text-muted)]" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>

                      {!isPrimary && onSelectTranslation && (
                        <button
                          onClick={() => {
                            onSelectTranslation(r.transCode);
                            onClose();
                          }}
                          className="touch-target px-2.5 py-1 rounded-lg btn-sanctuary text-white text-[11px] font-bold flex items-center gap-1 shadow-xs"
                          title={`Switch chapter to ${r.transCode}`}
                        >
                          <span>Read {r.transCode}</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="font-reading-serif text-base sm:text-lg leading-relaxed text-[var(--text-primary)] ps-1">
                    "{r.text}"
                  </p>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          <span>Comparing 6 translations · Offline cached</span>
          <button
            onClick={onClose}
            className="font-bold text-[var(--accent-primary)] hover:underline"
          >
            Close View
          </button>
        </div>
      </div>
    </div>
  );
}
