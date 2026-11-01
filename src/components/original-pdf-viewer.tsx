'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Play,
  Pause,
  Download,
  Check,
  Loader2,
  BookOpen,
  Highlighter,
  Trash2,
  X,
  Copy,
  Volume2,
  VolumeX,
  RotateCw,
  LayoutTemplate,
  ListOrdered,
  Search,
} from 'lucide-react';
import { db, type Book, type Highlight, type HighlightColor } from '@/db/schema';
import { useTts } from '@/lib/use-tts';
import {
  downloadBookToShelf,
  isBookDownloaded,
  getBookPdfUrl,
} from '@/modules/library/offline-books';
import { primeSpeechAndAudio } from '@/lib/sound-feedback';

interface OriginalPdfViewerProps {
  book: Book;
  initialPage?: number;
  onPageChange?: (page: number, totalPages: number) => void;
}

export interface PdfChapter {
  title: string;
  pageNumber: number;
}

const HIGHLIGHT_COLOR_CONFIG: Array<{
  id: HighlightColor;
  label: string;
  meaning: string;
  dotBg: string;
  overlayClass: string;
  borderClass: string;
}> = [
  {
    id: 'gold',
    label: 'Gold',
    meaning: 'Revelation & Glory',
    dotBg: 'bg-amber-400',
    overlayClass: 'bg-amber-400/35 hover:bg-amber-400/50',
    borderClass: 'border-b-2 border-amber-500/80',
  },
  {
    id: 'green',
    label: 'Green',
    meaning: 'Faith & Life',
    dotBg: 'bg-emerald-400',
    overlayClass: 'bg-emerald-400/35 hover:bg-emerald-400/50',
    borderClass: 'border-b-2 border-emerald-500/80',
  },
  {
    id: 'blue',
    label: 'Blue',
    meaning: 'Peace & Comfort',
    dotBg: 'bg-sky-400',
    overlayClass: 'bg-sky-400/35 hover:bg-sky-400/50',
    borderClass: 'border-b-2 border-sky-500/80',
  },
  {
    id: 'rose',
    label: 'Rose',
    meaning: 'Love & Grace',
    dotBg: 'bg-rose-400',
    overlayClass: 'bg-rose-400/35 hover:bg-rose-400/50',
    borderClass: 'border-b-2 border-rose-500/80',
  },
  {
    id: 'purple',
    label: 'Purple',
    meaning: 'Wisdom & Prayer',
    dotBg: 'bg-purple-400',
    overlayClass: 'bg-purple-400/35 hover:bg-purple-400/50',
    borderClass: 'border-b-2 border-purple-500/80',
  },
];

const COLOR_MAP = new Map(HIGHLIGHT_COLOR_CONFIG.map((c) => [c.id, c]));

interface SelectionState {
  text: string;
  rects: Array<{ x: number; y: number; width: number; height: number }>;
  position: { top: number; left: number };
}

/**
 * Fuzzy matches the target sentence or highlight quote inside a list of page paragraphs
 * to determine the exact paragraph index to begin speech from.
 */
function findStartingParagraphIndex(paragraphs: string[], targetText: string): number {
  if (!targetText || paragraphs.length === 0) return 0;
  const cleanTarget = targetText
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleanTarget) return 0;

  const targetWords = cleanTarget.split(' ').filter((w) => w.length > 2);
  const firstSnippet = targetWords.slice(0, 4).join(' ');

  for (let i = 0; i < paragraphs.length; i++) {
    const cleanPara = paragraphs[i]
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (firstSnippet && cleanPara.includes(firstSnippet)) {
      return i;
    }
    if (cleanPara.includes(cleanTarget) || cleanTarget.includes(cleanPara)) {
      return i;
    }
  }

  // Fallback: match highest word overlap
  let bestIdx = 0;
  let maxMatches = 0;
  for (let i = 0; i < paragraphs.length; i++) {
    const cleanPara = paragraphs[i].toLowerCase();
    const matches = targetWords.filter((w) => cleanPara.includes(w)).length;
    if (matches > maxMatches) {
      maxMatches = matches;
      bestIdx = i;
    }
  }

  return bestIdx;
}

