'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';

const OPENING_ANIMATION_KEY = 'my_bible_buddy_intro_seen_v3';

export function AppOpeningAnimation() {
  const [visible, setVisible] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const [logoLoaded, setLogoLoaded] = useState(true);

  const startAnimation = useCallback(() => {
    setVisible(true);
    setFadingOut(false);

    // Fade out at 3.2s, unmount at 3.7s
    const timerFade = setTimeout(() => {
      setFadingOut(true);
    }, 3200);

    const timerUnmount = setTimeout(() => {
      setVisible(false);
    }, 3750);

    return () => {
      clearTimeout(timerFade);
      clearTimeout(timerUnmount);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Listen for custom replay event from Settings or Navigation
    const handleReplay = () => {
      startAnimation();
    };
    window.addEventListener('selah-replay-intro', handleReplay);

    try {
      const urlParams = new URLSearchParams(window.location.search);
      const forceIntro = urlParams.get('intro') === '1';
      const alreadySeen = sessionStorage.getItem(OPENING_ANIMATION_KEY);
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if ((forceIntro || !alreadySeen) && !prefersReducedMotion) {
        sessionStorage.setItem(OPENING_ANIMATION_KEY, 'true');
        const cleanup = startAnimation();
        return () => {
          window.removeEventListener('selah-replay-intro', handleReplay);
          cleanup?.();
        };
      }
    } catch {
      // Ignore storage errors
    }

    return () => {
      window.removeEventListener('selah-replay-intro', handleReplay);
    };
  }, [startAnimation]);

  if (!visible) return null;

  const handleDismiss = () => {
    setFadingOut(true);
    setTimeout(() => setVisible(false), 380);
  };

  return (
    <div
      onClick={handleDismiss}
      className={`fixed inset-0 z-[120] flex flex-col items-center justify-center p-6 bg-[#0a0908] text-[#faf7f2] select-none cursor-pointer overflow-hidden transition-all duration-500 ease-out ${
        fadingOut ? 'opacity-0 pointer-events-none scale-105' : 'opacity-100'
      }`}
      role="banner"
      aria-label="My Bible Buddy Opening"
    >
      {/* Deep nocturnal sacred aura */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(180,131,62,0.22)_0%,rgba(10,9,8,0.98)_70%)] pointer-events-none" />

      {/* Floating subtle ember particles */}
      <div className="absolute inset-0 pointer-events-none opacity-40">
        <div className="absolute top-1/4 left-1/5 w-1 h-1 rounded-full bg-amber-300 blur-xs animate-ping" />
        <div className="absolute top-1/3 right-1/4 w-1.5 h-1.5 rounded-full bg-amber-200 blur-xs animate-pulse" />
        <div className="absolute bottom-1/4 left-1/3 w-1 h-1 rounded-full bg-amber-400 blur-xs" />
        <div className="absolute bottom-1/3 right-1/5 w-1.5 h-1.5 rounded-full bg-amber-100 blur-xs animate-ping" />
      </div>

      {/* Skip Button in upper corner */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleDismiss();
        }}
        className="absolute top-6 right-6 z-30 px-3.5 py-1.5 rounded-full border border-amber-500/30 bg-black/40 hover:bg-black/70 backdrop-blur-md text-[11px] font-bold text-amber-200/90 hover:text-white flex items-center gap-1.5 transition-all shadow-md group"
      >
        <span>Enter Sanctuary</span>
        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
      </button>

      {/* CENTERED LOGO REVEAL & BREATHING ANIMATION */}
      <div className="relative flex flex-col items-center text-center space-y-6 max-w-sm mx-auto">
        {/* Pulsing Sacred Halo behind the App Logo */}
        <div className="relative flex items-center justify-center">
          <div className="absolute w-48 h-48 sm:w-56 sm:h-56 rounded-full bg-gradient-to-tr from-amber-500/30 via-yellow-300/20 to-transparent blur-2xl animate-pulse pointer-events-none" />
          <div className="absolute w-40 h-40 sm:w-44 sm:h-44 rounded-full border border-amber-500/30 animate-spin [animation-duration:18s] pointer-events-none" />

          {/* THE OFFICIAL BIBLE BUDDY APP LOGO */}
          <div className="relative z-10 w-32 h-32 sm:w-36 sm:h-36 rounded-3xl p-1.5 border-2 border-amber-400/80 shadow-[0_0_50px_rgba(245,158,11,0.55)] bg-gradient-to-b from-[#2a2015] via-[#141210] to-[#0a0908] overflow-hidden anim-sanctuary-breathe transition-transform">
            {/* Shimmer light sweep across the logo */}
            <div className="absolute -inset-full bg-gradient-to-r from-transparent via-white/20 to-transparent -rotate-45 translate-x-[-150%] animate-[shimmer_2.5s_infinite] pointer-events-none z-20" />

            {/* Logo Image */}
            {logoLoaded ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src="/icons/logo.png"
                alt="My Bible Buddy"
                className="w-full h-full object-cover rounded-2xl drop-shadow-[0_4px_16px_rgba(0,0,0,0.8)]"
                onError={() => setLogoLoaded(false)}
              />
            ) : (
              /* High-fidelity vector fallback */
              <div className="w-full h-full rounded-2xl bg-[#0d233a] flex items-center justify-center border border-amber-500/30">
                <svg viewBox="0 0 100 100" fill="none" className="w-4/5 h-4/5">
                  <circle cx="50" cy="38" r="16" fill="#f59e0b" fillOpacity="0.3" />
                  <path d="M50 20V36M42 26H58" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
                  <path d="M20 74C32 70 44 71 50 74C56 71 68 70 80 74V45C68 41 56 42 50 45C44 42 32 41 20 45V74Z" fill="#fffdfa" stroke="#f59e0b" strokeWidth="2" />
                </svg>
              </div>
            )}
          </div>
        </div>

        {/* APP TITLE & COVENANT SUBTITLE */}
        <div className="space-y-2 z-10">
          <div className="flex items-center justify-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.25em] text-amber-400/90">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Sacred Sanctuary</span>
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          </div>

          <h1 className="font-serif font-bold text-2xl sm:text-3xl tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-amber-300 to-amber-100 drop-shadow-md">
            MY BIBLE BUDDY
          </h1>

          <p className="text-xs sm:text-sm text-amber-200/70 font-serif italic max-w-xs mx-auto">
            Scripture · 159 Classics · Spiritual Companion
          </p>
        </div>

        {/* Ambient Loading Ray */}
        <div className="w-36 h-0.5 rounded-full bg-gradient-to-r from-transparent via-amber-400 to-transparent animate-pulse" />
      </div>
    </div>
  );
}

/**
 * Triggers replaying the App Opening Animation on demand.
 */
export function replayAppOpeningAnimation(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('selah-replay-intro'));
  }
}

