# Selah — System Architecture (`docs/ARCHITECTURE.md`)

> **Status:** Draft v1.0 (Aligned with *Selah Architecture Prompt Pack* + Extended Study, Concordance, Growth Tracks & Phone Alarm Modules)  
> **Target Platform:** Installable Offline-First Progressive Web App (PWA) hosted on Vercel  

---

## 1. Product Vision & Scope

**Selah** is a calm, offline-first, installable spiritual reading, study, and meditation PWA built for mobile phones and desktop browsers. It combines the rigorous client-first architecture from the *Selah Architecture Prompt Pack* with five integrated ministry/study modules and a multi-layered phone alarm system:

1. **Offline-First Book Library & Audiobook Reader ("The Generals' Library")**
   - Import individual PDFs or bulk-import the 10 topical folders (159 books across *Holy Spirit, Faith, Bible Characters & Commentary, Healing, God's Generals, Evangelism, Hearing from God, Addiction, Character & Emotions, Discipleship*).
   - Client-side Web Worker PDF extraction (`pdfjs-dist`) and OCR fallback (`tesseract.js`) into clean reflowable chapters, plus hands-free device TTS (`WebSpeechEngine`) with sentence highlighting and wake-lock protection.
2. **Multi-Translation Offline Bible**
   - Public-domain / open-licensed translations bundled and cacheable offline: **KJV** (King James Version), **WEB** (World English Bible), **ASV** (American Standard Version), **BSB** (Berean Standard Bible), and **YLT** (Young's Literal Translation).
   - OSIS verse identifiers (`JHN.3.16`), side-by-side parallel translation view, instant reference parser (`John 3:16`, `1 Cor 13`), full-text Web Worker search, and deterministic Verse of the Day.
3. **Reverse Scripture Concordance & Cross-Book Commentary Engine**
   - During book text extraction, a citation scanner automatically detects every Scripture reference (`Romans 8:2`, `Galatians 5:16`, `Hebrews 11:1`, etc.) in every paragraph and indexes it by OSIS ID.
   - When reading any Bible chapter, users see an inline **"Commentary from Your Library"** drawer showing every passage across their imported books that expounds on that exact verse.
4. **"Ask the Library" Study Companion & "Compare Teachers" Synthesis**
   - Fast client-side semantic/BM25 search (MiniSearch in a Web Worker) across all imported book paragraphs and Bible verses, with optional AI synthesis when online.
   - Question-driven study (*"What do Kenneth Hagin and John G. Lake teach on healing?"*) with side-by-side author comparisons and 1-tap jump to the exact book, chapter, and paragraph.
5. **Guided Spiritual Growth Tracks, Daily Confession Deck & "God's Generals" Explorer**
   - **Growth Tracks:** 7-, 14-, and 30-day structured reading/listening plans mapped to the 10 topical categories.
   - **Daily Faith Confessions:** Swipeable declaration cards extracted from faith/healing/Spirit texts with TTS read-aloud.
   - **Revival History & God's Generals Hub:** Interactive timeline and biographical profiles connecting revivalists (*Smith Wigglesworth, John G. Lake, Kathryn Kuhlman, Oral Roberts, T.L. Osborn, Evan Roberts, William Branham*) directly to their books in the user's library.
6. **Meditation & Web Audio Soundscape Engine**
   - Single `AudioContext` with Web Audio `GainNode` routing (solving iOS Safari volume limitations), procedural ambient generator (warm pads, rain, wind, ocean), bells, breathing guide, and **"Read While Meditating"** (ducks ambient audio to 25% while TTS reads a Bible passage or book chapter).
7. **Phone Alarm & Daily Reminder System (`AlarmEngine`)**
   - Multi-layered reminder architecture designed around real mobile OS capabilities:
     1. **Web Push Notifications (Service Worker + VAPID):** Scheduled server/worker push notifications that wake the phone lock screen with quick actions (*"Read Today's Bible Chapter"*, *"Listen to Current Book"*, *"Snooze 10m"*).
     2. **In-App / Bedside Wake-Lock Alarm:** Escalating Web Audio chime + full-screen prompt when the app is active or open in bedside mode, with 1-tap launch into TTS reading.
     3. **Native Phone Alarm / Calendar Sync (`.ics` + Deep Links):** Generates recurring native iOS/Android calendar & alarm alerts with deep links (`/read?resume=true`, `/bible?daily=true`) so the phone's OS-level alarm rings even in strict battery-saver states.

---

## 2. Core Architectural Principles

1. **Client-First & Copyright Safe:** User PDFs and extracted book text stay on the user's device in IndexedDB (`Dexie`). No user PDFs are uploaded to the server, and `.gitignore` strictly excludes local PDF folders so copyrighted books are never committed to Git or bundled into public Vercel deployments.
2. **Offline-First Source of Truth:** IndexedDB (`Dexie`) + Service Worker Cache Storage (`Serwist`) are the primary data stores. The app works 100% in Airplane Mode.
3. **Replaceable Engine Interfaces:** TTS (`TtsEngine`), Audio (`AudioEngine`), Alarms (`AlarmEngine`), PDF Extraction (`TextExtractor`), Search (`SearchIndex`), and Cloud Sync (`SyncClient`) sit behind strict TypeScript interfaces.
4. **Honest Mobile UX:** Clearly communicates iOS/Android platform behaviors (screen lock speech limits, Safari 7-day tab eviction vs. Home Screen persistence, background alarm permissions) and provides Wake Lock, instant position saving, 1-tap Resume, and 1-tap full JSON/ZIP backup.
5. **Accessible & Calm:** WCAG 2.2 AA compliance, 44×44 px minimum touch targets, keyboard shortcuts, `prefers-reduced-motion` support, logical CSS properties, and initial shell JS budget under ~200 KB gzipped.

---

## 3. High-Level System Diagram

```mermaid
flowchart TB
  subgraph Browser["Browser / Installed PWA (Client)"]
    UI["Next.js 16 App Router UI\n(Library, Reader, Bible, Concordance, Tracks, Generals, Notes, Meditate, Alarms, Settings)"]
    State["Zustand UI Stores\n(PlayerState, ReaderState, AlarmState, ThemeState)"]
    
    subgraph Engines["Core Engine Interfaces (src/engines)"]
      TTS["TtsEngine (WebSpeechEngine)\nChunking + Watchdog + WakeLock"]
      Audio["AudioEngine (Web Audio API)\nGainNodes + Procedural Ambient + Ducking"]
      Alarm["AlarmEngine\nPush Subscription + WebAudio Chime + .ics Generator"]
      Sync["SyncClient\nLast-Write-Wins + Tombstones"]
    end

    subgraph Workers["Web Workers (src/workers)"]
      PDFW["pdf-extract.worker.ts\n(pdfjs-dist + Citation Scanner)"]
      OCRW["ocr.worker.ts\n(tesseract.js fallback)"]
      SearchW["search.worker.ts\n(MiniSearch: Bible + Books + Notes)"]
    end

    subgraph Storage["Local Persistence"]
      DexieDB[("Dexie (IndexedDB)\nbooks, chapterText, scriptureCitations,\nnotes, highlights, progress, alarms,\ngrowthTracks, confessions, sessions")]
      SWCache[("Cache Storage (Serwist SW)\nApp Shell, Bible JSONs, Offline Audio\n(with HTTP Range support)")]
    end
  end

  subgraph Server["Vercel (Thin Backend)"]
    Static["Static Assets & Public-Domain Bible JSON\n(KJV, WEB, ASV, BSB, YLT)"]
    Blob["Vercel Blob\n(CC0 Meditation Audio Tracks)"]
    API["Next.js Route Handlers\n/api/auth/*, /api/sync/push, /api/sync/pull,\n/api/alarms/schedule, /api/account/*"]
    Neon[("Neon Postgres (Drizzle ORM)\nusers, sync_records, push_subscriptions")]
  end

  UI --> State
  UI --> Engines
  UI --> Workers
  Engines --> DexieDB
  Workers --> DexieDB
  SWCache <--> Static
  SWCache <--> Blob
  Sync <--> API
  Alarm <--> API
  API --> Neon
```

---

## 4. Folder Structure

```text
voip-data/
├── .cursor/
│   └── rules/
│       └── selah.mdc                  # Project conventions & guardrails
├── .github/
│   └── workflows/
│       └── ci.yml                     # Lint, typecheck, unit tests, build, Playwright
├── docs/
│   ├── ARCHITECTURE.md                # This system architecture specification
│   ├── DECISIONS.md                   # Architectural Decision Records (ADRs)
│   ├── LICENSES.md                    # Bible translation & CC0 audio license verification
│   ├── TTS-DEVICE-NOTES.md            # Real-device TTS testing log
│   └── AUDIO-DEVICE-NOTES.md          # Real-device Audio/iOS testing log
├── public/
│   ├── bible/
│   │   ├── index.json                 # Available translations & metadata
│   │   ├── kjv/                       # Per-book OSIS JSON files (GEN.json ... REV.json)
│   │   ├── web/
│   │   ├── asv/
│   │   ├── bsb/
│   │   └── ylt/
│   ├── audio/
│   │   ├── tracks.json                # CC0 soundscape metadata
│   │   └── CREDITS.md                 # Audio attributions
│   ├── icons/                         # 192, 512, maskable, apple-touch-icon
│   └── tesseract/                     # Self-hosted WASM & eng.traineddata for offline OCR
├── scripts/
│   ├── build-bible.ts                 # Converts open Bible datasets into public/bible/{trans}/{book}.json
│   └── scan-local-books.ts            # Optional local helper to inspect/normalize local PDF folders
├── src/
│   ├── app/
│   │   ├── manifest.ts                # Next.js PWA Web App Manifest
│   │   ├── sw.ts                      # Serwist Service Worker (Precache, Range requests, Push Alarms)
│   │   ├── layout.tsx                 # Root layout, theme provider, persistent audio/TTS mini-player, alarm listener
│   │   ├── page.tsx                   # Home dashboard (Verse of the Day, Continue Reading/Listening, Active Track, Next Alarm)
│   │   ├── (library)/
│   │   │   └── library/page.tsx       # Book Library, Folder/Batch PDF Import, Category filters, Storage badges
│   │   ├── (read)/
│   │   │   └── read/[bookId]/page.tsx # Reflowable Book Reader + TTS Bar + Inline Notes + Scripture Popovers
│   │   ├── (bible)/
│   │   │   └── bible/page.tsx         # Multi-Translation Bible Reader + Parallel View + Reverse Book Concordance Drawer
│   │   ├── (study)/
│   │   │   ├── ask/page.tsx           # "Ask the Library" & "Compare Teachers" Cross-Book Search/Synthesis
│   │   │   ├── tracks/page.tsx        # Guided Spiritual Growth Tracks & Daily Confession Deck
│   │   │   └── generals/page.tsx      # "God's Generals" & Revival History Interactive Explorer
│   │   ├── (notes)/
│   │   │   └── notes/page.tsx         # Markdown Notes & Highlights Manager + Tag/Verse Filter + Export/Import
│   │   ├── (meditate)/
│   │   │   └── meditate/page.tsx      # Meditation Timer, Procedural Ambient + CC0 Audio, Breathing Guide, Read-While-Meditating
│   │   ├── (alarms)/
│   │   │   └── alarms/page.tsx        # Phone Alarm & Reminder Scheduler (Bible & Audiobook schedules, Push, .ics export)
│   │   ├── (settings)/
│   │   │   ├── settings/page.tsx      # Typography, Theme, Voice Picker, Default Translation, Sync
│   │   │   ├── storage/page.tsx       # Quota usage, Persistent Storage status, 1-Tap Full Backup & Restore
│   │   │   └── legal/                 # Privacy, Terms, Credits & Licenses pages
│   │   ├── dev/
│   │   │   └── tts/page.tsx           # Phase 1 Real-Device TTS Soak Test & Diagnostics Page
│   │   ├── offline/page.tsx           # Offline Fallback Page
│   │   └── api/
│   │       ├── auth/[...nextauth]/    # Optional Auth.js route handler
│   │       ├── sync/push/route.ts     # Batch push dirty records
│   │       ├── sync/pull/route.ts     # Cursor-based pull of synced records
│   │       ├── alarms/subscribe/      # Web Push VAPID subscription endpoint
│   │       └── account/               # Export and Delete account endpoints
│   ├── db/
│   │   ├── schema.ts                  # Dexie (IndexedDB) versioned tables & TypeScript interfaces
│   │   ├── postgres.ts                # Drizzle ORM schema for Neon Postgres (Phase 6)
│   │   └── backup.ts                  # Full export/restore (JSON/ZIP) utility
│   ├── engines/
│   │   ├── tts/
│   │   │   ├── types.ts               # TtsEngine interface
│   │   │   ├── chunker.ts             # Pure Intl.Segmenter ~220-char sentence chunker
│   │   │   ├── web-speech-engine.ts   # Production WebSpeechEngine with watchdog & WakeLock
│   │   │   └── mock-tts-engine.ts     # Deterministic mock for unit & Playwright tests
│   │   ├── audio/
│   │   │   ├── types.ts               # AudioEngine interface
│   │   │   ├── web-audio-engine.ts    # Single AudioContext, GainNodes, crossfade, TTS ducking
│   │   │   └── procedural-ambient.ts  # Zero-byte Web Audio synth (pads, rain, wind, ocean, bells)
│   │   ├── alarms/
│   │   │   ├── types.ts               # AlarmEngine interface
│   │   │   ├── alarm-engine.ts        # In-app scheduler, Service Worker Notification trigger, WebPush client
│   │   │   └── ics-generator.ts       # Generates recurring .ics alarms with deep links for iOS/Android
│   │   └── sync/
│   │       └── sync-client.ts         # Offline-safe LWW sync engine
│   ├── modules/
│   │   ├── library/                   # PDF import pipeline, filename cleaner, cover generator, category mapper
│   │   ├── reader/                    # Reader view, typography controls, bookmark/highlight popovers
│   │   ├── bible/                     # Reference parser, parallel view, OSIS mapper, Verse of the Day
│   │   ├── concordance/               # Scripture citation detector & Bible-to-Book concordance linker
│   │   ├── study/                     # "Ask the Library" query engine, Compare Teachers, Growth Tracks, Generals data
│   │   ├── notes/                     # Markdown note editor, debounced autosave, cross-translation verse anchoring
│   │   ├── meditation/                # Timer state machine, breathing guide, session logger
│   │   └── alarms/                    # Alarm UI, permission onboarding, active alarm modal
│   ├── workers/
│   │   ├── pdf-extract.worker.ts      # pdfjs-dist extraction, de-hyphenation, header/footer stripping, chapter & verse detection
│   │   ├── ocr.worker.ts              # tesseract.js worker for scanned PDFs
│   │   └── search.worker.ts           # MiniSearch worker indexing Bible, Book paragraphs, and Notes
│   └── lib/
│       └── ...                        # Shared utilities, hooks (useTts, useAudio, useAlarms), UI primitives
└── tests/
    ├── unit/                          # Vitest unit tests (chunker, reference parser, PDF reconstructor, citation extractor)
    └── e2e/                           # Playwright tests (Chromium & WebKit with MockTtsEngine)
```

---

## 5. Refined Data Model (`src/db/schema.ts`)

Expanding Section 7 of the *Prompt Pack* to support all 5 study modules, multiple Bible translations, and the phone alarm system:

```typescript
export type ID = string; // UUID v4 generated on client

export type BookCategory =
  | 'holy-spirit'
  | 'faith'
  | 'bible-commentary'
  | 'healing'
  | 'gods-generals'
  | 'evangelism'
  | 'hearing-from-god'
  | 'addiction'
  | 'character-emotions'
  | 'discipleship'
  | 'other';

export interface Book {
  id: ID;
  title: string;
  author?: string;
  category: BookCategory;
  language: string;
  pageCount: number;
  chapterCount: number;
  ocr: boolean;
  hasOriginalPdf: boolean;
  contentHash: string; // SHA-256 of normalized text or PDF bytes to re-attach notes & concordance across devices
  storageBytes: number;
  createdAt: number;
  updatedAt: number;
}

export interface ChapterText {
  id: string; // `${bookId}:${index}`
  bookId: ID;
  index: number;
  title: string;
  paragraphs: string[];
}

/**
 * Reverse Scripture Concordance index entry:
 * Links an OSIS Bible verse (e.g., 'ROM.8.2' or 'HEB.11.1') to exact paragraphs in imported books.
 */
export interface ScriptureCitation {
  id: string; // `${osisId}:${bookId}:${chapterIndex}:${paragraphIndex}`
  osisId: string; // e.g., 'GAL.5.16'
  bookId: ID;
  bookTitle: string;
  author?: string;
  chapterIndex: number;
  paragraphIndex: number;
  snippet: string;
}

export interface ReadingProgress {
  key: string; // `book:${bookId}` or `bible:${translation}`
  kind: 'book' | 'bible';
  position: {
    bookOsis?: string; // For Bible (e.g., 'JHN')
    chapterIndex: number;
    paragraphIndex: number; // Or verseIndex for Bible
    chunkIndex: number;
  };
  updatedAt: number;
  deletedAt?: number;
  dirty: 0 | 1;
}

export type Anchor =
  | { type: 'bible'; start: string; end?: string } // OSIS IDs like 'JHN.3.16'
  | {
      type: 'book';
      bookId: ID;
      bookHash: string;
      chapterIndex: number;
      paragraphIndex: number;
      quote: string;
    };

export interface Note {
  id: ID;
  title?: string;
  body: string;
  anchors: Anchor[];
  tags: string[];
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
  dirty: 0 | 1;
}

export interface Highlight {
  id: ID;
  anchor: Anchor;
  color: 'gold' | 'green' | 'blue' | 'rose';
  updatedAt: number;
  deletedAt?: number;
  dirty: 0 | 1;
}

export interface MeditationSession {
  id: ID;
  startedAt: number;
  plannedSeconds: number;
  actualSeconds: number;
  soundscapeId: string;
  withReading: boolean;
  updatedAt: number;
  deletedAt?: number;
  dirty: 0 | 1;
}

/**
 * Phone Alarm & Reminder Schedule
 */
export interface ReadingAlarm {
  id: ID;
  label: string; // e.g., "Morning Bible & Confession", "Evening Book Listening"
  timeOfDay: string; // "06:30" (24h HH:mm)
  daysOfWeek: number[]; // [0,1,2,3,4,5,6] (Sun-Sat)
  enabled: boolean;
  actionType: 'read-bible' | 'listen-book' | 'growth-track' | 'meditate';
  targetRef?: string; // Optional bookId, trackId, or Bible reading plan ID
  soundId: 'gentle-bell' | 'singing-bowl' | 'morning-chime';
  updatedAt: number;
  deletedAt?: number;
  dirty: 0 | 1;
}

/**
 * Guided Spiritual Growth Track Progress
 */
export interface GrowthTrackProgress {
  trackId: string; // e.g., '30-days-faith', 'school-of-the-spirit', 'healing-school'
  currentDay: number;
  completedDays: number[];
  startedAt: number;
  updatedAt: number;
  dirty: 0 | 1;
}

export interface Settings {
  theme: 'light' | 'dark' | 'sepia' | 'system';
  fontScale: number;
  fontFamily: 'serif' | 'sans';
  lineHeight: number;
  voiceURI?: string;
  rate: number;
  pitch: number;
  defaultTranslation: 'KJV' | 'WEB' | 'ASV' | 'BSB' | 'YLT';
  parallelTranslation?: 'KJV' | 'WEB' | 'ASV' | 'BSB' | 'YLT';
  keepOriginalPdf: boolean;
  updatedAt: number;
}
```

---

## 6. Key Engine Specifications

### 6.1 `TtsEngine` & `WebSpeechEngine` (Module 1)
- **Asynchronous Voice Discovery:** Waits for `speechSynthesis.onvoiceschanged` with a 1,500 ms fallback timer for iOS/Safari. Ranks voices with `localService === true` first to prevent Chrome's ~15-second network voice cutoff.
- **Deterministic Sentence Chunking:** Uses `Intl.Segmenter(lang, { granularity: 'sentence' })` and merges/splits into chunks $\le 220$ characters at clause boundaries (never mid-word).
- **Single-Utterance Queue + Watchdog:** Calls `speechSynthesis.cancel()` before starting. Speaks one chunk at a time, advancing in `onend`. A watchdog timer fires if `onend` does not trigger within $(\text{estimatedDuration} \times 3 + 5)\text{s}$, automatically recovering from stalled utterances.
- **Screen Wake Lock & Visibility Recovery:** Acquires `navigator.wakeLock.request('screen')` during playback. On `visibilitychange -> hidden`, saves exact `{ bookId, chapterIndex, paragraphIndex, chunkIndex }` to Dexie and displays a 1-tap **Resume** banner on return.

### 6.2 PDF Import, Filename Normalization & Reverse Concordance (Module 2 + Ideas 1–5)
- **Single & Folder Batch Import:** Users can pick individual PDFs or select their entire local book folder (`webkitdirectory` / drag-and-drop folder) to import all 159 books across the 10 categories in one flow, 100% on-device.
- **Smart Metadata & Category Cleaner:** Automatically strips `(Naijasermons.com.ng)` watermarks, decodes `%20` URL encodings, extracts `Title` and `Author` from filenames/metadata, detects duplicate `contentHash` values, and maps folder names (`Books on FAITH`, `Books on the HOLY SPIRIT`, etc.) to `BookCategory`.
- **Paragraph & Chapter Reconstruction:** `pdfjs-dist` worker groups text items by Y-coordinate gaps and font sizes, joins end-of-line hyphens, strips repeating page headers/footers, and extracts chapters via PDF outline or heading heuristics.
- **Automatic Scripture Citation Scanner:** As each paragraph is extracted, a regex/OSIS parser detects Bible citations (e.g., `Galatians 5:16`, `Hebrews 11:1`, `1 John 5:4`) and writes `ScriptureCitation` records to Dexie—powering the **Reverse Scripture Concordance** inside the Bible reader and **Ask the Library**.

### 6.3 Multi-Translation Bible Engine (Module 3)
- Ships with `scripts/build-bible.ts` generating per-book JSON files (`public/bible/{translation}/{bookOsis}.json`) and `index.json`.
- Supported public-domain / open translations: **KJV**, **WEB**, **ASV**, **BSB**, and **YLT**.
- Supports single-column reading, **side-by-side Parallel Translation comparison**, verse highlights, cross-translation notes, and **Library Commentary badges** on verses cited by imported books.

### 6.4 Phone Alarm & Reminder Engine (`AlarmEngine`)
To ensure reliable reminders on both Android and iOS phones:
1. **In-App & Bedside Alarm Scheduler:** Runs an active check loop while the PWA is open; triggers a full-screen wake modal with a Web Audio synthesized bell/chime and a single tap to launch today's Bible chapter or resume audiobook TTS.
2. **Service Worker Notifications & Web Push:** Requests `Notification.requestPermission()` and registers a Web Push subscription (`PushManager`) so scheduled reminders arrive even when the browser tab is closed. Notification action buttons deep-link directly to `/bible?autoplay=true` or `/read/[lastBookId]?autoplay=true`.
3. **1-Tap Native Phone Alarm / Calendar Sync (`.ics`):** Generates a standard recurring `.ics` alarm file (`VALARM` with audio trigger + deep-link URL) that adds the reading/listening schedule directly to iOS Reminders/Calendar or Android Calendar/Clock so the phone's OS alarm rings reliably even under aggressive mobile battery optimization.

---

## 7. Phased Implementation Plan

Following the deliberate risk-first order in the *Prompt Pack*:

- **Phase 0: Scaffold & PWA Shell** — Next.js 16, Tailwind v4, TypeScript strict, Dexie schema, Serwist service worker, manifest, light/dark/sepia themes, responsive shell (mobile bottom bar + desktop side rail), storage page, CSP/security headers, CI workflow.
- **Phase 1: TTS Engine & Device Test Page (`/dev/tts`)** — `TtsEngine`, `WebSpeechEngine`, `MockTtsEngine`, `Intl.Segmenter` chunker + unit tests, Wake Lock, stall watchdog, `/dev/tts` 10-minute soak test page.
- **Phase 2: Multi-Translation Bible Module & Reverse Concordance UI** — `scripts/build-bible.ts` (KJV, WEB, ASV, BSB, YLT), OSIS navigation, parallel translation view, reference parser + unit tests, worker search, chapter TTS read-aloud, Verse of the Day, offline translation caching.
- **Phase 3: PDF Import (Single + 10-Folder Batch), Library, Reader & Study Modules** — `pdfjs-dist` worker, filename/watermark cleaner, deduplication, OCR worker fallback, reflowable reader, plus **Reverse Scripture Concordance indexing**, **Ask the Library / Compare Teachers**, **Guided Growth Tracks & Confession Deck**, and **God's Generals Explorer**.
- **Phase 4: Notes & Highlights** — Cross-translation OSIS Bible anchors and `contentHash` book anchors, Markdown editor with 500 ms autosave, tag/search filter, JSON/Markdown export & import.
- **Phase 5: Meditation, Audio Engine & Phone Alarm System** — `AudioEngine` (`AudioContext` + `GainNode` routing), procedural ambient soundscapes (pads, rain, wind, ocean, bells), "Read while meditating" with 25% audio ducking, HTTP Range caching, plus `AlarmEngine` (Push Notifications + Web Audio alarm chime + `.ics` phone alarm sync).
- **Phase 6: Optional Accounts & Cloud Sync** — Neon Postgres + Drizzle ORM + Auth.js, `/api/sync/push` and `/api/sync/pull` (syncing notes, highlights, progress, alarms, settings, and track progress; never uploading PDFs).
- **Phase 7: Hardening, Accessibility & Vercel Launch** — WCAG 2.2 AA audit, Lighthouse $\ge 90$ verification, Playwright E2E suite (Chromium & WebKit), full backup/restore verification, and Vercel production deployment.
