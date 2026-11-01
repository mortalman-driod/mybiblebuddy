'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import {
  Download,
  Share2,
  Copy,
  Check,
  RefreshCw,
  Palette,
  BookOpen,
  ArrowRight,
  Sliders,
  CheckCircle2,
  MessageCircleHeart,
} from 'lucide-react';
import {
  FLASHCARD_TEMPLATES,
  getTemplateById,
  suggestTemplateForScripture,
  type FlashcardTemplate,
  type FlashcardCategory,
} from '@/data/flashcard-templates';

interface VersePreset {
  title: string;
  category: string;
  reference: string;
  verse: string;
}

const MEMORY_PRESETS: VersePreset[] = [
  {
    title: 'Unshakable Strength',
    category: 'Strength',
    reference: 'Philippians 4:13',
    verse: 'I can do all things through Christ which strengtheneth me.',
  },
  {
    title: 'Everlasting Love',
    category: 'Love',
    reference: 'John 3:16',
    verse:
      'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.',
  },
  {
    title: 'Divine Guidance',
    category: 'Guidance',
    reference: 'Proverbs 3:5-6',
    verse:
      'Trust in the LORD with all thine heart; and lean not unto thine own understanding. In all thy ways acknowledge him, and he shall direct thy paths.',
  },
  {
    title: 'The Good Shepherd',
    category: 'Peace',
    reference: 'Psalm 23:1',
    verse: 'The LORD is my shepherd; I shall not want.',
  },
  {
    title: 'Renewed Wings',
    category: 'Hope',
    reference: 'Isaiah 40:31',
    verse:
      'They that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.',
  },
  {
    title: 'Providential Good',
    category: 'Promise',
    reference: 'Romans 8:28',
    verse:
      'And we know that all things work together for good to them that love God, to them who are the called according to his purpose.',
  },
  {
    title: 'Bold & Courageous',
    category: 'Courage',
    reference: 'Joshua 1:9',
    verse:
      'Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.',
  },
  {
    title: 'Thoughts of Peace',
    category: 'Future',
    reference: 'Jeremiah 29:11',
    verse:
      'For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end.',
  },
  {
    title: 'Power, Love & Sound Mind',
    category: 'Faith',
    reference: '2 Timothy 1:7',
    verse:
      'For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind.',
  },
  {
    title: 'Come and Rest',
    category: 'Rest',
    reference: 'Matthew 11:28',
    verse:
      'Come unto me, all ye that labour and are heavy laden, and I will give you rest.',
  },
  {
    title: 'Be Still and Know',
    category: 'Peace',
    reference: 'Psalm 46:10',
    verse: 'Be still, and know that I am God.',
  },
  {
    title: 'The Essence of Faith',
    category: 'Faith',
    reference: 'Hebrews 11:1',
    verse:
      'Now faith is the substance of things hoped for, the evidence of things not seen.',
  },
];

const CATEGORIES: FlashcardCategory[] = [
  'All',
  'Scripture Memory',
  'Prayer & Quiet Time',
  'Reflection & Meditation',
  'Bible Study & Quiz',
  'People & Journey',
];

const TRANSLATIONS = ['KJV', 'ESV', 'NIV', 'BSB', 'WEB', 'AMP'];

