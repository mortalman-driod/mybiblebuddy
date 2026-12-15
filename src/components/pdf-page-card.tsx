'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Play, Volume2, Copy, X, Trash2 } from 'lucide-react';
import type { Highlight, HighlightColor } from '@/db/schema';

export interface PdfSelectionState {
  pageNumber: number;
  text: string;
  rects: Array<{ x: number; y: number; width: number; height: number }>;
  position: { top: number; left: number };
}

export interface HighlightColorConfigItem {
  id: HighlightColor;
  label: string;
  meaning: string;
  dotBg: string;
  overlayClass: string;
  borderClass: string;
}

interface PdfPageCardProps {
  pdfDoc: any;
  pageNum: number;
  scale: number;
  containerWidth: number;
  defaultSize: { width: number; height: number };
  scrollRootRef: React.RefObject<HTMLDivElement | null>;
  isPriorityPage: boolean;
  highlights: Highlight[];
  colorConfig: HighlightColorConfigItem[];
  colorMap: Map<HighlightColor, HighlightColorConfigItem>;
  selectionData: PdfSelectionState | null;
  selectedHighlight: Highlight | null;
  registerPageNode: (pageNum: number, node: HTMLDivElement | null) => void;
  onDefaultSizeMeasured?: (size: { width: number; height: number }) => void;
  onPageParagraphsReady: (pageNum: number, paras: string[]) => void;
  onTextSelection: (pageNum: number, pageEl: HTMLDivElement) => void;
  onSelectHighlight: (hl: Highlight | null) => void;
  onApplyHighlight: (color: HighlightColor) => void;
  onStartReadingFromText: (text: string, pageNum: number) => void;
  onReadSingleQuote: (text: string, pageNum: number) => void;
  onCopySelectedText: () => void;
  onDismissSelection: () => void;
  onChangeHighlightColor: (hl: Highlight, color: HighlightColor) => void;
  onDeleteHighlight: (id: string) => void;
}

