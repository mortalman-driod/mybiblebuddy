'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  MessageCircleHeart,
  Mic,
  MessageSquare,
  Check,
  FileDown,
} from 'lucide-react';
import {
  db,
  CATEGORY_LABELS,
  type Book,
  type Note,
} from '@/db/schema';
import {
  ensureSeedLibraryIndexed,
  resolveBookId,
} from '@/modules/library/catalog-159';
import { VoiceNoteRecorderModal } from '@/components/voice-note-recorder-modal';
import { primeSpeechAndAudio } from '@/lib/sound-feedback';
import { OriginalPdfViewer } from '@/components/original-pdf-viewer';

export default function BookReaderPage() {
  const params = useParams<{ bookId: string }>();
  const rawBookId = params?.bookId ?? 'bk-57-a5938c5dfd';
  const bookId = resolveBookId(rawBookId);

  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [pdfPage, setPdfPage] = useState<number>(1);
  const [isVoiceNoteOpen, setIsVoiceNoteOpen] = useState(false);
  const [bookNotes, setBookNotes] = useState<Note[]>([]);
  const [isNotesDrawerOpen, setIsNotesDrawerOpen] = useState(false);

  useEffect(() => {
    void (async () => {
      setLoading(true);

      // Fetch book from DB or seed library
      let loadedBook: Book | null = (await db.books.get(bookId)) ?? null;
      if (!loadedBook) {
        const catalog = await ensureSeedLibraryIndexed();
        loadedBook = catalog.find((b) => b.id === bookId) ?? null;
      }

      setBook(loadedBook);

      if (loadedBook) {
        // Track this book immediately as the active reading book for Scripture Companion
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('selah_current_reading_book', loadedBook.id);
            localStorage.setItem('selah_current_reading_book_title', loadedBook.title);
            localStorage.setItem('selah_current_reading_book_author', loadedBook.author || '');
          } catch {}
        }

        // Load existing notes for this book
        const nts = await db.notes
          .filter(
            (n) =>
              !n.deletedAt &&
              n.anchors.some(
                (a) =>
                  (a.type === 'book' && a.bookId === loadedBook!.id) ||
                  (a.type === 'pdf' && a.bookId === loadedBook!.id)
              )
          )
          .toArray()
          .catch(() => []);
        setBookNotes(nts);

        // Resume last read PDF page if available
        const savedProgress = await db.progress.get(`book:${loadedBook.id}`);
        if (savedProgress?.position?.chunkIndex && savedProgress.position.chunkIndex > 0) {
          setPdfPage(savedProgress.position.chunkIndex);
        } else {
          await db.progress
            .put({
              key: `book:${loadedBook.id}`,
              kind: 'book',
              title: loadedBook.title,
              subtitle: loadedBook.author,
              position: {
                chapterIndex: 0,
                paragraphIndex: 0,
                chunkIndex: 1,
              },
              percentComplete: 0,
              updatedAt: Date.now(),
              dirty: 1,
            })
            .catch(() => undefined);
        }
      }

      setLoading(false);
    })();
  }, [bookId]);

  const handlePdfPageChange = async (newPage: number, totalPages: number) => {
    setPdfPage(newPage);
    if (!book) return;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('selah_current_reading_book', book.id);
        localStorage.setItem('selah_current_reading_page', String(newPage));
      } catch {}
    }
    const pct = Math.round((newPage / Math.max(1, totalPages)) * 100);
    await db.progress
      .put({
        key: `book:${book.id}`,
        kind: 'book',
        title: book.title,
        subtitle: book.author,
        position: {
          chapterIndex: 0,
          paragraphIndex: 0,
          chunkIndex: newPage,
        },
        percentComplete: pct,
        updatedAt: Date.now(),
        dirty: 1,
      })
      .catch(() => undefined);
  };

  if (loading) {
    return (
      <div className="p-16 text-center space-y-4 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] rounded-3xl max-w-4xl mx-auto my-8 shadow-xs">
        <div className="w-12 h-12 mx-auto rounded-2xl btn-sanctuary-gold text-white flex items-center justify-center shadow-xs">
          <BookOpen className="w-6 h-6" />
        </div>
        <p className="text-sm font-semibold text-[var(--text-secondary)]">
          Opening original PDF book edition...
        </p>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="p-12 text-center space-y-4 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] rounded-3xl max-w-4xl mx-auto my-8 shadow-xs">
        <p className="text-sm text-[var(--text-secondary)]">
          Book not found in library. Please choose a book from the Library catalog.
        </p>
        <Link
          href="/library"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl btn-sanctuary text-white text-xs font-bold shadow-xs"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Library</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Top Header & Context Actions */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/library"
            className="touch-target px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] inline-flex items-center gap-2 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-gold)] transition-colors shadow-xs"
          >
            <ArrowLeft className="w-4 h-4 text-[var(--accent-gold)]" />
            <span>Back to Library</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {/* Record Voice Note */}
            <button
              onClick={() => {
                primeSpeechAndAudio();
                setIsVoiceNoteOpen(true);
              }}
              className="touch-target px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-gold)] text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs"
              title="Record a voice note about this reading"
            >
              <Mic className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
              <span className="hidden sm:inline">Voice Note</span>
            </button>

            {/* View Notes */}
            {bookNotes.length > 0 && (
              <button
                onClick={() => setIsNotesDrawerOpen(true)}
                className="touch-target px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-gold)] text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                <span>Notes ({bookNotes.length})</span>
              </button>
            )}

            {/* Reflect with Scripture Companion */}
            <Link
              href={`/chat?bookId=${book.id}`}
              className="touch-target px-3.5 py-2 rounded-xl btn-sanctuary-gold text-white text-xs font-bold flex items-center gap-1.5 shadow-xs"
              title="Reflect on key themes and revelations with Scripture Companion"
            >
              <MessageCircleHeart className="w-4 h-4" />
              <span>Scripture Companion</span>
            </Link>
          </div>
        </div>

        {/* Book Title & Info */}
        <div className="space-y-1.5 pt-1 border-t border-[var(--border-subtle)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/20">
              {CATEGORY_LABELS[book.category] ?? book.category}
            </span>
            <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-[var(--bg-secondary)] text-[var(--text-secondary)]">
              {book.pageCount} Pages · Original PDF
            </span>
            {book.inShelf && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                <Check className="w-3 h-3" />
                <span>On Personal Shelf</span>
              </span>
            )}
          </div>

          <h1 className="font-serif font-bold text-xl sm:text-2xl text-[var(--text-primary)] leading-tight">
            {book.title}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            By <strong>{book.author}</strong> · Complete Unabridged Edition
          </p>
        </div>
      </div>

      {/* The Sole, Authentic In-App PDF Reader & Opener */}
      <OriginalPdfViewer
        book={book}
        initialPage={pdfPage}
        onPageChange={handlePdfPageChange}
      />

      {/* Voice Note Recorder Modal */}
      {isVoiceNoteOpen && (
        <VoiceNoteRecorderModal
          isOpen={isVoiceNoteOpen}
          onClose={() => setIsVoiceNoteOpen(false)}
          anchor={{
            type: 'pdf',
            bookId: book.id,
            bookTitle: book.title,
            pageNumber: pdfPage,
            quote: `Notes recorded on page ${pdfPage} of ${book.title}`,
          }}
          anchorLabel={`${book.title} (Page ${pdfPage})`}
          defaultTitle={`Reflection on ${book.title} — Page ${pdfPage}`}
          onSaved={async () => {
            const nts = await db.notes
              .filter(
                (n) =>
                  !n.deletedAt &&
                  n.anchors.some(
                    (a) =>
                      (a.type === 'book' && a.bookId === book.id) ||
                      (a.type === 'pdf' && a.bookId === book.id)
                  )
              )
              .toArray()
              .catch(() => []);
            setBookNotes(nts);
          }}
        />
      )}

      {/* Saved Notes Modal */}
      {isNotesDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setIsNotesDrawerOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-[var(--bg-elevated)] rounded-2xl border border-[var(--border-elevated)] p-6 space-y-4 shadow-2xl max-h-[80vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
              <h3 className="font-serif font-bold text-base text-[var(--text-primary)]">
                Your Notes on {book.title}
              </h3>
              <button
                onClick={() => setIsNotesDrawerOpen(false)}
                className="text-xs font-bold text-[var(--text-muted)] hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3">
              {bookNotes.map((n) => (
                <div
                  key={n.id}
                  className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 space-y-2"
                >
                  {n.title && (
                    <h4 className="font-serif font-bold text-sm text-[var(--text-primary)]">
                      {n.title}
                    </h4>
                  )}
                  <p className="text-xs text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed">
                    {n.body}
                  </p>
                  {n.audioDataUrl && (
                    <audio
                      src={n.audioDataUrl}
                      controls
                      className="w-full h-8 mt-2"
                    />
                  )}
                  <div className="text-[10px] text-[var(--text-muted)] flex items-center justify-between">
                    <span>
                      {new Date(n.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                    {n.isVoiceNote && (
                      <span className="text-[var(--accent-primary)] font-semibold">
                        Voice Note
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
