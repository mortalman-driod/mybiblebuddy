'use client';

import React, { useState } from 'react';
import { type BookCategory } from '@/db/schema';
import {
  Flame,
  Shield,
  Heart,
  Crown,
  Compass,
  BookOpen,
  Sparkles,
  Zap,
  Footprints,
  Anchor,
} from 'lucide-react';

interface BookCoverImageProps {
  id: string;
  title: string;
  author?: string;
  category: BookCategory;
  coverUrl?: string;
  className?: string;
  aspectRatio?: 'book' | 'square' | 'wide';
}

const CATEGORY_THEMES: Record<
  BookCategory,
  {
    bgGradient: string;
    goldAccent: string;
    borderGrad: string;
    icon: typeof Flame;
    foilColor: string;
    sublabel: string;
  }
> = {
  'holy-spirit': {
    bgGradient: 'from-[#081a33] via-[#0f2d52] to-[#051122]',
    goldAccent: '#fef08a',
    borderGrad: 'from-amber-300 via-yellow-400 to-amber-600',
    icon: Flame,
    foilColor: '#fef3c7',
    sublabel: 'HOLY SPIRIT & POWER',
  },
  faith: {
    bgGradient: 'from-[#0a271b] via-[#103d2b] to-[#051911]',
    goldAccent: '#fde047',
    borderGrad: 'from-emerald-300 via-amber-300 to-emerald-600',
    icon: Shield,
    foilColor: '#f0fdf4',
    sublabel: 'FAITH & VICTORY',
  },
  healing: {
    bgGradient: 'from-[#330c12] via-[#4d131c] to-[#1f060b]',
    goldAccent: '#fde68a',
    borderGrad: 'from-rose-400 via-amber-300 to-rose-700',
    icon: Heart,
    foilColor: '#ffe4e6',
    sublabel: 'DIVINE HEALING',
  },
  'gods-generals': {
    bgGradient: 'from-[#220a2e] via-[#351047] to-[#14051c]',
    goldAccent: '#fef08a',
    borderGrad: 'from-amber-300 via-purple-300 to-amber-600',
    icon: Crown,
    foilColor: '#fef3c7',
    sublabel: "GOD'S GENERALS & REVIVAL",
  },
  'hearing-from-god': {
    bgGradient: 'from-[#2c1809] via-[#42250e] to-[#1a0e05]',
    goldAccent: '#fde68a',
    borderGrad: 'from-amber-300 via-yellow-300 to-amber-700',
    icon: Compass,
    foilColor: '#fffbeb',
    sublabel: "HEARING GOD'S VOICE",
  },
  addiction: {
    bgGradient: 'from-[#14161a] via-[#1f2229] to-[#0d0e11]',
    goldAccent: '#e2e8f0',
    borderGrad: 'from-amber-300 via-slate-300 to-amber-600',
    icon: Anchor,
    foilColor: '#f8fafc',
    sublabel: 'FREEDOM & DELIVERANCE',
  },
  'bible-commentary': {
    bgGradient: 'from-[#24180d] via-[#382515] to-[#140d07]',
    goldAccent: '#fde68a',
    borderGrad: 'from-amber-300 via-amber-400 to-amber-800',
    icon: BookOpen,
    foilColor: '#fef3c7',
    sublabel: 'EXPOSITION & COMMENTARY',
  },
  evangelism: {
    bgGradient: 'from-[#331c05] via-[#4d2b09] to-[#1f1003]',
    goldAccent: '#fef08a',
    borderGrad: 'from-amber-300 via-orange-300 to-amber-700',
    icon: Zap,
    foilColor: '#fffbeb',
    sublabel: 'EVANGELISM & SOULS',
  },
  discipleship: {
    bgGradient: 'from-[#290d16] via-[#3d1321] to-[#17060c]',
    goldAccent: '#fde68a',
    borderGrad: 'from-amber-300 via-yellow-300 to-amber-600',
    icon: Footprints,
    foilColor: '#fdf2f8',
    sublabel: 'DISCIPLESHIP & MATURITY',
  },
  'character-emotions': {
    bgGradient: 'from-[#191924] via-[#242436] to-[#0e0e14]',
    goldAccent: '#fde68a',
    borderGrad: 'from-amber-300 via-indigo-300 to-amber-600',
    icon: Sparkles,
    foilColor: '#f1f5f9',
    sublabel: 'CHARACTER & TEMPERAMENT',
  },
  other: {
    bgGradient: 'from-[#18181b] via-[#27272a] to-[#09090b]',
    goldAccent: '#fde68a',
    borderGrad: 'from-amber-300 via-yellow-400 to-amber-700',
    icon: BookOpen,
    foilColor: '#fffdfa',
    sublabel: 'CLASSIC THEOLOGY',
  },
};

