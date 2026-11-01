'use client';

import React, { useState } from 'react';

interface LogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
}

export function BibleBuddyLogo({
  className = 'w-10 h-10',
  size,
  showText = false,
}: LogoProps) {
  const [imgError, setImgError] = useState(false);
  const style = size ? { width: size, height: size } : undefined;

  return (
    <div className="relative inline-flex items-center gap-2.5 shrink-0">
      <div
        className={`relative flex items-center justify-center shrink-0 rounded-2xl overflow-hidden shadow-xs border border-[var(--border-subtle)] bg-[#0d233a] ${className}`}
        style={style}
      >
        {!imgError ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/icons/logo.png"
            alt="My Bible Buddy"
            className="w-full h-full object-cover"
            onError={() => setImgError(true)}
          />
        ) : (
          <svg
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full"
          >
            <rect width="100" height="100" rx="22" fill="#0d233a" />
            <circle cx="50" cy="38" r="16" fill="#f59e0b" fillOpacity="0.3" />
            <path
              d="M50 20V36M42 26H58"
              stroke="#f59e0b"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M20 74C32 70 44 71 50 74C56 71 68 70 80 74V45C68 41 56 42 50 45C44 42 32 41 20 45V74Z"
              fill="#fffdfa"
              stroke="#f59e0b"
              strokeWidth="2"
            />
          </svg>
        )}
      </div>

      {showText && (
        <div className="flex flex-col">
          <span className="font-serif font-bold text-sm tracking-tight text-[var(--text-primary)] leading-tight">
            My Bible Buddy
          </span>
          <span className="text-[10px] font-medium text-[var(--text-muted)] tracking-wide">
            Daily Walk & Scripture
          </span>
        </div>
      )}
    </div>
  );
}
