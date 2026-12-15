'use client';

import React from 'react';

export type SpiritualAvatarId =
  | 'monogram-gold'
  | 'monogram-burgundy'
  | 'monogram-navy'
  | 'monogram-olive'
  | 'monogram-parchment'
  | 'ark-scriptures'
  | 'radiant-cross'
  | 'holy-dove'
  | 'tree-life'
  | 'anchor-hope'
  | 'shepherds-lamp';

export interface SpiritualAvatarInfo {
  id: SpiritualAvatarId;
  name: string;
  category: 'monogram' | 'seal';
  scripture: string;
  meaning: string;
}

export const SPIRITUAL_AVATARS: SpiritualAvatarInfo[] = [
  {
    id: 'monogram-gold',
    name: 'Sacred Gold Monogram',
    category: 'monogram',
    scripture: 'Revelation 3:18',
    meaning: 'Refined in divine fire & royal grace',
  },
  {
    id: 'monogram-burgundy',
    name: 'Royal Burgundy Monogram',
    category: 'monogram',
    scripture: '1 Peter 2:9',
    meaning: 'Royal priesthood & covenant redemption',
  },
  {
    id: 'monogram-navy',
    name: 'Covenant Navy Monogram',
    category: 'monogram',
    scripture: 'Exodus 24:10',
    meaning: 'Heavenly pavement & steadfast faithfulness',
  },
  {
    id: 'monogram-olive',
    name: 'Mount Olive Monogram',
    category: 'monogram',
    scripture: 'Psalm 52:8',
    meaning: 'Flourishing olive tree in the house of God',
  },
  {
    id: 'monogram-parchment',
    name: 'Ancient Linen Monogram',
    category: 'monogram',
    scripture: 'Psalm 119:103',
    meaning: 'Pure sacred parchment & living truth',
  },
  {
    id: 'ark-scriptures',
    name: 'Holy Bible Codex',
    category: 'seal',
    scripture: 'Psalm 119:105',
    meaning: 'Lamp unto my feet and light to my path',
  },
  {
    id: 'radiant-cross',
    name: 'Covenant Cross',
    category: 'seal',
    scripture: 'Galatians 6:14',
    meaning: 'Glorying only in Christ’s redemptive love',
  },
  {
    id: 'holy-dove',
    name: 'Holy Spirit Dove',
    category: 'seal',
    scripture: 'Matthew 3:16',
    meaning: 'Led by the Spirit in peace and intimacy',
  },
  {
    id: 'tree-life',
    name: 'Living Vine & Branches',
    category: 'seal',
    scripture: 'John 15:5',
    meaning: 'Abiding fruitfully in the True Vine',
  },
  {
    id: 'anchor-hope',
    name: 'Anchor of Hope',
    category: 'seal',
    scripture: 'Hebrews 6:19',
    meaning: 'Steadfast and sure within the veil',
  },
];