export function OriginalPdfViewer({
  book,
  initialPage = 1,
  onPageChange,
}: OriginalPdfViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pageContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textLayerRef = useRef<HTMLDivElement | null>(null);

  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [numPages, setNumPages] = useState<number>(book.pageCount || 1);
  const [currentPage, setCurrentPage] = useState<number>(Math.max(1, initialPage));
  const [scale, setScale] = useState<number>(1.2);
  const [loading, setLoading] = useState<boolean>(true);
  const [rendering, setRendering] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [inAppFrameMode, setInAppFrameMode] = useState<boolean>(false);
  const [inAppFrameUrl, setInAppFrameUrl] = useState<string>('');
  const [retryNonce, setRetryNonce] = useState<number>(0);

  // Table of Contents & Chapters state
  const [chapters, setChapters] = useState<PdfChapter[]>([]);
  const [isChaptersDrawerOpen, setIsChaptersDrawerOpen] = useState<boolean>(false);
  const [chapterSearchQuery, setChapterSearchQuery] = useState<string>('');
  const [autoAdvanceChapter, setAutoAdvanceChapter] = useState<boolean>(true);
  const [autoAdvanceCountdown, setAutoAdvanceCountdown] = useState<number | null>(null);

  // Compute chapter boundaries based on current page
  const currentChapterIndex = chapters.findIndex((ch, idx) => {
    const nextCh = chapters[idx + 1];
    if (!nextCh) return currentPage >= ch.pageNumber;
    return currentPage >= ch.pageNumber && currentPage < nextCh.pageNumber;
  });

  const currentChapter: PdfChapter | null =
    currentChapterIndex >= 0 ? chapters[currentChapterIndex] : chapters[0] ?? null;

  const nextChapter: PdfChapter | null =
    currentChapterIndex >= 0 && currentChapterIndex < chapters.length - 1
      ? chapters[currentChapterIndex + 1]
      : null;

  const prevChapter: PdfChapter | null =
    currentChapterIndex > 0 ? chapters[currentChapterIndex - 1] : null;

  const currentChapterEndPage: number = nextChapter
    ? Math.max(currentChapter?.pageNumber || 1, nextChapter.pageNumber - 1)
    : numPages;

  const isLastPageOfChapter = Boolean(
    nextChapter && currentPage >= currentChapterEndPage
  );

  // Page dimensions (px)
  const [pageSize, setPageSize] = useState<{ width: number; height: number }>({
    width: 600,
    height: 800,
  });

  // Offline download state
  const [isDownloaded, setIsDownloaded] = useState<boolean>(false);
  const [downloading, setDownloading] = useState<boolean>(false);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);

  // Fullscreen state
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Highlights state
  const [bookHighlights, setBookHighlights] = useState<Highlight[]>([]);
  const [selectionData, setSelectionData] = useState<SelectionState | null>(null);
  const [selectedHighlight, setSelectedHighlight] = useState<Highlight | null>(null);
  const [isHighlightsDrawerOpen, setIsHighlightsDrawerOpen] = useState<boolean>(false);
  const [filterColor, setFilterColor] = useState<HighlightColor | 'all'>('all');
  const [copiedQuoteId, setCopiedQuoteId] = useState<string | null>(null);

  // Voice Reader state
  const tts = useTts();
  const isSpeaking = tts.state === 'speaking';
  const isPaused = tts.state === 'paused';
  const [isReadingCurrentPage, setIsReadingCurrentPage] = useState<boolean>(false);
  const [continuousReading, setContinuousReading] = useState<boolean>(false);
  const [pageTextParagraphs, setPageTextParagraphs] = useState<string[]>([]);
  const pendingReadTargetRef = useRef<{ page: number; snippet: string } | null>(null);
  const chaptersRef = useRef(chapters);
  chaptersRef.current = chapters;
  const continuousReadingRef = useRef(continuousReading);
  continuousReadingRef.current = continuousReading;
  const bookRef = useRef(book);
  bookRef.current = book;
  const ttsRef = useRef(tts);
  ttsRef.current = tts;
  const prevTtsStateRef = useRef<string>(tts.state);

  // Load book highlights from Dexie on mount & when book changes
  useEffect(() => {
    void (async () => {
      try {
        const all = await db.highlights
          .filter(
            (h) =>
              !h.deletedAt &&
              (h.bookId === book.id ||
                (h.anchor.type === 'pdf' && h.anchor.bookId === book.id) ||
                (h.anchor.type === 'book' && h.anchor.bookId === book.id))
          )
          .toArray();
        setBookHighlights(all);
      } catch {
        setBookHighlights([]);
      }
    })();
  }, [book.id]);

  // Check offline status on mount
  useEffect(() => {
    void (async () => {
      const downloaded = await isBookDownloaded(book.id);
      setIsDownloaded(downloaded);
    })();
  }, [book.id]);

  // Load PDF Document safely with local same-origin worker & fonts
  useEffect(() => {
    let isCancelled = false;
    let localBlobUrl: string | null = null;

    const loadPdf = async () => {
      try {
        setLoading(true);
        setError(null);

        // Dynamically import PDF.js
        const pdfjs = await import('pdfjs-dist');

        // Configure worker to load from same origin (satisfies CSP worker-src 'self' blob:)
        if (typeof window !== 'undefined') {
          pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
        }

        // Fetch PDF binary data directly
        let pdfData: ArrayBuffer;
        const offlineFile = await db.bookFiles.get(book.id).catch(() => null);

        if (offlineFile && offlineFile.pdfBuffer && offlineFile.pdfBuffer.byteLength > 0) {
          pdfData = offlineFile.pdfBuffer;
          const blob = new Blob([pdfData], { type: 'application/pdf' });
          localBlobUrl = URL.createObjectURL(blob);
          setInAppFrameUrl(localBlobUrl);
        } else {
          const remoteUrl = getBookPdfUrl(book);

          const response = await fetch(remoteUrl);
          if (!response.ok) {
            if (response.status === 404) {
              throw new Error('This book is currently unavailable in the library.');
            }
            throw new Error(`Failed to load PDF (${response.status})`);
          }
          pdfData = await response.arrayBuffer();
          // Verify valid PDF header signature
          const head = new Uint8Array(pdfData.slice(0, 5));
          const sig = String.fromCharCode(...head);
          if (!sig.startsWith('%PDF')) {
            throw new Error('The file for this book is unavailable or corrupted.');
          }
          const blob = new Blob([pdfData], { type: 'application/pdf' });
          localBlobUrl = URL.createObjectURL(blob);
          setInAppFrameUrl(localBlobUrl);
        }

        if (isCancelled) return;

        // Parse document with local cmaps and standard fonts
        const loadingTask = pdfjs.getDocument({
          data: pdfData,
          cMapUrl: '/pdfjs/cmaps/',
          cMapPacked: true,
          standardFontDataUrl: '/pdfjs/standard_fonts/',
          isEvalSupported: false,
        });

        const doc = await loadingTask.promise;
        if (isCancelled) return;

        setPdfDoc(doc);
        setNumPages(doc.numPages);

        // Extract Chapter Table of Contents from PDF Bookmarks / Outline
        try {
          const outline = await doc.getOutline();
          let parsedChapters: PdfChapter[] = [];

          if (outline && outline.length > 0) {
            for (const item of outline) {
              try {
                let dest = item.dest;
                if (typeof dest === 'string') {
                  dest = await doc.getDestination(dest);
                }
                if (Array.isArray(dest) && dest[0]) {
                  const pageIdx = await doc.getPageIndex(dest[0]);
                  parsedChapters.push({
                    title: item.title,
                    pageNumber: pageIdx + 1,
                  });
                }
              } catch {
                // Continue
              }
            }
          }

          if (parsedChapters.length === 0) {
            // Fallback 1: load structured chapter titles from manifest data
            const res = await fetch(`/books-data/books/${book.id}.json`).catch(() => null);
            if (res && res.ok) {
              const data = await res.json();
              if (Array.isArray(data.chapters) && data.chapters.length > 0) {
                const totalCh = data.chapters.length;
                const totalP = doc.numPages;
                parsedChapters = data.chapters.map((c: any, i: number) => ({
                  title: c.title || `Chapter ${i + 1}`,
                  pageNumber: Math.max(1, Math.min(totalP, Math.round((i / totalCh) * totalP) + 1)),
                }));
              }
            }
          }

          // Fallback 2: generate logical chapters from book.chapterCount or page length
          if (parsedChapters.length === 0) {
            const count = Math.max(1, book.chapterCount || Math.ceil(doc.numPages / 12));
            const totalP = doc.numPages;
            for (let i = 0; i < count; i++) {
              parsedChapters.push({
                title: `Chapter ${i + 1}`,
                pageNumber: Math.max(1, Math.min(totalP, Math.round((i / count) * totalP) + 1)),
              });
            }
          }

          // Sort and deduplicate chapters by page number
          parsedChapters.sort((a, b) => a.pageNumber - b.pageNumber);
          const deduped: PdfChapter[] = [];
          for (const ch of parsedChapters) {
            if (deduped.length === 0 || deduped[deduped.length - 1].pageNumber !== ch.pageNumber) {
              deduped.push(ch);
            }
          }
          setChapters(deduped);
        } catch {
          // Ignore outline extraction error
        }

        setLoading(false);
      } catch (err: unknown) {
        if (isCancelled) return;
        const msg = err instanceof Error ? err.message : 'Could not load PDF document';
        console.error('Failed to load PDF document:', err);
        setError(msg);
        setLoading(false);
      }
    };

    void loadPdf();

    return () => {
      isCancelled = true;
      if (localBlobUrl) {
        URL.revokeObjectURL(localBlobUrl);
      }
    };
  }, [book, retryNonce]);

  // Render current page onto Canvas and attach TextLayer
  const renderPage = useCallback(
    async (pageNum: number) => {
      if (!pdfDoc || !canvasRef.current) return;
      try {
        setRendering(true);
        setSelectionData(null);
        setSelectedHighlight(null);

        const page = await pdfDoc.getPage(pageNum);
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Auto calculate scale for container width
        let currentScale = scale;
        if (containerRef.current) {
          const containerWidth = containerRef.current.clientWidth - 32;
          const unscaledViewport = page.getViewport({ scale: 1 });
          if (containerWidth > 0 && unscaledViewport.width > 0) {
            if (window.innerWidth < 640) {
              currentScale = Math.min(scale, containerWidth / unscaledViewport.width);
            }
          }
        }

        const dpr = window.devicePixelRatio || 1;
        const viewport = page.getViewport({ scale: currentScale });

        const displayWidth = Math.floor(viewport.width);
        const displayHeight = Math.floor(viewport.height);

        setPageSize({ width: displayWidth, height: displayHeight });

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${displayWidth}px`;
        canvas.style.height = `${displayHeight}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const renderContext = {
          canvasContext: ctx,
          viewport,
        };

        await page.render(renderContext).promise;

        // Render PDF.js TextLayer over canvas so text is selectable
        const textContent = await page.getTextContent();
        if (textLayerRef.current) {
          textLayerRef.current.innerHTML = '';
          textLayerRef.current.style.width = `${displayWidth}px`;
          textLayerRef.current.style.height = `${displayHeight}px`;

          const pdfjs = await import('pdfjs-dist');
          if (pdfjs.TextLayer) {
            const textLayer = new pdfjs.TextLayer({
              textContentSource: textContent,
              container: textLayerRef.current,
              viewport,
            });
            await textLayer.render();
          }
        }

        // Extract sentences/paragraphs for Voice Reader (TTS)
        const rawStrings: string[] = [];
        for (const item of textContent.items) {
          if ('str' in item && typeof item.str === 'string') {
            const trimmed = item.str.trim();
            if (trimmed) rawStrings.push(trimmed);
          }
        }

        const fullPageText = rawStrings.join(' ').replace(/\s+/g, ' ').trim();
        const paras = fullPageText
          ? fullPageText
              .split(/(?<=[.!?])\s+/)
              .filter((s) => s.trim().length > 0)
          : [];
        setPageTextParagraphs(paras);
        setRendering(false);
        onPageChange?.(pageNum, pdfDoc.numPages);

        // Check if there is an active voice reading request for this newly loaded page!
        if (pendingReadTargetRef.current && pendingReadTargetRef.current.page === pageNum) {
          const req = pendingReadTargetRef.current;
          pendingReadTargetRef.current = null;

          if (paras.length === 0) {
            // If this page has no text (e.g. blank page or illustration), skip to next page
            if (pageNum < pdfDoc.numPages && continuousReadingRef.current) {
              pendingReadTargetRef.current = { page: pageNum + 1, snippet: '__PAGE_TOP__' };
              setTimeout(() => {
                setCurrentPage(pageNum + 1);
              }, 400);
            }
          } else {
            let parasToSpeak = paras;
            if (req.snippet && req.snippet !== '__PAGE_TOP__') {
              const startIdx = findStartingParagraphIndex(paras, req.snippet);
              parasToSpeak = paras.slice(startIdx);
            }

            if (parasToSpeak.length > 0) {
              setIsReadingCurrentPage(true);
              setContinuousReading(true);

              const currentChList = chaptersRef.current;
              const activeCh = currentChList.find((c, idx) => {
                const nextC = currentChList[idx + 1];
                if (!nextC) return pageNum >= c.pageNumber;
                return pageNum >= c.pageNumber && pageNum < nextC.pageNumber;
              });

              void ttsRef.current.speakParagraphs({
                title: activeCh ? `${bookRef.current.title} — ${activeCh.title}` : `${bookRef.current.title} (Page ${pageNum})`,
                subtitle: bookRef.current.author || 'Christian Classics',
                sourceKind: 'book',
                sourceId: bookRef.current.id,
                chapterIndex: activeCh?.pageNumber || pageNum,
                paragraphs: parasToSpeak,
              });
            }
          }
        }
      } catch (err) {
        console.warn('Error rendering PDF page:', err);
        setRendering(false);
      }
    },
    [pdfDoc, scale, onPageChange]
  );

  useEffect(() => {
    if (pdfDoc && !inAppFrameMode) {
      void renderPage(currentPage);
    }
  }, [pdfDoc, currentPage, scale, inAppFrameMode, renderPage]);

  // Handle continuous reading auto-page-turn across pages & chapters
  useEffect(() => {
    const prevState = prevTtsStateRef.current;
    prevTtsStateRef.current = tts.state;

    if (prevState === 'speaking' && tts.state === 'idle' && continuousReading) {
      if (currentPage < numPages) {
        // Find if this was the last page of the current chapter
        const nextCh = chapters.find((c) => c.pageNumber > currentPage);
        const isEndOfChapter = nextCh && currentPage >= nextCh.pageNumber - 1;

        let targetPage = currentPage + 1;
        // If at the end of a chapter and autoAdvanceChapter is enabled, jump directly to the next chapter!
        if (isEndOfChapter && nextCh && autoAdvanceChapter) {
          targetPage = nextCh.pageNumber;
        }

        // Set the pending read target for the NEW page before triggering page turn
        pendingReadTargetRef.current = { page: targetPage, snippet: '__PAGE_TOP__' };
        setCurrentPage(targetPage);
      } else {
        setContinuousReading(false);
        setIsReadingCurrentPage(false);
      }
    }
  }, [tts.state, continuousReading, currentPage, numPages, chapters, autoAdvanceChapter]);

  // Handle auto-advance countdown when reaching the last page of a chapter in visual reading
  useEffect(() => {
    if (isLastPageOfChapter && nextChapter && autoAdvanceChapter && !isSpeaking && !inAppFrameMode) {
      setAutoAdvanceCountdown(5);
      const timer = setInterval(() => {
        setAutoAdvanceCountdown((prev) => {
          if (prev === null) return null;
          if (prev <= 1) {
            clearInterval(timer);
            setCurrentPage(nextChapter.pageNumber);
            return null;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    } else {
      setAutoAdvanceCountdown(null);
    }
  }, [isLastPageOfChapter, nextChapter, autoAdvanceChapter, isSpeaking, inAppFrameMode]);

  // Handle user selecting text across the TextLayer
  const handleTextSelection = () => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) {
      return;
    }

    const text = selection.toString().trim();
    if (!text || text.length < 2) {
      return;
    }

    const range = selection.getRangeAt(0);
    const container = pageContainerRef.current;
    if (!container) return;

    const containerRect = container.getBoundingClientRect();
    const rawRects = Array.from(range.getClientRects());
    if (rawRects.length === 0) return;

    // Convert raw client rects to normalized 0..1 coordinates relative to page container
    const normalizedRects = rawRects
      .filter((r) => r.width > 2 && r.height > 2)
      .map((r) => ({
        x: Math.max(0, Math.min(1, (r.left - containerRect.left) / containerRect.width)),
        y: Math.max(0, Math.min(1, (r.top - containerRect.top) / containerRect.height)),
        width: Math.min(1, r.width / containerRect.width),
        height: Math.min(1, r.height / containerRect.height),
      }));

    if (normalizedRects.length === 0) return;

    const firstRect = rawRects[0];
    const topPos = Math.max(8, firstRect.top - containerRect.top - 54);
    const centerLeft = firstRect.left + firstRect.width / 2 - containerRect.left;
    const leftPos = Math.max(140, Math.min(centerLeft, containerRect.width - 140));

    setSelectionData({
      text,
      rects: normalizedRects,
      position: { top: topPos, left: leftPos },
    });
  };

  // Clear selection floating toolbar on clicks outside
  useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (
        !target.closest('.selection-toolbar') &&
        !target.closest('.highlight-card') &&
        !target.closest('.textLayer')
      ) {
        setSelectionData(null);
      }
    };
    document.addEventListener('mousedown', handleDocumentClick);
    return () => document.removeEventListener('mousedown', handleDocumentClick);
  }, []);

  // Keyboard navigation (Left / Right arrow keys)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        handlePrevPage();
      } else if (e.key === 'ArrowRight') {
        handleNextPage();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentPage, numPages]);

  // Page navigation handlers
  const handlePrevPage = () => {
    if (currentPage > 1) {
      pendingReadTargetRef.current = null;
      const prev = currentPage - 1;
      setCurrentPage(prev);
      if (isSpeaking) {
        tts.stop();
        setIsReadingCurrentPage(false);
        setContinuousReading(false);
      }
    }
  };

  const handleNextPage = () => {
    if (currentPage < numPages) {
      pendingReadTargetRef.current = null;
      const next = currentPage + 1;
      setCurrentPage(next);
      if (isSpeaking) {
        tts.stop();
        setIsReadingCurrentPage(false);
        setContinuousReading(false);
      }
    }
  };

  const handleNextChapter = (startVoice = false) => {
    if (!nextChapter) return;
    setAutoAdvanceCountdown(null);
    if (isSpeaking || startVoice) {
      tts.stop();
      pendingReadTargetRef.current = { page: nextChapter.pageNumber, snippet: '__PAGE_TOP__' };
      setContinuousReading(true);
    } else {
      pendingReadTargetRef.current = null;
    }
    setCurrentPage(nextChapter.pageNumber);
  };

  const handlePrevChapter = (startVoice = false) => {
    if (!prevChapter) return;
    setAutoAdvanceCountdown(null);
    if (isSpeaking || startVoice) {
      tts.stop();
      pendingReadTargetRef.current = { page: prevChapter.pageNumber, snippet: '__PAGE_TOP__' };
      setContinuousReading(true);
    } else {
      pendingReadTargetRef.current = null;
    }
    setCurrentPage(prevChapter.pageNumber);
  };

  const handlePageSelect = (pageStr: string) => {
    const p = parseInt(pageStr, 10);
    if (!isNaN(p) && p >= 1 && p <= numPages) {
      pendingReadTargetRef.current = null;
      setCurrentPage(p);
      if (isSpeaking) {
        tts.stop();
        setIsReadingCurrentPage(false);
        setContinuousReading(false);
      }
    }
  };

  // Zoom handlers
  const handleZoomIn = () => setScale((s) => Math.min(3.0, s + 0.2));
  const handleZoomOut = () => setScale((s) => Math.max(0.6, s - 0.2));
  const handleZoomReset = () => setScale(1.2);

  // Fullscreen handler
  const handleToggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  // Apply a highlight color to current selection
  const handleApplyHighlight = async (color: HighlightColor) => {
    if (!selectionData || !book) return;

    const newHighlight: Highlight = {
      id: `hl-pdf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      anchor: {
        type: 'pdf',
        bookId: book.id,
        bookTitle: book.title,
        pageNumber: currentPage,
        quote: selectionData.text,
        rects: selectionData.rects,
      },
      color,
      bookId: book.id,
      pageNumber: currentPage,
      selectedText: selectionData.text,
      rects: selectionData.rects,
      updatedAt: Date.now(),
      dirty: 1,
    };

    await db.highlights.put(newHighlight);
    setBookHighlights((prev) => [newHighlight, ...prev]);
    setSelectionData(null);
    window.getSelection()?.removeAllRanges();
  };

  // Update existing highlight color
  const handleChangeHighlightColor = async (hl: Highlight, newColor: HighlightColor) => {
    const updated: Highlight = {
      ...hl,
      color: newColor,
      updatedAt: Date.now(),
      dirty: 1,
    };
    await db.highlights.put(updated);
    setBookHighlights((prev) => prev.map((item) => (item.id === hl.id ? updated : item)));
    setSelectedHighlight(updated);
  };

  // Delete a highlight
  const handleDeleteHighlight = async (highlightId: string) => {
    await db.highlights.delete(highlightId);
    setBookHighlights((prev) => prev.filter((item) => item.id !== highlightId));
    setSelectedHighlight(null);
  };

  /**
   * PRIMARY FEATURE: Read continuously starting from a specific sentence/quote
   * on the current page or on another page (e.g. from a highlighted quote).
   */
  const handleStartReadingFromText = async (targetText: string, targetPage?: number) => {
    primeSpeechAndAudio();
    const page = targetPage || currentPage;

    if (page !== currentPage) {
      // Navigate to the target page first; renderPage will trigger speech once paragraphs are loaded
      tts.stop();
      pendingReadTargetRef.current = { page, snippet: targetText };
      setContinuousReading(true);
      setCurrentPage(page);
      return;
    }

    if (pageTextParagraphs.length === 0) return;

    const startIdx = findStartingParagraphIndex(pageTextParagraphs, targetText);
    const remaining = pageTextParagraphs.slice(startIdx);

    setIsReadingCurrentPage(true);
    setContinuousReading(true);

    await tts.speakParagraphs({
      title: `${book.title} (Page ${currentPage})`,
      subtitle: book.author || 'Christian Classics',
      sourceKind: 'book',
      sourceId: book.id,
      chapterIndex: currentPage,
      paragraphs: remaining.length > 0 ? remaining : pageTextParagraphs,
    });
  };

  /**
   * PRIMARY FEATURE: Read starting from a specific Chapter
   */
  const handleStartReadingChapter = async (chapter: PdfChapter) => {
    primeSpeechAndAudio();
    setIsChaptersDrawerOpen(false);

    if (chapter.pageNumber !== currentPage) {
      tts.stop();
      pendingReadTargetRef.current = { page: chapter.pageNumber, snippet: '__PAGE_TOP__' };
      setContinuousReading(true);
      setCurrentPage(chapter.pageNumber);
      return;
    }

    if (pageTextParagraphs.length === 0) return;

    setIsReadingCurrentPage(true);
    setContinuousReading(true);

    await tts.speakParagraphs({
      title: `${book.title} — ${chapter.title}`,
      subtitle: book.author || 'Christian Classics',
      sourceKind: 'book',
      sourceId: book.id,
      chapterIndex: chapter.pageNumber,
      paragraphs: pageTextParagraphs,
    });
  };

  // Read single isolated quote snippet
  const handleReadSingleQuote = async (textToSpeak: string) => {
    if (!textToSpeak) return;
    primeSpeechAndAudio();
    setSelectionData(null);
    window.getSelection()?.removeAllRanges();

    await tts.speakParagraphs({
      title: `${book.title} (Page ${currentPage})`,
      subtitle: 'Selected Passage',
      sourceKind: 'book',
      sourceId: book.id,
      chapterIndex: currentPage,
      paragraphs: [textToSpeak],
    });
  };

  // Copy selected text
  const handleCopySelectedText = async () => {
    if (!selectionData?.text) return;
    try {
      await navigator.clipboard.writeText(selectionData.text);
      setSelectionData(null);
    } catch {
      // Fallback
    }
  };

  // Voice Reader (TTS) toggle for current page
  const handleToggleVoiceReader = async () => {
    primeSpeechAndAudio();

    if (isSpeaking && isReadingCurrentPage) {
      tts.pause();
      setIsReadingCurrentPage(false);
      return;
    }

    if (isPaused && isReadingCurrentPage) {
      tts.resume();
      setIsReadingCurrentPage(true);
      return;
    }

    if (pageTextParagraphs.length === 0) return;

    setIsReadingCurrentPage(true);
    setContinuousReading(true);

    await tts.speakParagraphs({
      title: `${book.title} (Page ${currentPage})`,
      subtitle: book.author || 'Christian Classics',
      sourceKind: 'book',
      sourceId: book.id,
      chapterIndex: currentPage,
      paragraphs: pageTextParagraphs,
    });
  };

  const handleStopVoiceReader = () => {
    pendingReadTargetRef.current = null;
    tts.stop();
    setIsReadingCurrentPage(false);
    setContinuousReading(false);
  };

  // Download PDF to Shelf for 100% offline access
  const handleDownloadToShelf = async () => {
    if (isDownloaded || downloading) return;
    setDownloading(true);
    setDownloadProgress(10);

    const result = await downloadBookToShelf(book, (p) => {
      setDownloadProgress(p);
    });

    if (result.success) {
      setIsDownloaded(true);
      setDownloading(false);
    } else {
      alert(`Could not download book for offline reading: ${result.error}`);
      setDownloading(false);
    }
  };

  // Highlights on the current page
  const currentPageHighlights = bookHighlights.filter((h) => {
    if (h.pageNumber === currentPage) return true;
    if (h.anchor.type === 'pdf' && h.anchor.pageNumber === currentPage) return true;
    return false;
  });

  // Filtered highlights for drawer
  const drawerHighlights = bookHighlights.filter((h) => {
    if (filterColor === 'all') return true;
    return h.color === filterColor;
  });

  // Filtered chapters for table of contents
  const filteredChapters = chapters.filter((c) => {
    if (!chapterSearchQuery.trim()) return true;
    return c.title.toLowerCase().includes(chapterSearchQuery.toLowerCase());
  });

  return (
    <div
      ref={containerRef}
      className={`flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)] rounded-2xl overflow-hidden border border-[var(--border-subtle)] shadow-xl ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none' : 'w-full'
      }`}
    >
      {/* Top Floating Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 bg-[var(--bg-elevated)]/95 backdrop-blur-md border-b border-[var(--border-subtle)]">
        {/* Left: Page Navigation */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={handlePrevPage}
            disabled={currentPage <= 1 || loading || inAppFrameMode}
            className="touch-target p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:bg-[var(--border-subtle)] disabled:opacity-40 transition-colors"
            title="Previous Page (Left Arrow)"
            aria-label="Previous Page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
            <input
              type="number"
              min={1}
              max={numPages}
              value={currentPage}
              disabled={inAppFrameMode}
              onChange={(e) => handlePageSelect(e.target.value)}
              className="w-10 bg-transparent text-center font-bold outline-none focus:text-[var(--accent-gold)] disabled:opacity-50"
              aria-label="Current page number"
            />
            <span className="text-[var(--text-muted)]">/ {numPages}</span>
          </div>

          <button
            onClick={handleNextPage}
            disabled={currentPage >= numPages || loading || inAppFrameMode}
            className="touch-target p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:bg-[var(--border-subtle)] disabled:opacity-40 transition-colors"
            title="Next Page (Right Arrow)"
            aria-label="Next Page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Center: VoxChronos Studio Voice Reader */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleToggleVoiceReader}
            disabled={loading || pageTextParagraphs.length === 0}
            className={`touch-target px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 transition-all shadow-sm ${
              isSpeaking && isReadingCurrentPage
                ? 'btn-sanctuary-cedar text-white'
                : 'btn-sanctuary-gold text-white'
            } disabled:opacity-40`}
            title={
              isSpeaking && isReadingCurrentPage
                ? 'Pause Voice Reader'
                : 'Listen to this page with Neural Voice'
            }
          >
            {isSpeaking && isReadingCurrentPage ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Pause Voice</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Read Page</span>
              </>
            )}
          </button>

          {isSpeaking && (
            <button
              onClick={handleStopVoiceReader}
              className="p-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 text-xs font-bold transition-colors"
              title="Stop playback"
            >
              <VolumeX className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Voice Gender Toggle & Voice Selector */}
          <button
            type="button"
            onClick={() => {
              const cycle: Record<'male' | 'female' | 'system', 'male' | 'female' | 'system'> = {
                male: 'female',
                female: 'system',
                system: 'male',
              };
              const next = cycle[tts.voiceGender] || 'male';
              tts.changeVoiceGender(next);
              if (next === 'male') {
                tts.changeVoice('preset:caleb-pastor');
              } else if (next === 'female') {
                tts.changeVoice('preset:hannah-teacher');
              }
            }}
            className={`text-[11px] font-bold px-2 py-1 rounded-lg border hidden md:inline-flex items-center gap-1 transition-all ${
              tts.voiceGender === 'male'
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]'
            }`}
            title={`Voice Gender: ${tts.voiceGender === 'male' ? 'Strict Male Only' : tts.voiceGender === 'female' ? 'Female' : 'All'} (tap to switch)`}
          >
            <span>
              {tts.voiceGender === 'male'
                ? '🎙️ ♂️ Male'
                : tts.voiceGender === 'female'
                ? '🌸 ♀️ Female'
                : '🌐 All'}
            </span>
          </button>

          <select
            value={tts.voiceURI}
            onChange={(e) => tts.changeVoice(e.target.value)}
            className="text-[11px] font-semibold bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-lg px-2 py-1 outline-none text-[var(--text-secondary)] hidden md:inline-block max-w-[170px] truncate"
            aria-label="Select voice"
          >
            {tts.voices.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name}
              </option>
            ))}
          </select>
        </div>

        {/* Right: Chapters, Highlights, Zoom & Download */}
        <div className="flex items-center gap-1.5">
          {/* Chapters & Table of Contents Button */}
          {chapters.length > 0 && (
            <button
              onClick={() => setIsChaptersDrawerOpen(true)}
              className="touch-target px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-xs font-bold flex items-center gap-1.5 transition-colors"
              title="Table of Contents & Chapters"
            >
              <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span className="hidden sm:inline">Chapters</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[var(--accent-primary)] text-white font-extrabold">
                {chapters.length}
              </span>
            </button>
          )}

          {/* Highlights Drawer Button */}
          <button
            onClick={() => setIsHighlightsDrawerOpen(true)}
            className="touch-target px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-gold)] text-xs font-bold flex items-center gap-1.5 transition-colors"
            title="View all book highlights"
          >
            <Highlighter className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
            <span className="hidden sm:inline">Highlights</span>
            {bookHighlights.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[var(--accent-gold)] text-black font-extrabold">
                {bookHighlights.length}
              </span>
            )}
          </button>

          {/* In-App Frame / Canvas Mode Toggle */}
          {inAppFrameUrl && (
            <button
              onClick={() => setInAppFrameMode(!inAppFrameMode)}
              className={`p-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                inAppFrameMode
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
              title={inAppFrameMode ? 'Switch to Interactive Canvas View' : 'Switch to In-App Document Frame'}
            >
              <LayoutTemplate className="w-4 h-4" />
            </button>
          )}

          {/* Zoom Controls */}
          {!inAppFrameMode && (
            <>
              <button
                onClick={handleZoomOut}
                className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
                title="Zoom Out"
                aria-label="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>

              <button
                onClick={handleZoomReset}
                className="px-2 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[11px] font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
                title="Reset Zoom"
              >
                {Math.round(scale * 100)}%
              </button>

              <button
                onClick={handleZoomIn}
                className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
                title="Zoom In"
                aria-label="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </>
          )}

          {/* Fullscreen */}
          <button
            onClick={handleToggleFullscreen}
            className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors hidden sm:inline-flex"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            aria-label="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {/* Download to Shelf (Offline) */}
          <button
            onClick={handleDownloadToShelf}
            disabled={isDownloaded || downloading}
            className={`touch-target px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
              isDownloaded
                ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                : 'border border-[var(--border-elevated)] bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]'
            }`}
            title={
              isDownloaded
                ? 'Saved on your shelf for offline reading'
                : 'Download to My Shelf for offline reading'
            }
          >
            {downloading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{downloadProgress}%</span>
              </>
            ) : isDownloaded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Offline Ready</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Save to Shelf</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Chapter Navigation & Auto-Next Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-[var(--bg-secondary)]/90 border-b border-[var(--border-subtle)] text-xs">
        {/* Previous Chapter Button */}
        <button
          onClick={() => handlePrevChapter(isSpeaking)}
          disabled={!prevChapter || inAppFrameMode}
          className="touch-target inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] disabled:opacity-30 disabled:pointer-events-none transition-colors font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          title={prevChapter ? `Previous: ${prevChapter.title} (Page ${prevChapter.pageNumber})` : 'No previous chapter'}
        >
          <ChevronsLeft className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          <span className="hidden sm:inline">Prev Chapter</span>
        </button>

        {/* Current Chapter Badge (Click to open Table of Contents) */}
        <button
          onClick={() => setIsChaptersDrawerOpen(true)}
          className="touch-target inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--accent-soft)] border border-[var(--accent-primary)]/40 text-[var(--accent-primary)] font-bold hover:bg-[var(--accent-soft)]/80 transition-all max-w-[200px] sm:max-w-sm md:max-w-md truncate shadow-xs"
          title="Click to view all chapters & table of contents"
        >
          <BookOpen className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{currentChapter?.title || `Page ${currentPage}`}</span>
        </button>

        <div className="flex items-center gap-2">
          {/* Auto Next Chapter Toggle */}
          <button
            onClick={() => setAutoAdvanceChapter((prev) => !prev)}
            className={`touch-target px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 transition-all ${
              autoAdvanceChapter
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
            title={
              autoAdvanceChapter
                ? 'Auto-Next Chapter is ON: Automatically transitions to the next chapter when previous chapter finishes'
                : 'Auto-Next Chapter is OFF: Click to enable automatic chapter transition'
            }
          >
            <RotateCw className={`w-3 h-3 ${autoAdvanceChapter ? 'text-emerald-400' : 'opacity-40'}`} />
            <span className="hidden md:inline">Auto Next Chapter:</span>
            <span>{autoAdvanceChapter ? 'ON' : 'OFF'}</span>
          </button>

          {/* Next Chapter Button */}
          <button
            onClick={() => handleNextChapter(isSpeaking)}
            disabled={!nextChapter || inAppFrameMode}
            className="touch-target inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] disabled:opacity-30 disabled:pointer-events-none transition-colors font-bold text-[var(--text-primary)] hover:text-[var(--accent-primary)] shadow-xs"
            title={nextChapter ? `Next: ${nextChapter.title} (Page ${nextChapter.pageNumber})` : 'End of book'}
          >
            <span className="hidden sm:inline">Next Chapter</span>
            <ChevronsRight className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          </button>
        </div>
      </div>

      {/* PDF Reading Area */}
      <div className="relative flex-1 min-h-[550px] sm:min-h-[750px] flex items-center justify-center p-3 sm:p-4 bg-[var(--bg-secondary)]/60 overflow-auto select-text">
        {loading && (
          <div className="flex flex-col items-center gap-3 text-center py-24">
            <Loader2 className="w-10 h-10 animate-spin text-[var(--accent-gold)]" />
            <p className="text-sm font-semibold text-[var(--text-secondary)]">
              Opening authentic PDF edition...
            </p>
          </div>
        )}

        {error && !inAppFrameMode && (
          <div className="flex flex-col items-center gap-3 text-center py-16 px-6 max-w-md bg-[var(--bg-elevated)] rounded-2xl border border-[var(--border-subtle)] shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-1">
              <BookOpen className="w-6 h-6" />
            </div>
            <p className="text-sm text-[var(--text-primary)] font-semibold">
              {error}
            </p>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              You can retry loading this book, or return to browse the verified library catalog.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 mt-3">
              <button
                onClick={() => setRetryNonce((n) => n + 1)}
                className="px-4 py-2 rounded-xl btn-sanctuary-gold text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
              {inAppFrameUrl && (
                <button
                  onClick={() => {
                    setError(null);
                    setInAppFrameMode(true);
                  }}
                  className="px-4 py-2 rounded-xl btn-sanctuary-secondary text-[var(--text-primary)] text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>View Inside App</span>
                </button>
              )}
              <Link
                href="/library"
                className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-xs font-bold inline-flex items-center gap-1.5 text-[var(--text-primary)] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>Return to Library</span>
              </Link>
            </div>
          </div>
        )}

        {/* IN-APP FRAME VIEWER: 100% inside app, never external */}
        {inAppFrameMode && inAppFrameUrl && (
          <div className="w-full h-full min-h-[600px] sm:min-h-[750px] flex flex-col rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-white shadow-2xl">
            <iframe
              src={inAppFrameUrl}
              className="w-full flex-1 min-h-[600px] sm:min-h-[750px] border-none"
              title={book.title}
            />
          </div>
        )}

        {/* The Page Container: Houses Canvas + Highlight Overlays + TextLayer */}
        {!loading && !error && !inAppFrameMode && (
          <div
            ref={pageContainerRef}
            className="relative mx-auto shadow-2xl rounded-lg bg-white overflow-hidden transition-opacity duration-200"
            style={{
              width: `${pageSize.width}px`,
              height: `${pageSize.height}px`,
            }}
            onMouseUp={handleTextSelection}
            onTouchEnd={handleTextSelection}
          >
            {/* 1. Canvas Layer */}
            <canvas
              ref={canvasRef}
              className={`block absolute inset-0 ${rendering ? 'opacity-70' : 'opacity-100'}`}
            />

            {/* 2. Highlight Overlay Layer */}
            <div className="absolute inset-0 pointer-events-none z-[1]">
              {currentPageHighlights.map((hl) => {
                const conf = COLOR_MAP.get(hl.color) || HIGHLIGHT_COLOR_CONFIG[0];
                const rectList = hl.rects || (hl.anchor.type === 'pdf' ? hl.anchor.rects : []);
                if (!rectList || rectList.length === 0) return null;

                return (
                  <React.Fragment key={hl.id}>
                    {rectList.map((rect, idx) => (
                      <div
                        key={`${hl.id}-${idx}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedHighlight(hl);
                        }}
                        className={`absolute pointer-events-auto cursor-pointer rounded-xs transition-all ${conf.overlayClass} ${conf.borderClass}`}
                        style={{
                          left: `${rect.x * 100}%`,
                          top: `${rect.y * 100}%`,
                          width: `${rect.width * 100}%`,
                          height: `${rect.height * 100}%`,
                        }}
                        title={`"${hl.selectedText || (hl.anchor.type === 'pdf' ? hl.anchor.quote : '')}" (Tap to read from here or manage)`}
                      />
                    ))}
                  </React.Fragment>
                );
              })}
            </div>

            {/* 3. TextLayer for native selectable text */}
            <div
              ref={textLayerRef}
              className="textLayer absolute inset-0 z-[2]"
            />

            {/* 4. Floating Selection Highlight & "Read From Here" Toolbar */}
            {selectionData && (
              <div
                className="selection-toolbar absolute z-30 -translate-x-1/2 flex items-center gap-1.5 p-1.5 rounded-2xl bg-neutral-900/95 text-white shadow-2xl border border-neutral-700/80 backdrop-blur-md animate-in fade-in zoom-in-95 duration-150"
                style={{
                  top: `${selectionData.position.top}px`,
                  left: `${selectionData.position.left}px`,
                }}
              >
                {/* 5 Color Highlight Buttons */}
                <div className="flex items-center gap-1 pe-1.5 border-e border-neutral-700">
                  {HIGHLIGHT_COLOR_CONFIG.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => handleApplyHighlight(c.id)}
                      className={`w-6 h-6 rounded-full ${c.dotBg} hover:scale-115 active:scale-95 transition-transform flex items-center justify-center shadow-sm`}
                      title={`Highlight with ${c.label} (${c.meaning})`}
                    />
                  ))}
                </div>

                {/* PRIMARY ACTION: Read from here continuously */}
                <button
                  onClick={() => {
                    const text = selectionData.text;
                    setSelectionData(null);
                    window.getSelection()?.removeAllRanges();
                    void handleStartReadingFromText(text, currentPage);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/25 hover:bg-amber-500/40 text-xs font-bold flex items-center gap-1 text-amber-400 transition-colors"
                  title="Start continuous voice reading from this sentence forward"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Read from here</span>
                </button>

                {/* Listen single quote only */}
                <button
                  onClick={() => handleReadSingleQuote(selectionData.text)}
                  className="p-1 rounded-lg hover:bg-neutral-800 text-neutral-300 hover:text-white transition-colors"
                  title="Listen to selected quote snippet only"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>

                {/* Copy Passage */}
                <button
                  onClick={handleCopySelectedText}
                  className="p-1 rounded-lg hover:bg-neutral-800 text-neutral-300 hover:text-white transition-colors"
                  title="Copy text"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>

                {/* Dismiss */}
                <button
                  onClick={() => setSelectionData(null)}
                  className="p-1 rounded-lg hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors"
                  title="Dismiss"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* 5. Clicked Highlight Popover Card with "Read From Here" */}
            {selectedHighlight && (
              <div
                className="highlight-card absolute z-30 top-4 left-1/2 -translate-x-1/2 w-[92%] max-w-md p-4 rounded-2xl bg-[var(--bg-elevated)]/98 border border-[var(--border-elevated)] shadow-2xl backdrop-blur-md space-y-3 animate-in fade-in slide-in-from-top-2"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-3 h-3 rounded-full ${
                        COLOR_MAP.get(selectedHighlight.color)?.dotBg || 'bg-amber-400'
                      }`}
                    />
                    <span className="text-xs font-bold text-[var(--text-secondary)]">
                      {COLOR_MAP.get(selectedHighlight.color)?.meaning || 'Highlight'} · Page{' '}
                      {selectedHighlight.pageNumber || currentPage}
                    </span>
                  </div>

                  <button
                    onClick={() => setSelectedHighlight(null)}
                    className="p-1 rounded-lg hover:bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs sm:text-sm text-[var(--text-primary)] font-serif italic line-clamp-3 bg-[var(--bg-secondary)]/50 p-2.5 rounded-xl border border-[var(--border-subtle)]">
                  &ldquo;
                  {selectedHighlight.selectedText ||
                    (selectedHighlight.anchor.type === 'pdf'
                      ? selectedHighlight.anchor.quote
                      : '')}
                  &rdquo;
                </p>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--border-subtle)]">
                  {/* Read from here button */}
                  <button
                    onClick={() => {
                      const q =
                        selectedHighlight.selectedText ||
                        (selectedHighlight.anchor.type === 'pdf'
                          ? selectedHighlight.anchor.quote
                          : '');
                      setSelectedHighlight(null);
                      void handleStartReadingFromText(q, selectedHighlight.pageNumber || currentPage);
                    }}
                    className="px-3 py-1.5 rounded-xl btn-sanctuary-gold text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                    title="Read from this highlighted sentence forward"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Read from Here</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {/* Change Color */}
                    {HIGHLIGHT_COLOR_CONFIG.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => handleChangeHighlightColor(selectedHighlight, c.id)}
                        className={`w-5 h-5 rounded-full ${c.dotBg} ${
                          selectedHighlight.color === c.id ? 'ring-2 ring-white scale-110' : 'opacity-60'
                        } hover:opacity-100 transition-all`}
                        title={c.label}
                      />
                    ))}

                    {/* Delete Highlight */}
                    <button
                      onClick={() => handleDeleteHighlight(selectedHighlight.id)}
                      className="p-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 text-xs font-semibold flex items-center gap-1 ml-1"
                      title="Remove highlight"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* End of Chapter Completion Card (Auto-Transition Banner) */}
        {!loading && !error && !inAppFrameMode && isLastPageOfChapter && nextChapter && (
          <div className="absolute bottom-16 left-1/2 -translate-x-1/2 w-[94%] max-w-lg z-30 p-4 rounded-2xl bg-[var(--bg-elevated)]/98 border border-[var(--border-elevated)] shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-bottom-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600/15 text-emerald-800 dark:text-emerald-300 border border-emerald-600/25 flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    <span>Chapter Completed</span>
                  </span>
                  {autoAdvanceCountdown !== null && (
                    <span className="text-[11px] text-[var(--accent-primary)] font-bold">
                      Auto-advancing in {autoAdvanceCountdown}s...
                    </span>
                  )}
                </div>
                <h4 className="font-serif font-bold text-sm text-[var(--text-primary)]">
                  Next: {nextChapter.title}
                </h4>
                <p className="text-xs text-[var(--text-secondary)]">
                  Starts on page {nextChapter.pageNumber}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {autoAdvanceCountdown !== null && (
                  <button
                    onClick={() => setAutoAdvanceCountdown(null)}
                    className="touch-target px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-xs font-medium text-[var(--text-muted)] hover:text-white transition-colors"
                  >
                    Stay on page
                  </button>
                )}
                <button
                  onClick={() => handleNextChapter(isSpeaking)}
                  className="touch-target px-3.5 py-1.5 rounded-xl btn-sanctuary-gold text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                >
                  <span>Go to Next Chapter</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Small floating page & chapter indicator at bottom */}
        {!loading && !error && !inAppFrameMode && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-black/80 backdrop-blur-md border border-white/10 text-white text-[11px] font-semibold pointer-events-none shadow-lg flex items-center gap-2">
            {isSpeaking && isReadingCurrentPage ? (
              <span className="flex items-center gap-1.5 text-amber-300">
                <Volume2 className="w-3.5 h-3.5" />
                <span>Reading: {currentChapter?.title || `Page ${currentPage}`} (P. {currentPage}/{numPages})</span>
              </span>
            ) : (
              <span>{currentChapter?.title ? `${currentChapter.title} · ` : ''}Page {currentPage} of {numPages}</span>
            )}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* CHAPTERS / TABLE OF CONTENTS SLIDE-OVER DRAWER                            */}
      {/* ========================================================================= */}
      {isChaptersDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-start animate-in fade-in duration-200"
          onClick={() => setIsChaptersDrawerOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[var(--bg-elevated)] h-full shadow-2xl flex flex-col border-e border-[var(--border-elevated)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-base text-[var(--text-primary)]">
                    Table of Contents
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {chapters.length} chapters & sections in this book
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsChaptersDrawerOpen(false)}
                className="p-2 rounded-xl hover:bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Chapter Search Bar */}
            <div className="p-3 border-b border-[var(--border-subtle)]">
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--accent-primary)] absolute start-3 top-2.5" />
                <input
                  type="text"
                  value={chapterSearchQuery}
                  onChange={(e) => setChapterSearchQuery(e.target.value)}
                  placeholder="Search chapters (e.g. Chapter 1, Faith, Spirit)..."
                  className="w-full rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] ps-9 pe-3 py-2 text-xs font-medium focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
            </div>

            {/* Auto-Advance Setting in Table of Contents */}
            <div className="px-4 py-2.5 bg-[var(--bg-secondary)]/70 border-b border-[var(--border-subtle)] flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5">
                <RotateCw className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[var(--text-secondary)] font-medium">
                  Auto-Advance to Next Chapter:
                </span>
              </div>
              <button
                onClick={() => setAutoAdvanceChapter((prev) => !prev)}
                className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase transition-colors ${
                  autoAdvanceChapter
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                }`}
              >
                {autoAdvanceChapter ? 'Active' : 'Disabled'}
              </button>
            </div>

            {/* Chapters List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {filteredChapters.length === 0 ? (
                <div className="text-center py-16 space-y-2 text-[var(--text-muted)]">
                  <BookOpen className="w-10 h-10 mx-auto opacity-30 text-[var(--accent-primary)]" />
                  <p className="text-xs font-semibold">No matching chapters found</p>
                </div>
              ) : (
                filteredChapters.map((ch, idx) => {
                  const isCurrentChapter = currentPage >= ch.pageNumber && (idx === chapters.length - 1 || currentPage < (chapters[idx + 1]?.pageNumber || 9999));

                  return (
                    <div
                      key={`${ch.title}-${ch.pageNumber}-${idx}`}
                      className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                        isCurrentChapter
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] shadow-sm'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 hover:border-[var(--accent-primary)]/50'
                      }`}
                    >
                      <div
                        onClick={() => {
                          setCurrentPage(ch.pageNumber);
                          setIsChaptersDrawerOpen(false);
                          if (inAppFrameMode) setInAppFrameMode(false);
                        }}
                        className="flex-1 cursor-pointer space-y-1"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                            Page {ch.pageNumber}
                          </span>
                          {isCurrentChapter && (
                            <span className="px-1.5 py-0.2 rounded-md bg-[var(--accent-primary)] text-white text-[9px] font-extrabold uppercase">
                              Current
                            </span>
                          )}
                        </div>
                        <h4 className="font-serif font-bold text-xs sm:text-sm text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors leading-snug line-clamp-2">
                          {ch.title}
                        </h4>
                      </div>

                      {/* Read Chapter Aloud */}
                      <button
                        onClick={() => handleStartReadingChapter(ch)}
                        className="touch-target px-3 py-1.5 rounded-xl btn-sanctuary-gold text-white text-xs font-bold flex items-center gap-1.5 shrink-0 shadow-sm"
                        title={`Start voice reading from ${ch.title}`}
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span className="hidden sm:inline">Read</span>
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* HIGHLIGHTS SLIDE-OVER DRAWER                                             */}
      {/* ========================================================================= */}
      {isHighlightsDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end animate-in fade-in duration-200"
          onClick={() => setIsHighlightsDrawerOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[var(--bg-elevated)] h-full shadow-2xl flex flex-col border-s border-[var(--border-elevated)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-500/15 text-[var(--accent-gold)]">
                  <Highlighter className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-base text-[var(--text-primary)]">
                    Book Highlights
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {bookHighlights.length} passages highlighted in this book
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsHighlightsDrawerOpen(false)}
                className="p-2 rounded-xl hover:bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter Color Pills */}
            <div className="p-3 border-b border-[var(--border-subtle)] flex items-center gap-1.5 overflow-x-auto">
              <button
                onClick={() => setFilterColor('all')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                  filterColor === 'all'
                    ? 'bg-[var(--accent-gold)] text-black'
                    : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-white'
                }`}
              >
                All ({bookHighlights.length})
              </button>
              {HIGHLIGHT_COLOR_CONFIG.map((c) => {
                const count = bookHighlights.filter((h) => h.color === c.id).length;
                if (count === 0) return null;
                return (
                  <button
                    key={c.id}
                    onClick={() => setFilterColor(c.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                      filterColor === c.id
                        ? 'border border-[var(--accent-gold)] bg-[var(--bg-secondary)] text-white'
                        : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-white'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${c.dotBg}`} />
                    <span>
                      {c.label} ({count})
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Highlights List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {drawerHighlights.length === 0 ? (
                <div className="text-center py-16 space-y-3 text-[var(--text-muted)]">
                  <Highlighter className="w-10 h-10 mx-auto opacity-40 text-[var(--accent-gold)]" />
                  <p className="text-sm font-semibold text-[var(--text-secondary)]">
                    No highlights yet
                  </p>
                  <p className="text-xs max-w-xs mx-auto">
                    Select any text on the PDF pages to highlight passages and read from anywhere
                    inside the book.
                  </p>
                </div>
              ) : (
                drawerHighlights.map((hl) => {
                  const conf = COLOR_MAP.get(hl.color) || HIGHLIGHT_COLOR_CONFIG[0];
                  const quoteText =
                    hl.selectedText ||
                    (hl.anchor.type === 'pdf' ? hl.anchor.quote : '');
                  const pageNum = hl.pageNumber || (hl.anchor.type === 'pdf' ? hl.anchor.pageNumber : 1);

                  return (
                    <div
                      key={hl.id}
                      className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 hover:border-[var(--accent-gold)]/60 transition-all space-y-2.5 group"
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--text-secondary)]">
                          <span className={`w-2.5 h-2.5 rounded-full ${conf.dotBg}`} />
                          <span>Page {pageNum}</span>
                          <span className="text-[var(--text-muted)]">· {conf.meaning}</span>
                        </span>

                        <div className="flex items-center gap-1">
                          {/* Copy */}
                          <button
                            onClick={async () => {
                              await navigator.clipboard.writeText(quoteText);
                              setCopiedQuoteId(hl.id);
                              setTimeout(() => setCopiedQuoteId(null), 2000);
                            }}
                            className="p-1 rounded-md text-[var(--text-muted)] hover:text-white"
                            title="Copy quote"
                          >
                            {copiedQuoteId === hl.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => handleDeleteHighlight(hl.id)}
                            className="p-1 rounded-md text-[var(--text-muted)] hover:text-rose-400"
                            title="Delete highlight"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <p
                        onClick={() => {
                          setCurrentPage(pageNum);
                          setIsHighlightsDrawerOpen(false);
                          if (inAppFrameMode) setInAppFrameMode(false);
                        }}
                        className="font-serif text-xs sm:text-sm text-[var(--text-primary)] cursor-pointer hover:text-[var(--accent-gold)] transition-colors leading-relaxed line-clamp-4"
                      >
                        &ldquo;{quoteText}&rdquo;
                      </p>

                      <div className="flex items-center justify-between pt-1 text-[11px] text-[var(--text-muted)]">
                        <button
                          onClick={() => {
                            setCurrentPage(pageNum);
                            setIsHighlightsDrawerOpen(false);
                            if (inAppFrameMode) setInAppFrameMode(false);
                          }}
                          className="text-[var(--accent-primary)] font-bold hover:underline"
                        >
                          Jump to Page {pageNum} &rarr;
                        </button>

                        {/* PRIMARY FEATURE: Read from here button */}
                        <button
                          onClick={() => {
                            setIsHighlightsDrawerOpen(false);
                            if (inAppFrameMode) setInAppFrameMode(false);
                            void handleStartReadingFromText(quoteText, pageNum);
                          }}
                          className="px-2.5 py-1 rounded-lg btn-sanctuary-gold text-white text-[11px] font-bold flex items-center gap-1 shadow-sm"
                          title="Read from this highlighted passage forward"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>Read from here</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