export function BookCoverImage({
  title,
  author,
  category,
  coverUrl,
  className = '',
  aspectRatio = 'book',
}: BookCoverImageProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const theme = CATEGORY_THEMES[category] ?? CATEGORY_THEMES.other;
  const CategoryIcon = theme.icon;

  const ratioClass =
    aspectRatio === 'book'
      ? 'aspect-[2/3]'
      : aspectRatio === 'square'
      ? 'aspect-square'
      : 'aspect-[16/9]';

  return (
    <div
      className={`relative w-full ${ratioClass} rounded-xl overflow-hidden select-none shadow-md group-hover:shadow-xl transition-all duration-300 ${className}`}
    >
      {/* 1. Optional Real Image Preview (if provided and loaded) */}
      {coverUrl && !imgFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={coverUrl}
          alt={title}
          className="w-full h-full object-cover rounded-xl"
          onError={() => setImgFailed(true)}
        />
      ) : (
        /* 2. Authentic Leather-Bound & Gold-Embossed Hardcover */
        <div
          className={`w-full h-full bg-gradient-to-b ${theme.bgGradient} p-3 sm:p-4 flex flex-col justify-between text-center relative border border-amber-500/30 overflow-hidden`}
        >
          {/* Physical Book Spine Highlight (Left Edge Embossing) */}
          <div className="absolute top-0 bottom-0 left-0 w-3 bg-gradient-to-r from-black/60 via-white/10 to-transparent pointer-events-none z-10" />
          <div className="absolute top-0 bottom-0 left-3 w-0.5 bg-black/40 pointer-events-none z-10" />

          {/* Book Page Edges Shadow (Right Edge) */}
          <div className="absolute top-0 bottom-0 right-0 w-1 bg-gradient-to-l from-black/40 to-transparent pointer-events-none z-10" />

          {/* Subtle Leather Texture Vignette */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(255,255,255,0.06)_0%,rgba(0,0,0,0.55)_100%)] pointer-events-none" />

          {/* Gold Engraved Outer Border */}
          <div className="absolute inset-2 border border-amber-400/40 rounded-lg pointer-events-none" />
          <div className="absolute inset-2.5 border border-amber-400/20 rounded-md pointer-events-none" />

          {/* Top Section: Category & Insignia */}
          <div className="relative z-10 pt-1 flex flex-col items-center">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-amber-400/60 bg-black/40 flex items-center justify-center text-amber-300 shadow-xs mb-1">
              <CategoryIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.2]" />
            </div>
            <span className="text-[8px] sm:text-[9px] font-bold tracking-[0.2em] uppercase text-amber-300/80">
              {theme.sublabel}
            </span>
          </div>

          {/* Center Section: Book Title (Embossed Gold Foil Typography) */}
          <div className="relative z-10 my-auto px-1">
            <div className="w-6 h-0.5 mx-auto mb-1.5 rounded-full bg-amber-400/50" />
            <h4
              className="font-serif font-bold text-xs sm:text-sm md:text-base leading-snug line-clamp-3 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]"
              style={{ color: theme.foilColor }}
            >
              {title}
            </h4>
            <div className="w-6 h-0.5 mx-auto mt-1.5 rounded-full bg-amber-400/50" />
          </div>

          {/* Bottom Section: Author Name in Gold Foil Lettering */}
          <div className="relative z-10 pb-0.5">
            <p className="text-[9px] sm:text-[10px] font-semibold text-amber-300/90 tracking-wide font-serif truncate">
              {author || 'Classical Ministry Author'}
            </p>
            <span className="text-[7px] text-amber-400/60 uppercase tracking-widest block mt-0.5">
              Unabridged Edition
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
