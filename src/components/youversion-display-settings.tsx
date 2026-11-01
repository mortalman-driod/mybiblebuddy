'use client';

import React from 'react';
import { X, Sun, Moon, Type, AlignLeft } from 'lucide-react';

interface YouVersionDisplaySettingsProps {
  isOpen: boolean;
  onClose: () => void;
  fontSize: number;
  setFontSize: (size: number) => void;
  fontType: 'serif' | 'sans';
  setFontType: (type: 'serif' | 'sans') => void;
  showRedLetters: boolean;
  setShowRedLetters: (show: boolean) => void;
  theme: 'light' | 'dark' | 'sepia';
  setTheme: (theme: 'light' | 'dark' | 'sepia') => void;
}

export function YouVersionDisplaySettings({
  isOpen,
  onClose,
  fontSize,
  setFontSize,
  fontType,
  setFontType,
  showRedLetters,
  setShowRedLetters,
  theme,
  setTheme,
}: YouVersionDisplaySettingsProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 space-y-5 shadow-2xl anim-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2">
            <span className="font-serif font-bold text-lg text-[var(--text-primary)]">Aa</span>
            <h3 className="font-serif font-bold text-base text-[var(--text-primary)]">
              Reading Display
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] tactile-press"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1. Font Size Scaling (A- and A+) */}
        <div className="space-y-2">
          <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Font Size ({fontSize}px)
          </label>
          <div className="flex items-center justify-between gap-3 p-2 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
            <button
              onClick={() => setFontSize(Math.max(14, fontSize - 2))}
              disabled={fontSize <= 14}
              className="flex-1 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-bold text-[var(--text-primary)] disabled:opacity-40 tactile-press"
            >
              A-
            </button>
            <span className="font-sans font-bold text-sm text-[var(--text-primary)] min-w-[3rem] text-center">
              {fontSize}px
            </span>
            <button
              onClick={() => setFontSize(Math.min(28, fontSize + 2))}
              disabled={fontSize >= 28}
              className="flex-1 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-base font-bold text-[var(--text-primary)] disabled:opacity-40 tactile-press"
            >
              A+
            </button>
          </div>
        </div>

        {/* 2. Typeface: Serif vs Sans */}
        <div className="space-y-2">
          <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Typography
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setFontType('serif')}
              className={`p-3 rounded-2xl border text-center transition-all tactile-press ${
                fontType === 'serif'
                  ? 'btn-sanctuary text-white shadow-xs font-bold'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="font-serif text-base block">Charter Serif</span>
              <span className="text-[10px] opacity-75">Classic Holy Bible</span>
            </button>
            <button
              onClick={() => setFontType('sans')}
              className={`p-3 rounded-2xl border text-center transition-all tactile-press ${
                fontType === 'sans'
                  ? 'btn-sanctuary text-white shadow-xs font-bold'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="font-sans text-base block">Modern Sans</span>
              <span className="text-[10px] opacity-75">Clean Screen Font</span>
            </button>
          </div>
        </div>

        {/* 3. Theme Selector */}
        <div className="space-y-2">
          <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Sanctuary Theme
          </label>
          <div className="grid grid-cols-3 gap-2 text-xs font-bold">
            <button
              onClick={() => setTheme('light')}
              className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all tactile-press ${
                theme === 'light'
                  ? 'border-[var(--accent-primary)] ring-2 ring-amber-500/20 bg-amber-50 text-amber-900 font-extrabold'
                  : 'border-[var(--border-subtle)] bg-[#f9f7f2] text-stone-800'
              }`}
            >
              <Sun className="w-4 h-4 text-amber-600" />
              <span>Daylight</span>
            </button>
            <button
              onClick={() => setTheme('sepia')}
              className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all tactile-press ${
                theme === 'sepia'
                  ? 'border-amber-700 ring-2 ring-amber-700/20 bg-[#ebdcc3] text-[#292524] font-extrabold'
                  : 'border-[var(--border-subtle)] bg-[#f4ebd9] text-[#292524]'
              }`}
            >
              <AlignLeft className="w-4 h-4 text-[#92400e]" />
              <span>Sepia</span>
            </button>
            <button
              onClick={() => setTheme('dark')}
              className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all tactile-press ${
                theme === 'dark'
                  ? 'border-amber-500 ring-2 ring-amber-500/20 bg-[#1e1b18] text-[#faf8f5] font-extrabold'
                  : 'border-[var(--border-subtle)] bg-[#121110] text-[#a8a29e]'
              }`}
            >
              <Moon className="w-4 h-4 text-indigo-400" />
              <span>Night</span>
            </button>
          </div>
        </div>

        {/* 4. Words of Christ (Red Letters) */}
        <div className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center justify-between gap-3 text-xs">
          <div>
            <span className="font-bold text-[var(--text-primary)] block">
              Red Letter Edition
            </span>
            <span className="text-[10px] text-[var(--text-muted)]">
              Highlight spoken words of Christ with reverent crimson ink
            </span>
          </div>
          <input
            type="checkbox"
            checked={showRedLetters}
            onChange={(e) => setShowRedLetters(e.target.checked)}
            className="w-4 h-4 rounded accent-rose-600 cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}
