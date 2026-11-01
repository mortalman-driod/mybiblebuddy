'use client';

import React from 'react';

interface ScriptureCounselLogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
}

/**
 * Handcrafted Scripture Companion ("Selah") Sacred Insignia.
 * Symbolizes the Holy Spirit guiding believers into all truth through the Holy Scriptures.
 * Features an illuminated celestial dove descending upon the open Word of God with radiant gold light.
 */
export function ScriptureCounselLogo({
  className = 'w-10 h-10',
  size,
  showText = false,
}: ScriptureCounselLogoProps) {
  const style = size ? { width: size, height: size } : undefined;

  return (
    <div className="relative inline-flex items-center gap-2.5 shrink-0">
      <div
        className={`relative flex items-center justify-center shrink-0 rounded-2xl overflow-hidden shadow-xs border border-amber-500/40 bg-gradient-to-b from-[#241c13] via-[#17130e] to-[#0d0a08] ${className}`}
        style={style}
      >
        <svg
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full p-1"
        >
          <defs>
            {/* Pure Gold Bezel Gradient */}
            <linearGradient id="compGoldBezel" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="35%" stopColor="#f59e0b" />
              <stop offset="70%" stopColor="#b45309" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>

            {/* Radiant Celestial Halo */}
            <radialGradient id="compHalo" cx="50%" cy="38%" r="58%">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.55" />
              <stop offset="50%" stopColor="#d97706" stopOpacity="0.20" />
              <stop offset="100%" stopColor="#78350f" stopOpacity="0" />
            </radialGradient>

            {/* Dove Pure Light Gradient */}
            <linearGradient id="compDoveGrad" x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="60%" stopColor="#fef3c7" />
              <stop offset="100%" stopColor="#fde68a" />
            </linearGradient>

            {/* Parchment Page Gradient */}
            <linearGradient id="compPageGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fffdfa" />
              <stop offset="100%" stopColor="#f5ede0" />
            </linearGradient>
          </defs>

          {/* Background Ambient Celestial Halo */}
          <circle cx="50%" cy="45%" r="38" fill="url(#compHalo)" />

          {/* Outer Intricate Filigree Rim */}
          <circle
            cx="50%"
            cy="50%"
            r="46"
            stroke="url(#compGoldBezel)"
            strokeWidth="1.2"
            strokeDasharray="2 3"
            opacity="0.65"
          />

          {/* Light Beams Radiating From Heaven */}
          <line x1="50" y1="8" x2="50" y2="16" stroke="url(#compGoldBezel)" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="33" y1="13" x2="37" y2="20" stroke="url(#compGoldBezel)" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
          <line x1="67" y1="13" x2="63" y2="20" stroke="url(#compGoldBezel)" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
          <line x1="20" y1="24" x2="26" y2="28" stroke="url(#compGoldBezel)" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
          <line x1="80" y1="24" x2="74" y2="28" stroke="url(#compGoldBezel)" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />

          {/* The Holy Spirit Dove (Ascending/Descending Grace) */}
          <g filter="drop-shadow(0 0 6px rgba(251, 191, 36, 0.7))">
            {/* Left Wing */}
            <path
              d="M50 25C44 19 32 17 26 21C24 22.5 25 25 28 26C35 27 43 30 50 35Z"
              fill="url(#compDoveGrad)"
            />
            {/* Right Wing */}
            <path
              d="M50 25C56 19 68 17 74 21C76 22.5 75 25 72 26C65 27 57 30 50 35Z"
              fill="url(#compDoveGrad)"
            />
            {/* Dove Body & Head */}
            <path
              d="M50 19C48.5 19 47 21 47 23C47 25 48.5 28 50 36C51.5 28 53 25 53 23C53 21 51.5 19 50 19Z"
              fill="#ffffff"
            />
            {/* Tail Feathers */}
            <path
              d="M48 35L44 42L50 39L56 42L52 35Z"
              fill="url(#compDoveGrad)"
            />
          </g>

          {/* Open Holy Bible Codex (Foundation of Truth) */}
          {/* Left Leaf */}
          <path
            d="M50 49C42 46 30 46 16 50V78C30 74 42 74 50 78V49Z"
            fill="url(#compPageGrad)"
            stroke="url(#compGoldBezel)"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Right Leaf */}
          <path
            d="M50 49C58 46 70 46 84 50V78C70 74 58 74 50 78V49Z"
            fill="url(#compPageGrad)"
            stroke="url(#compGoldBezel)"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />

          {/* Center Spine Ridge */}
          <line
            x1="50"
            y1="49"
            x2="50"
            y2="78"
            stroke="#92400e"
            strokeWidth="2.2"
            strokeLinecap="round"
          />

          {/* Scripture Verse Lines (Left Leaf) */}
          <line x1="22" y1="56" x2="43" y2="55" stroke="#b45309" strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
          <line x1="22" y1="61" x2="43" y2="60" stroke="#b45309" strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
          <line x1="22" y1="66" x2="39" y2="65" stroke="#b45309" strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
          <line x1="22" y1="71" x2="41" y2="70" stroke="#b45309" strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />

          {/* Scripture Verse Lines (Right Leaf) */}
          <line x1="57" y1="55" x2="78" y2="56" stroke="#b45309" strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
          <line x1="57" y1="60" x2="78" y2="61" stroke="#b45309" strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
          <line x1="57" y1="65" x2="73" y2="66" stroke="#b45309" strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
          <line x1="57" y1="70" x2="76" y2="71" stroke="#b45309" strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />

          {/* Silk Bookmark Ribbon Hanging Below */}
          <path
            d="M50 78C50 78 47 86 44 89L50 87L56 89C53 86 50 78 50 78Z"
            fill="#b91c1c"
            stroke="#991b1b"
            strokeWidth="0.8"
          />
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col">
          <span className="font-serif font-bold text-sm tracking-tight text-[var(--text-primary)] leading-tight">
            Scripture Companion
          </span>
          <span className="text-[10px] font-medium text-[var(--accent-gold)] tracking-wide">
            Selah · Spiritual Friend & Guide
          </span>
        </div>
      )}
    </div>
  );
}

// Alias for seamless semantic naming
export const ScriptureCompanionLogo = ScriptureCounselLogo;