export default function FlashcardsStudioPage() {
  const [selectedTemplate, setSelectedTemplate] = useState<FlashcardTemplate>(
    FLASHCARD_TEMPLATES[0]
  );
  const [categoryFilter, setCategoryFilter] =
    useState<FlashcardCategory>('All');

  const [verseText, setVerseText] = useState(MEMORY_PRESETS[0].verse);
  const [reference, setReference] = useState(MEMORY_PRESETS[0].reference);
  const [translation, setTranslation] = useState('KJV');

  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Preload background template image
  useEffect(() => {
    let isMounted = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = selectedTemplate.image;
    img.onload = () => {
      if (isMounted) setLoadedImage(img);
    };
    img.onerror = () => {
      if (isMounted) setLoadedImage(null);
    };
    return () => {
      isMounted = false;
    };
  }, [selectedTemplate]);

  // Filter templates
  const filteredTemplates = useMemo(() => {
    if (categoryFilter === 'All') return FLASHCARD_TEMPLATES;
    return FLASHCARD_TEMPLATES.filter((t) => t.category === categoryFilter);
  }, [categoryFilter]);

  // Theme Auto-Match
  const handleAutoMatchTheme = () => {
    const suggested = suggestTemplateForScripture(verseText, reference);
    setSelectedTemplate(suggested);
  };

  // Select Preset
  const handleSelectPreset = (preset: VersePreset) => {
    setVerseText(preset.verse);
    setReference(preset.reference);
    const suggested = suggestTemplateForScripture(preset.verse, preset.reference);
    setSelectedTemplate(suggested);
  };

  // Canvas Drawing with Responsive Typography Auto-Fit
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Dimensions: 1122 x 1402 (Native Template Quality)
    const width = 1122;
    const height = 1402;
    canvas.width = width;
    canvas.height = height;

    // 1. Draw Template Card Background
    if (loadedImage) {
      ctx.drawImage(loadedImage, 0, 0, width, height);
    } else {
      ctx.fillStyle = selectedTemplate.isDark ? '#080c18' : '#fcf8ee';
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = selectedTemplate.accentColor;
      ctx.lineWidth = 4;
      ctx.strokeRect(60, 60, width - 120, height - 120);
    }

    // 2. Prepare Verse and Reference
    const cleanVerse = verseText.replace(/^["“]+|["”]+$/g, '').trim();
    const quoteText = `“${cleanVerse}”`;
    const refText = `${reference.trim().toUpperCase()} · ${translation}`;

    // 3. Line wrapping helper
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

    // 4. Intelligent Dynamic Typography Fitting:
    // Short scripture: Bolder, larger font (54px - 64px) for majestic prominence.
    // Long scripture: Gracefully scale down font size so it fits inside the printable area without overflow.
    const maxContentHeight = 760;
    const maxLineWidth = 860;
    const charCount = cleanVerse.length;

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

    while (fontSize >= minFontSize) {
      const weight = fontSize >= 50 ? '700' : fontSize >= 38 ? '600' : '500';
      ctx.font = `${weight} ${fontSize}px "Cinzel", "Playfair Display", "Merriweather", "Georgia", serif`;
      lines = wrapText(ctx, quoteText, maxLineWidth);

      lineHeight = fontSize * (fontSize > 46 ? 1.44 : 1.38);
      const textBlockHeight = lines.length * lineHeight;
      const refFontSize = Math.max(22, Math.min(34, Math.round(fontSize * 0.62)));
      const gap = Math.max(28, Math.min(48, fontSize * 0.75));
      const totalHeight = textBlockHeight + gap + refFontSize + 25;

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

    // Center vertically in printable zone (y: 230 to 1200)
    const centerY = 715;
    let startY = centerY - totalBlockHeight / 2 + lineHeight * 0.8;
    if (startY < 265) startY = 265;

    // 5. Render Quote Text
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `${finalWeight} ${fontSize}px "Cinzel", "Playfair Display", "Georgia", "Times New Roman", serif`;
    ctx.fillStyle = selectedTemplate.textColor;

    if (selectedTemplate.isDark) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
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

    // 6. Render Ornate Golden Divider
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

    // Center Diamond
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
  }, [selectedTemplate, loadedImage, verseText, reference, translation]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    const safeRef = reference.replace(/[\s:]+/g, '-');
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
            const file = new File([blob], `${reference}.png`, {
              type: 'image/png',
            });
            await navigator.share({
              title: `${reference} — My Bible Buddy`,
              text: `"${verseText}" — ${reference} (${translation})`,
              files: [file],
            });
          } else {
            await navigator.share({
              title: `${reference} — My Bible Buddy`,
              text: `"${verseText}" — ${reference} (${translation})\n\nMy Bible Buddy: https://mybiblebuddy.vercel.app`,
            });
          }
        }, 'image/png');
      } else {
        handleDownload();
      }
    } catch {
      // Ignored
    } finally {
      setSharing(false);
    }
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(
        `"${verseText}" — ${reference} (${translation})\n\nMy Bible Buddy: https://mybiblebuddy.vercel.app`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Studio Header */}
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 sm:p-7 space-y-3 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                <Palette className="w-4 h-4" />
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                Creative Studio
              </span>
            </div>
            <h1 className="font-serif font-bold text-2xl sm:text-3xl text-[var(--text-primary)]">
              Scripture Art & Flashcard Generator
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              25 Handcrafted Biblical Themes · Intelligent Auto-Fitting
              Typography · Ready to Print & Memorize
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/chat"
              className="touch-target px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5 shadow-sm transition-all"
            >
              <MessageCircleHeart className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>Ask Bible Buddy</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Studio Workspace: Left Canvas + Right Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: LIVE CANVAS PREVIEW & EXPORT ACTIONS */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 sm:p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--text-secondary)] border-b border-[var(--border-subtle)] pb-2.5">
              <span className="flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-[var(--accent-primary)]" />
                <span>Card Preview ({selectedTemplate.name})</span>
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">
                1122 × 1402 px
              </span>
            </div>

            {/* Canvas Container */}
            <div className="flex items-center justify-center p-2 rounded-2xl bg-black/25 border border-[var(--border-subtle)] min-h-[380px] max-h-[64vh] overflow-hidden">
              <canvas
                ref={canvasRef}
                className="max-h-full max-w-full aspect-[1122/1402] rounded-xl shadow-2xl object-contain"
              />
            </div>

            {/* Quick Export Toolbar */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                onClick={handleCopyText}
                className="touch-target py-2.5 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="text-emerald-500">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Text</span>
                  </>
                )}
              </button>

              <button
                onClick={handleDownload}
                className="touch-target py-2.5 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>Save PNG</span>
              </button>

              <button
                onClick={handleShare}
                disabled={sharing}
                className="touch-target py-2.5 px-3 rounded-xl btn-sanctuary-gold text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share Card</span>
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: CONTROLS, VERSE EDITOR & 25 THEMES */}
        <div className="lg:col-span-6 space-y-5">
          {/* 1. Scripture Text & Reference Editor */}
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 sm:p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[var(--text-primary)] flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-[var(--accent-primary)]" />
                <span>Scripture Passage:</span>
              </span>
              <button
                onClick={handleAutoMatchTheme}
                className="text-[11px] font-semibold text-[var(--accent-primary)] hover:underline flex items-center gap-1"
                title="Analyzes the passage and chooses the best matching art card"
              >
                <Palette className="w-3 h-3" />
                <span>Auto-Match Theme</span>
              </button>
            </div>

            <textarea
              value={verseText}
              onChange={(e) => setVerseText(e.target.value)}
              rows={4}
              placeholder="Enter scripture passage..."
              className="w-full p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] leading-relaxed font-serif"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                  Reference
                </label>
                <input
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="e.g. John 3:16"
                  className="w-full p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-bold text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                  Translation
                </label>
                <select
                  value={translation}
                  onChange={(e) => setTranslation(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-bold text-[var(--text-primary)]"
                >
                  {TRANSLATIONS.map((tr) => (
                    <option key={tr} value={tr}>
                      {tr}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 2. Theme Gallery (25 Art Templates) */}
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 sm:p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[var(--text-primary)] flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-[var(--accent-primary)]" />
                <span>Select Art Theme ({FLASHCARD_TEMPLATES.length} Available)</span>
              </span>
              <span className="text-[10px] text-[var(--accent-primary)] font-semibold">
                {selectedTemplate.name}
              </span>
            </div>

            {/* Category Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs scrollbar-none">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all ${
                    categoryFilter === cat
                      ? 'btn-sanctuary text-white shadow-xs'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Template Thumbnails Grid */}
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5 max-h-[260px] overflow-y-auto p-1 scrollbar-thin">
              {filteredTemplates.map((t) => {
                const isSelected = t.id === selectedTemplate.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setSelectedTemplate(t)}
                    title={`${t.name} (${t.category})\n${t.description}`}
                    className={`group relative rounded-xl overflow-hidden border-2 aspect-[1122/1402] transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[var(--accent-gold)] shadow-xs'
                        : 'border-[var(--border-subtle)] opacity-85 hover:opacity-100 hover:border-[var(--accent-gold)]/60'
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
                    <div className="absolute inset-x-0 bottom-0 bg-black/75 px-1 py-0.5 text-[8px] font-bold text-white truncate text-center">
                      {t.name.split(' ')[0]}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Beloved Scripture Memory Presets */}
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 sm:p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--text-primary)]">
              <span>Quick Memory Verse Presets:</span>
              <span className="text-[10px] text-[var(--text-muted)]">
                Click any verse to auto-load
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {MEMORY_PRESETS.map((p) => (
                <button
                  key={p.reference}
                  onClick={() => handleSelectPreset(p)}
                  className={`p-2.5 rounded-xl border text-start transition-all ${
                    reference === p.reference
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] shadow-sm'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)]/50'
                  }`}
                >
                  <p className="text-[11px] font-bold truncate text-[var(--text-primary)]">
                    {p.reference}
                  </p>
                  <p className="text-[9px] text-[var(--accent-primary)] font-semibold truncate">
                    {p.title}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
