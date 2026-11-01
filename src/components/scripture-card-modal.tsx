'use client';

import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  X,
  Download,
  Share2,
  Copy,
  Check,
  Palette,
  Edit3,
  RefreshCw,
  Sliders,
  CheckCircle2,
} from 'lucide-react';
import {
  FLASHCARD_TEMPLATES,
  getTemplateById,
  suggestTemplateForScripture,
  type FlashcardTemplate,
  type FlashcardCategory,
} from '@/data/flashcard-templates';

interface ScriptureCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  verseText: string;
  reference: string;
  translation?: string;
  initialTemplateId?: string;
}

const CATEGORIES: FlashcardCategory[] = [
  'All',
  'Scripture Memory',
  'Prayer & Quiet Time',
  'Reflection & Meditation',
  'Bible Study & Quiz',
  'People & Journey',
];

export function ScriptureCardModal({
  isOpen,
  onClose,
  verseText,
  reference,
  translation = 'KJV',
  initialTemplateId,
}: ScriptureCardModalProps) {
  // Suggest ideal template based on verse text or use initial
  const defaultTemplate = useMemo(() => {
    if (initialTemplateId) return getTemplateById(initialTemplateId);
    return suggestTemplateForScripture(verseText, reference);
  }, [initialTemplateId, verseText, reference]);

  const [selectedTemplate, setSelectedTemplate] =
    useState<FlashcardTemplate>(defaultTemplate);
  const [selectedCategory, setSelectedCategory] =
    useState<FlashcardCategory>('All');
  const [customText, setCustomText] = useState(verseText);
  const [customRef, setCustomRef] = useState(reference);
  const [customTrans, setCustomTrans] = useState(translation);
  const [isEditing, setIsEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Sync props when modal reopens with a new verse
  useEffect(() => {
    if (isOpen) {
      setCustomText(verseText);
      setCustomRef(reference);
      setCustomTrans(translation);
      const suggested = initialTemplateId
        ? getTemplateById(initialTemplateId)
        : suggestTemplateForScripture(verseText, reference);
      setSelectedTemplate(suggested);
    }
  }, [isOpen, verseText, reference, translation, initialTemplateId]);

  // Preload template image
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = selectedTemplate.image;
    img.onload = () => {
      if (isMounted) {
        setLoadedImage(img);
      }
    };
    img.onerror = () => {
      if (isMounted) {
        setLoadedImage(null);
      }
    };

    return () => {
      isMounted = false;
    };
  }, [isOpen, selectedTemplate]);

  // Filter templates by category
  const filteredTemplates = useMemo(() => {
    if (selectedCategory === 'All') return FLASHCARD_TEMPLATES;
    return FLASHCARD_TEMPLATES.filter((t) => t.category === selectedCategory);
  }, [selectedCategory]);

  // Dynamic Canvas Rendering with Responsive Typography Auto-Fit
  useEffect(() => {
    if (!isOpen) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Fixed High-Resolution Dimensions matching the 25 template cards
    const width = 1122;
    const height = 1402;
    canvas.width = width;
    canvas.height = height;

    // 1. Draw Background: Template image or graceful fallback
    if (loadedImage) {
      ctx.drawImage(loadedImage, 0, 0, width, height);
    } else {
      // Fallback elegant background
      ctx.fillStyle = selectedTemplate.isDark ? '#0f172a' : '#fbf7ee';
      ctx.fillRect(0, 0, width, height);

      // Ornate inner frame
      ctx.strokeStyle = selectedTemplate.accentColor;
      ctx.lineWidth = 3;
      ctx.strokeRect(60, 60, width - 120, height - 120);
    }

    // 2. Prepare Verse Text
    const rawText = (customText || verseText).trim();
    const cleanVerse = rawText.replace(/^["“]+|["”]+$/g, '').trim();
    const quoteText = `“${cleanVerse}”`;
    const refText = `${(customRef || reference).trim().toUpperCase()} · ${customTrans || translation}`;

    // 3. Helper to wrap text for a specific font size and canvas context
    const wrapText = (
      context: CanvasRenderingContext2D,
      text: string,
      maxLineWidth: number
    ): string[] => {
      const words = text.split(/\s+/);
      const lines: string[] = [];
      let currentLine = words[0] || '';

      for (let i = 1; i < words.length; i++) {
        const word = words[i];
        const testLine = `${currentLine} ${word}`;
        const metrics = context.measureText(testLine);
        if (metrics.width > maxLineWidth) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine) lines.push(currentLine);
      return lines;
    };

    // 4. Intelligent Auto-Fit Typography Algorithm
    // Requirements:
    // - Short scriptures: Bolder font, larger size (54px - 64px) for majestic punch.
    // - Long scriptures: Dynamically scale down font size until it fits cleanly inside the card without overflow.
    const maxContentHeight = 760; // Safe area leaving generous margin from top banner & bottom brand
    const maxLineWidth = 860; // Horizontal text boundary
    const charCount = cleanVerse.length;

    // Initial font size baseline based on length
    let initialFontSize = 62;
    if (charCount > 360) initialFontSize = 30;
    else if (charCount > 240) initialFontSize = 36;
    else if (charCount > 150) initialFontSize = 44;
    else if (charCount > 80) initialFontSize = 52;
    else initialFontSize = 62;

    let fontSize = initialFontSize;
    let lineHeight = fontSize * 1.45;
    let lines: string[] = [];
    const minFontSize = 20;

    // Iteratively step down font size until the entire quote and reference fit within the safe area
    while (fontSize >= minFontSize) {
      const weight = fontSize >= 50 ? '700' : fontSize >= 38 ? '600' : '500';
      ctx.font = `${weight} ${fontSize}px "Cinzel", "Playfair Display", "Merriweather", "Georgia", serif`;
      lines = wrapText(ctx, quoteText, maxLineWidth);

      lineHeight = fontSize * (fontSize > 46 ? 1.44 : 1.38);
      const textBlockHeight = lines.length * lineHeight;
      const refFontSize = Math.max(22, Math.min(34, Math.round(fontSize * 0.62)));
      const gap = Math.max(28, Math.min(48, fontSize * 0.75));
      const totalHeight = textBlockHeight + gap + refFontSize + 25; // 25px safety margin

      if (totalHeight <= maxContentHeight) {
        break;
      }
      fontSize -= 2;
    }

    const finalWeight = fontSize >= 50 ? '700' : fontSize >= 38 ? '600' : '500';
    const finalRefFontSize = Math.max(22, Math.min(34, Math.round(fontSize * 0.62)));
    const finalGap = Math.max(28, Math.min(46, fontSize * 0.72));
    const textHeight = lines.length * lineHeight;
    const totalBlockHeight = textHeight + finalGap + finalRefFontSize;

    // Vertical centering within printable region (Y: 230 to 1200, center is ~715)
    const centerY = 715;
    let startY = centerY - totalBlockHeight / 2 + lineHeight * 0.8;
    // Bounds guard so text never touches the header or footer art
    if (startY < 265) startY = 265;

    // 5. Render Quote Text
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `${finalWeight} ${fontSize}px "Cinzel", "Playfair Display", "Georgia", "Times New Roman", serif`;
    ctx.fillStyle = selectedTemplate.textColor;

    if (selectedTemplate.isDark) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 2;
    } else {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.1)';
      ctx.shadowBlur = 3;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 1;
    }

    let currentY = startY;
    for (const line of lines) {
      ctx.fillText(line, width / 2, currentY);
      currentY += lineHeight;
    }
    ctx.restore();

    // 6. Render Ornate Golden / Tinted Divider Line
    const dividerY = currentY - lineHeight + finalGap * 0.55;
    ctx.save();
    ctx.strokeStyle = selectedTemplate.refColor;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.5;

    const wingSpan = Math.min(140, fontSize * 2.8);
    ctx.beginPath();
    ctx.moveTo(width / 2 - wingSpan, dividerY);
    ctx.lineTo(width / 2 - 12, dividerY);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(width / 2 + 12, dividerY);
    ctx.lineTo(width / 2 + wingSpan, dividerY);
    ctx.stroke();

    // Ornate center diamond
    ctx.fillStyle = selectedTemplate.refColor;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(width / 2, dividerY - 4.5);
    ctx.lineTo(width / 2 + 4.5, dividerY);
    ctx.lineTo(width / 2, dividerY + 4.5);
    ctx.lineTo(width / 2 - 4.5, dividerY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 7. Render Scripture Reference
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `bold ${finalRefFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.letterSpacing = '3px';
    ctx.fillStyle = selectedTemplate.refColor;

    if (selectedTemplate.isDark) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
      ctx.shadowBlur = 8;
    }

    ctx.fillText(refText, width / 2, dividerY + finalGap * 0.65);
    ctx.restore();
  }, [
    isOpen,
    selectedTemplate,
    loadedImage,
    customText,
    customRef,
    customTrans,
    verseText,
    reference,
    translation,
  ]);

  if (!isOpen) return null;

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    const safeRef = (customRef || reference).replace(/[\s:]+/g, '-');
    a.download = `BibleBuddy-Flashcard-${safeRef}.png`;
    a.click();
  };

  const handleShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    setSharing(true);
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        canvas.toBlob(async (blob) => {
          if (
            blob &&
            navigator.canShare &&
            navigator.canShare({
              files: [
                new File([blob], 'bible-buddy-art.png', {
                  type: 'image/png',
                }),
              ],
            })
          ) {
            const file = new File([blob], `${customRef || reference}.png`, {
              type: 'image/png',
            });
            await navigator.share({
              title: `${customRef || reference} — My Bible Buddy`,
              text: `"${customText || verseText}" — ${customRef || reference} (${customTrans || translation})`,
              files: [file],
            });
          } else {
            await navigator.share({
              title: `${customRef || reference} — My Bible Buddy`,
              text: `"${customText || verseText}" — ${customRef || reference} (${customTrans || translation})\n\nMy Bible Buddy: https://mybiblebuddy.vercel.app`,
            });
          }
        }, 'image/png');
      } else {
        handleDownload();
      }
    } catch {
      // Share cancelled
    } finally {
      setSharing(false);
    }
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(
        `"${customText || verseText}" — ${customRef || reference} (${customTrans || translation})\n\nMy Bible Buddy: https://mybiblebuddy.vercel.app`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore
    }
  };

  const handleAutoSuggest = () => {
    const suggested = suggestTemplateForScripture(
      customText || verseText,
      customRef || reference
    );
    setSelectedTemplate(suggested);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[94vh] rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 sm:p-6 shadow-2xl flex flex-col space-y-4 anim-modal-in my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <Palette className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-serif font-bold text-lg text-[var(--text-primary)]">
                Scripture Art & Flashcards
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                25 Handcrafted Biblical Themes · Auto-Fitting Typography
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsEditing((prev) => !prev)}
              title="Edit Verse Text or Reference"
              className={`touch-target p-2 rounded-xl border text-xs font-semibold flex items-center gap-1 transition-all ${
                isEditing
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-[var(--text-secondary)]'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {isEditing ? 'Done Editing' : 'Edit Text'}
              </span>
            </button>

            <button
              onClick={onClose}
              className="touch-target p-2 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-secondary)] text-[var(--text-muted)]"
              aria-label="Close Modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Collapsible Text Editor */}
        {isEditing && (
          <div className="p-3.5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-3 animate-in fade-in">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--text-secondary)]">
              <span>Edit Passage Text:</span>
              <button
                onClick={handleAutoSuggest}
                className="text-[10px] text-[var(--accent-primary)] hover:underline flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                <span>AI Auto-Match Template</span>
              </button>
            </div>
            <textarea
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              rows={3}
              className="w-full p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              placeholder="Enter scripture passage..."
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={customRef}
                onChange={(e) => setCustomRef(e.target.value)}
                placeholder="Reference (e.g. John 3:16)"
                className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={customTrans}
                onChange={(e) => setCustomTrans(e.target.value)}
                placeholder="Translation (e.g. KJV, ESV)"
                className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)]"
              />
            </div>
          </div>
        )}

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs scrollbar-none">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all ${
                selectedCategory === cat
                  ? 'btn-sanctuary text-white shadow-xs'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-primary)]/50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Template Selector Carousel / Grid */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)]">
            <span className="flex items-center gap-1">
              <Palette className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>Theme: {selectedTemplate.name}</span>
            </span>
            <span className="text-[10px] text-[var(--text-secondary)]">
              {selectedTemplate.category}
            </span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
            {filteredTemplates.map((t) => {
              const isSelected = t.id === selectedTemplate.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setSelectedTemplate(t)}
                  title={`${t.name} (${t.category})`}
                  className={`group relative shrink-0 w-16 h-20 sm:w-20 sm:h-24 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/40 shadow-sm'
                      : 'border-[var(--border-subtle)] opacity-80 hover:opacity-100 hover:border-[var(--accent-primary)]/60'
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={t.image}
                    alt={t.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  {isSelected && (
                    <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                      <CheckCircle2 className="w-5 h-5 text-white drop-shadow-md" />
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-black/70 px-1 py-0.5 text-[8px] font-bold text-white truncate text-center">
                    {t.name.split(' ')[0]}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Canvas Preview */}
        <div className="flex-1 overflow-hidden flex items-center justify-center p-2 rounded-2xl bg-black/20 border border-[var(--border-subtle)] min-h-[260px] max-h-[46vh]">
          <canvas
            ref={canvasRef}
            className="max-h-full max-w-full aspect-[1122/1402] rounded-xl shadow-2xl object-contain transition-transform"
          />
        </div>

        {/* Action Controls */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-1">
          <button
            onClick={handleCopyText}
            className="touch-target py-2.5 px-3 rounded-xl btn-sanctuary-secondary text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-emerald-500">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Verse</span>
              </>
            )}
          </button>

          <button
            onClick={handleDownload}
            className="touch-target py-2.5 px-3 rounded-xl btn-sanctuary-secondary text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>Save PNG</span>
          </button>

          <button
            onClick={handleShare}
            disabled={sharing}
            className="touch-target py-2.5 px-3 rounded-xl btn-sanctuary-gold text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share Card</span>
          </button>
        </div>
      </div>
    </div>
  );
}
