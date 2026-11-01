'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import MiniSearch from 'minisearch';
import {
  Search,
  Users,
  BookOpen,
  Volume2,
  Compass,
  Award,
  ArrowLeft,
} from 'lucide-react';
import { db, CATEGORY_LABELS, type BookCategory } from '@/db/schema';
import { ensureSeedLibraryIndexed } from '@/modules/library/catalog-159';
import { useTts } from '@/lib/use-tts';

interface IndexedPassageDoc {
  id: string;
  bookId: string;
  bookTitle: string;
  author: string;
  category: BookCategory;
  chapterIndex: number;
  chapterTitle: string;
  paragraphIndex: number;
  text: string;
}

const PRESET_QUESTIONS = [
  'How do faith and patience work together to receive healing?',
  'How can I be led by the inward witness of the Holy Spirit?',
  'What is the difference between spirit, soul, and body?',
  'How does the law of the Spirit of life in Romans 8:2 operate?',
  'How do grace and faith work together in salvation and victory?',
  'How do I overcome pride, bad habits, and negative emotions?',
];

export default function AskLibraryPage() {
  const tts = useTts();
  const [query, setQuery] = useState(PRESET_QUESTIONS[0]);
  const [allPassages, setAllPassages] = useState<IndexedPassageDoc[]>([]);
  const [results, setResults] = useState<IndexedPassageDoc[]>([]);
  const [compareMode, setCompareMode] = useState(true);

  useEffect(() => {
    void (async () => {
      await ensureSeedLibraryIndexed();
      const [books, chapters] = await Promise.all([
        db.books.toArray(),
        db.chapterText.toArray(),
      ]);

      const bookMap = new Map(books.map((b) => [b.id, b]));
      const docs: IndexedPassageDoc[] = [];

      for (const ch of chapters) {
        const bk = bookMap.get(ch.bookId);
        if (!bk) continue;
        ch.paragraphs.forEach((p, pIdx) => {
          docs.push({
            id: `${ch.id}:${pIdx}`,
            bookId: bk.id,
            bookTitle: bk.title,
            author: bk.author ?? 'Ministry Classic',
            category: bk.category,
            chapterIndex: ch.index,
            chapterTitle: ch.title,
            paragraphIndex: pIdx,
            text: p,
          });
        });
      }

      setAllPassages(docs);
    })();
  }, []);

  useEffect(() => {
    if (allPassages.length === 0) return;
    if (!query.trim()) {
      setResults(allPassages.slice(0, 8));
      return;
    }

    const ms = new MiniSearch<IndexedPassageDoc>({
      fields: ['text', 'bookTitle', 'author', 'chapterTitle'],
      storeFields: [
        'id',
        'bookId',
        'bookTitle',
        'author',
        'category',
        'chapterIndex',
        'chapterTitle',
        'paragraphIndex',
        'text',
      ],
      searchOptions: {
        boost: { text: 2, bookTitle: 1.5, author: 1.5 },
        fuzzy: 0.2,
        prefix: true,
      },
    });

    ms.addAll(allPassages);
    const hits = ms.search(query) as unknown as IndexedPassageDoc[];
    setResults(hits.slice(0, 12));
  }, [query, allPassages]);

  // Group results by author for "Compare Teachers" synthesis
  const groupedByAuthor = results.reduce<Record<string, IndexedPassageDoc[]>>(
    (acc, item) => {
      if (!acc[item.author]) acc[item.author] = [];
      acc[item.author].push(item);
      return acc;
    },
    {}
  );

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
          href="/ask"
          className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Search className="w-4 h-4" />
          <span>Ask the Library</span>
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
          className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-semibold flex items-center gap-1.5 hover:border-[var(--accent-primary)]"
        >
          <Award className="w-4 h-4" />
          <span>God’s Generals Explorer</span>
        </Link>
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
              <BookOpen className="w-4 h-4" />
              <span>Offline Study & Counsel Companion</span>
            </div>
            <h1 className="font-serif font-bold text-2xl mt-1">
              Ask the Library & Compare Teachers
            </h1>
          </div>

          <button
            onClick={() => setCompareMode((m) => !m)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border ${
              compareMode
                ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                : 'bg-[var(--bg-secondary)] border-[var(--border-subtle)]'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Compare Teachers Mode: {compareMode ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute start-3.5 top-3.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask any question across your books (e.g., How do faith and patience work together?)"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] ps-10 pe-4 py-3 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {PRESET_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => setQuery(q)}
              className={`px-3 py-1 rounded-full text-xs transition-colors ${
                query === q
                  ? 'bg-[var(--accent-primary)] text-white font-semibold'
                  : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:bg-[var(--accent-soft)]'
              }`}
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Results View: Compare Teachers Side-by-Side OR Ranked Passage List */}
      {compareMode ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.entries(groupedByAuthor).map(([author, passages]) => (
            <div
              key={author}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                    Teacher Perspective
                  </span>
                  <h2 className="font-serif font-bold text-lg">{author}</h2>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-xs bg-[var(--bg-secondary)] font-semibold">
                  {passages.length} passage{passages.length > 1 ? 's' : ''}
                </span>
              </div>

              <div className="space-y-3">
                {passages.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl bg-[var(--bg-primary)] p-3.5 space-y-2 border border-[var(--border-subtle)]"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[var(--accent-primary)]">
                        {p.bookTitle}
                      </span>
                      <span className="text-[var(--text-muted)]">
                        {CATEGORY_LABELS[p.category]}
                      </span>
                    </div>
                    <p className="font-reading-serif text-sm leading-relaxed">
                      “{p.text}”
                    </p>
                    <div className="flex items-center justify-between pt-1 text-xs">
                      <button
                        onClick={() =>
                          void tts.speakParagraphs({
                            title: `${p.bookTitle} (${p.author})`,
                            subtitle: p.chapterTitle,
                            sourceKind: 'book',
                            sourceId: p.bookId,
                            chapterIndex: p.chapterIndex,
                            paragraphs: [p.text],
                          })
                        }
                        className="inline-flex items-center gap-1 font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Listen
                      </button>
                      <Link
                        href={`/read/${p.bookId}?chapter=${p.chapterIndex}`}
                        className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] hover:underline"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        Open in Reader →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {results.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 space-y-2"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[var(--accent-primary)]">
                  {p.bookTitle} — {p.author}
                </span>
                <span className="text-[var(--text-muted)]">{p.chapterTitle}</span>
              </div>
              <p className="font-reading-serif text-base leading-relaxed">
                “{p.text}”
              </p>
              <div className="pt-2 flex justify-end">
                <Link
                  href={`/read/${p.bookId}`}
                  className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                >
                  Open Book Chapter →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