export function SpiritualAvatarSeal({
  id,
  className = 'w-10 h-10',
  name = 'Beloved',
}: {
  id: string;
  className?: string;
  name?: string;
}) {
  const [imgFailed, setImgFailed] = React.useState(false);

  React.useEffect(() => {
    setImgFailed(false);
  }, [id]);

  // If it's a real uploaded user photo (base64 or remote URL)
  if (
    !imgFailed &&
    (id.startsWith('data:image/') ||
      id.startsWith('http://') ||
      id.startsWith('https://') ||
      id.startsWith('/uploads/'))
  ) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={id}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${className} object-cover rounded-full border border-amber-500/40 shadow-xs`}
      />
    );
  }

  const initial = (name.trim()[0] || 'B').toUpperCase();
  const cleanId = id.replace(/^emoji:/, '');

  // 1. TYPOGRAPHIC MONOGRAM SEALS (Authentic, Dignified, Non-AI)
  if (cleanId === 'monogram-gold') {
    return (
      <div className={`${className} rounded-full flex items-center justify-center font-serif font-bold text-amber-950 bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 border border-amber-300 shadow-xs select-none`}>
        <span className="text-[55%] leading-none drop-shadow-[0_1px_1px_rgba(255,255,255,0.4)]">{initial}</span>
      </div>
    );
  }

  if (cleanId === 'monogram-burgundy') {
    return (
      <div className={`${className} rounded-full flex items-center justify-center font-serif font-bold text-amber-200 bg-gradient-to-br from-[#4a0d18] via-[#35070f] to-[#1f0308] border border-amber-400/60 shadow-xs select-none`}>
        <span className="text-[55%] leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">{initial}</span>
      </div>
    );
  }

  if (cleanId === 'monogram-navy') {
    return (
      <div className={`${className} rounded-full flex items-center justify-center font-serif font-bold text-amber-200 bg-gradient-to-br from-[#0c2340] via-[#08182b] to-[#040e1a] border border-amber-400/50 shadow-xs select-none`}>
        <span className="text-[55%] leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">{initial}</span>
      </div>
    );
  }

  if (cleanId === 'monogram-olive') {
    return (
      <div className={`${className} rounded-full flex items-center justify-center font-serif font-bold text-amber-100 bg-gradient-to-br from-[#1a3826] via-[#102418] to-[#0a170f] border border-amber-400/50 shadow-xs select-none`}>
        <span className="text-[55%] leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">{initial}</span>
      </div>
    );
  }

  if (cleanId === 'monogram-parchment') {
    return (
      <div className={`${className} rounded-full flex items-center justify-center font-serif font-bold text-stone-900 bg-gradient-to-br from-[#faf6ed] via-[#ede3d1] to-[#ded0b8] border border-amber-600/40 shadow-xs select-none`}>
        <span className="text-[55%] leading-none drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)]">{initial}</span>
      </div>
    );
  }

  // 2. AUTHENTIC HERALDIC CHRISTIAN SEALS (Clean geometric line vectors)
  switch (cleanId) {
    case 'ark-scriptures':
    case 'bible':
      return (
        <svg viewBox="0 0 100 100" fill="none" className={className}>
          <circle cx="50" cy="50" r="46" fill="#181512" stroke="#d97706" strokeWidth="2.5" />
          <circle cx="50" cy="50" r="41" stroke="#fbbf24" strokeWidth="0.8" opacity="0.6" />
          {/* Holy Bible Book */}
          <path d="M50 42C43 38 31 38 18 42V72C31 68 43 68 50 72V42Z" fill="#faf7f2" stroke="#d97706" strokeWidth="2" strokeLinejoin="round" />
          <path d="M50 42C57 38 69 38 82 42V72C69 68 57 68 50 72V42Z" fill="#f4ede1" stroke="#d97706" strokeWidth="2" strokeLinejoin="round" />
          <line x1="50" y1="42" x2="50" y2="72" stroke="#78350f" strokeWidth="2" />
          {/* Golden Ribbon */}
          <path d="M50 72L46 82L50 80L54 82L50 72Z" fill="#d97706" />
        </svg>
      );

    case 'radiant-cross':
    case 'light':
      return (
        <svg viewBox="0 0 100 100" fill="none" className={className}>
          <circle cx="50" cy="50" r="46" fill="#1e1319" stroke="#d97706" strokeWidth="2.5" />
          <circle cx="50" cy="50" r="41" stroke="#fbbf24" strokeWidth="0.8" opacity="0.5" />
          {/* Cross & Ray Halo */}
          <circle cx="50" cy="38" r="14" stroke="#f59e0b" strokeWidth="1.2" opacity="0.4" />
          <rect x="47" y="18" width="6" height="60" rx="1.5" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
          <rect x="26" y="32" width="48" height="6" rx="1.5" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
        </svg>
      );

    case 'holy-dove':
    case 'dove':
      return (
        <svg viewBox="0 0 100 100" fill="none" className={className}>
          <circle cx="50" cy="50" r="46" fill="#141829" stroke="#d97706" strokeWidth="2.5" />
          <circle cx="50" cy="50" r="41" stroke="#fbbf24" strokeWidth="0.8" opacity="0.5" />
          {/* Elegant Dove Wings */}
          <path d="M50 36C42 26 26 25 18 31C16 33 18 36 22 37C32 38 42 42 50 50C58 42 68 38 78 37C82 36 84 33 82 31C74 25 58 26 50 36Z" fill="#ffffff" stroke="#fef08a" strokeWidth="1.5" />
          <path d="M50 32C48 32 46 34 46 37C46 41 48 46 50 54C52 46 54 41 54 37C54 34 52 32 50 32Z" fill="#ffffff" />
          <path d="M47 52L42 62L50 58L58 62L53 52Z" fill="#fef08a" />
          <path d="M50 32C52 28 58 26 62 26C60 29 55 33 50 32Z" fill="#34d399" />
        </svg>
      );

    case 'tree-life':
    case 'scroll':
    case 'olive':
      return (
        <svg viewBox="0 0 100 100" fill="none" className={className}>
          <circle cx="50" cy="50" r="46" fill="#0d1f14" stroke="#d97706" strokeWidth="2.5" />
          <circle cx="50" cy="50" r="41" stroke="#fbbf24" strokeWidth="0.8" opacity="0.5" />
          {/* Living Branch with Leaves */}
          <path d="M50 78V35" stroke="#d97706" strokeWidth="3" strokeLinecap="round" />
          <path d="M50 60C40 56 36 44 34 38C40 40 48 48 50 60Z" fill="#34d399" stroke="#d97706" strokeWidth="1.2" />
          <path d="M50 52C60 48 64 36 66 30C60 32 52 40 50 52Z" fill="#34d399" stroke="#d97706" strokeWidth="1.2" />
          <path d="M50 38C42 32 38 22 36 18C42 20 48 28 50 38Z" fill="#10b981" stroke="#d97706" strokeWidth="1.2" />
          <circle cx="50" cy="22" r="3" fill="#fef08a" />
        </svg>
      );

    case 'anchor-hope':
    case 'mountain':
    default:
      return (
        <svg viewBox="0 0 100 100" fill="none" className={className}>
          <circle cx="50" cy="50" r="46" fill="#081f2c" stroke="#d97706" strokeWidth="2.5" />
          <circle cx="50" cy="50" r="41" stroke="#38bdf8" strokeWidth="0.8" opacity="0.5" />
          <circle cx="50" cy="26" r="6" stroke="#fef08a" strokeWidth="2.5" fill="none" />
          <rect x="34" y="34" width="32" height="4" rx="2" fill="#fef08a" />
          <rect x="48" y="30" width="4" height="42" rx="2" fill="#fef08a" />
          <path d="M26 54C26 68 38 74 50 74C62 74 74 68 74 54" stroke="#fef08a" strokeWidth="4" strokeLinecap="round" fill="none" />
        </svg>
      );
  }
}