export const PdfPageCard: React.FC<PdfPageCardProps> = ({
  pdfDoc,
  pageNum,
  scale,
  containerWidth,
  defaultSize,
  scrollRootRef,
  isPriorityPage,
  highlights,
  colorConfig,
  colorMap,
  selectionData,
  selectedHighlight,
  registerPageNode,
  onDefaultSizeMeasured,
  onPageParagraphsReady,
  onTextSelection,
  onSelectHighlight,
  onApplyHighlight,
  onStartReadingFromText,
  onReadSingleQuote,
  onCopySelectedText,
  onDismissSelection,
  onChangeHighlightColor,
  onDeleteHighlight,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textLayerRef = useRef<HTMLDivElement | null>(null);

  const [isNearViewport, setIsNearViewport] = useState<boolean>(isPriorityPage);
  const [rendering, setRendering] = useState<boolean>(false);
  const [renderedOnce, setRenderedOnce] = useState<boolean>(false);
  const [hasExtractedText, setHasExtractedText] = useState<boolean>(true);
  const [pageSize, setPageSize] = useState<{ width: number; height: number }>(defaultSize);

  // Sync placeholder dimensions before individual page viewport is measured
  useEffect(() => {
    if (!renderedOnce) {
      setPageSize(defaultSize);
    }
  }, [defaultSize, renderedOnce]);

  // Register node for scroll tracking and jump-to-page navigation
  useEffect(() => {
    registerPageNode(pageNum, cardRef.current);
    return () => registerPageNode(pageNum, null);
  }, [pageNum, registerPageNode]);

  // Observe proximity to the scroll viewport to virtualize canvas memory
  useEffect(() => {
    const node = cardRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setIsNearViewport(entry.isIntersecting);
        }
      },
      {
        root: scrollRootRef.current,
        rootMargin: '1100px 0px',
        threshold: 0,
      }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [scrollRootRef]);

  const shouldRender = isNearViewport || isPriorityPage;

  useEffect(() => {
    if (!pdfDoc) return;

    if (!shouldRender) {
      // Reclaim GPU/canvas memory when page scrolls far away
      if (canvasRef.current) {
        canvasRef.current.width = 0;
        canvasRef.current.height = 0;
      }
      if (textLayerRef.current) {
        textLayerRef.current.innerHTML = '';
      }
      return;
    }

    let cancelled = false;
    let renderTask: any = null;

    const render = async () => {
      if (!canvasRef.current) return;
      try {
        setRendering(true);
        const page = await pdfDoc.getPage(pageNum);
        if (cancelled || !canvasRef.current) return;

        let effectiveScale = scale;
        if (containerWidth > 0 && typeof window !== 'undefined' && window.innerWidth < 640) {
          const available = Math.max(240, containerWidth - 24);
          const unscaled = page.getViewport({ scale: 1 });
          if (unscaled.width > 0) {
            effectiveScale = Math.min(scale, available / unscaled.width);
          }
        }

        const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2.5);
        const viewport = page.getViewport({ scale: effectiveScale });
        const displayWidth = Math.floor(viewport.width);
        const displayHeight = Math.floor(viewport.height);

        const nextSize = { width: displayWidth, height: displayHeight };
        setPageSize(nextSize);
        if (pageNum === 1 && onDefaultSizeMeasured) {
          onDefaultSizeMeasured(nextSize);
        }

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${displayWidth}px`;
        canvas.style.height = `${displayHeight}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        renderTask = page.render({ canvasContext: ctx, viewport });
        await renderTask.promise;
        if (cancelled) return;

        const textContent = await page.getTextContent();
        if (cancelled) return;

        if (textLayerRef.current) {
          textLayerRef.current.innerHTML = '';
          textLayerRef.current.style.width = `${displayWidth}px`;
          textLayerRef.current.style.height = `${displayHeight}px`;

          const pdfjs = await import('pdfjs-dist');
          if (!cancelled && pdfjs.TextLayer && textLayerRef.current) {
            const textLayer = new pdfjs.TextLayer({
              textContentSource: textContent,
              container: textLayerRef.current,
              viewport,
            });
            await textLayer.render();
          }
        }

        if (cancelled) return;

        const rawStrings: string[] = [];
        for (const item of textContent.items) {
          if ('str' in item && typeof item.str === 'string') {
            const trimmed = item.str.trim();
            if (trimmed) rawStrings.push(trimmed);
          }
        }
        const fullPageText = rawStrings.join(' ').replace(/\s+/g, ' ').trim();
        const paras = fullPageText
          ? fullPageText.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 0)
          : [];
        onPageParagraphsReady(pageNum, paras);
        setHasExtractedText(paras.length > 0);
        setRenderedOnce(true);
        setRendering(false);
      } catch {
        if (!cancelled) {
          setRendering(false);
        }
      }
    };

    void render();

    return () => {
      cancelled = true;
      try {
        renderTask?.cancel?.();
      } catch {
        // Ignore cancelled render tasks
      }
    };
  }, [
    pdfDoc,
    pageNum,
    scale,
    containerWidth,
    shouldRender,
    onDefaultSizeMeasured,
    onPageParagraphsReady,
  ]);

  const showSelectionToolbar = selectionData && selectionData.pageNumber === pageNum;
  const activeHighlightOnPage =
    selectedHighlight &&
    ((selectedHighlight.pageNumber ||
      (selectedHighlight.anchor.type === 'pdf' ? selectedHighlight.anchor.pageNumber : 0)) ===
      pageNum);

  return (
    <div className="flex flex-col items-center gap-1.5 w-full">
      <div
        ref={cardRef}
        data-page-number={pageNum}
        className="relative mx-auto shadow-xl rounded-lg bg-white overflow-hidden transition-opacity duration-200 border border-black/5"
        style={{
          width: `${pageSize.width}px`,
          height: `${pageSize.height}px`,
        }}
        onMouseUp={() => {
          if (cardRef.current) onTextSelection(pageNum, cardRef.current);
        }}
        onTouchEnd={() => {
          if (cardRef.current) onTextSelection(pageNum, cardRef.current);
        }}
      >
        <canvas
          ref={canvasRef}
          className={`block absolute inset-0 ${rendering ? 'opacity-70' : 'opacity-100'}`}
        />

        {!renderedOnce && rendering && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-[1] text-xs font-medium text-neutral-500">
            Rendering Page {pageNum}...
          </div>
        )}

        {pageNum === 1 && renderedOnce && !hasExtractedText && (
          <div className="absolute bottom-3 inset-x-0 flex justify-center pointer-events-none z-[1] px-4">
            <span className="px-3 py-1 rounded-full bg-neutral-900/75 text-white text-[11px] font-medium shadow">
              Cover / Frontispiece — scroll down for contents
            </span>
          </div>
        )}

        {/* Highlight Overlay Layer */}
        <div className="absolute inset-0 pointer-events-none z-[1]">
          {highlights.map((hl) => {
            const conf = colorMap.get(hl.color) || colorConfig[0];
            const rectList = hl.rects || (hl.anchor.type === 'pdf' ? hl.anchor.rects : []);
            if (!rectList || rectList.length === 0) return null;

            return (
              <React.Fragment key={hl.id}>
                {rectList.map((rect, idx) => (
                  <div
                    key={`${hl.id}-${idx}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectHighlight(hl);
                    }}
                    className={`absolute pointer-events-auto cursor-pointer rounded-xs transition-all ${conf.overlayClass} ${conf.borderClass}`}
                    style={{
                      left: `${rect.x * 100}%`,
                      top: `${rect.y * 100}%`,
                      width: `${rect.width * 100}%`,
                      height: `${rect.height * 100}%`,
                    }}
                    title={`"${
                      hl.selectedText || (hl.anchor.type === 'pdf' ? hl.anchor.quote : '')
                    }" (Tap to read from here or manage)`}
                  />
                ))}
              </React.Fragment>
            );
          })}
        </div>

        {/* Selectable TextLayer */}
        <div ref={textLayerRef} className="textLayer absolute inset-0 z-[2]" />

        {/* Floating Selection Toolbar */}
        {showSelectionToolbar && selectionData && (
          <div
            className="selection-toolbar absolute z-30 -translate-x-1/2 flex items-center gap-1.5 p-1.5 rounded-2xl bg-neutral-900/95 text-white shadow-2xl border border-neutral-700/80 backdrop-blur-md animate-in fade-in zoom-in-95 duration-150"
            style={{
              top: `${selectionData.position.top}px`,
              left: `${selectionData.position.left}px`,
            }}
          >
            <div className="flex items-center gap-1 pe-1.5 border-e border-neutral-700">
              {colorConfig.map((c) => (
                <button
                  key={c.id}
                  onClick={() => onApplyHighlight(c.id)}
                  className={`w-6 h-6 rounded-full ${c.dotBg} hover:scale-115 active:scale-95 transition-transform flex items-center justify-center shadow-sm`}
                  title={`Highlight with ${c.label} (${c.meaning})`}
                />
              ))}
            </div>

            <button
              onClick={() => {
                const text = selectionData.text;
                onDismissSelection();
                window.getSelection()?.removeAllRanges();
                onStartReadingFromText(text, pageNum);
              }}
              className="px-2.5 py-1 rounded-lg bg-amber-500/25 hover:bg-amber-500/40 text-xs font-bold flex items-center gap-1 text-amber-400 transition-colors"
              title="Start continuous voice reading from this sentence forward"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Read from here</span>
            </button>

            <button
              onClick={() => onReadSingleQuote(selectionData.text, pageNum)}
              className="p-1 rounded-lg hover:bg-neutral-800 text-neutral-300 hover:text-white transition-colors"
              title="Listen to selected quote snippet only"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={onCopySelectedText}
              className="p-1 rounded-lg hover:bg-neutral-800 text-neutral-300 hover:text-white transition-colors"
              title="Copy text"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={onDismissSelection}
              className="p-1 rounded-lg hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors"
              title="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Clicked Highlight Popover Card */}
        {activeHighlightOnPage && selectedHighlight && (
          <div
            className="highlight-card absolute z-30 top-4 left-1/2 -translate-x-1/2 w-[92%] max-w-md p-4 rounded-2xl bg-[var(--bg-elevated)]/98 border border-[var(--border-elevated)] shadow-2xl backdrop-blur-md space-y-3 animate-in fade-in slide-in-from-top-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className={`w-3 h-3 rounded-full ${
                    colorMap.get(selectedHighlight.color)?.dotBg || 'bg-amber-400'
                  }`}
                />
                <span className="text-xs font-bold text-[var(--text-secondary)]">
                  {colorMap.get(selectedHighlight.color)?.meaning || 'Highlight'} · Page {pageNum}
                </span>
              </div>

              <button
                onClick={() => onSelectHighlight(null)}
                className="p-1 rounded-lg hover:bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-[var(--text-primary)] font-serif italic line-clamp-3 bg-[var(--bg-secondary)]/50 p-2.5 rounded-xl border border-[var(--border-subtle)]">
              &ldquo;
              {selectedHighlight.selectedText ||
                (selectedHighlight.anchor.type === 'pdf' ? selectedHighlight.anchor.quote : '')}
              &rdquo;
            </p>

            <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--border-subtle)]">
              <button
                onClick={() => {
                  const q =
                    selectedHighlight.selectedText ||
                    (selectedHighlight.anchor.type === 'pdf' ? selectedHighlight.anchor.quote : '');
                  onSelectHighlight(null);
                  onStartReadingFromText(q, pageNum);
                }}
                className="px-3 py-1.5 rounded-xl btn-sanctuary-gold text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                title="Read from this highlighted sentence forward"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Read from Here</span>
              </button>

              <div className="flex items-center gap-1.5">
                {colorConfig.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => onChangeHighlightColor(selectedHighlight, c.id)}
                    className={`w-5 h-5 rounded-full ${c.dotBg} ${
                      selectedHighlight.color === c.id ? 'ring-2 ring-white scale-110' : 'opacity-60'
                    } hover:opacity-100 transition-all`}
                    title={c.label}
                  />
                ))}

                <button
                  onClick={() => onDeleteHighlight(selectedHighlight.id)}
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

      <span className="text-[11px] font-semibold text-[var(--text-muted)]">
        Page {pageNum}
      </span>
    </div>
  );
};
