# Selah — Architectural Decision Log (`docs/DECISIONS.md`)

All significant architectural and product decisions are recorded here.

---

## ADR-001: Client-First PDF Processing & On-Device Storage
- **Date:** 2026-10-12
- **Context:** The workspace contains 159 Christian PDF books (~255 MB) across 10 topical folders, and the app will be hosted publicly on Vercel. Uploading 255 MB of third-party PDFs to a public repository or serverless bundle creates copyright liability and exceeds Vercel function bundle limits.
- **Decision:** All PDF text extraction (`pdfjs-dist`), OCR (`tesseract.js`), Scripture citation indexing, and full-text search indexing (`MiniSearch`) run 100% client-side inside Web Workers and persist in IndexedDB (`Dexie`). We support both single-PDF import and **1-click Folder Batch Import** (`webkitdirectory` / drag-and-drop) so the user can import all 159 books from the 10 folders onto their device in one action, while `.gitignore` prevents local PDF folders from ever being committed to Git.
- **Consequences:** Zero server bandwidth/storage cost for books, strict copyright safety, full offline reading, and fast Vercel deployments.

---

## ADR-002: Web Speech API Resilience Strategy (`TtsEngine`)
- **Date:** 2026-10-12
- **Context:** Browser `window.speechSynthesis` exhibits well-documented quirks: asynchronous voice loading, ~15-second cutoff on Chrome network voices, broken native `pause()`/`resume()`, silent stalls, and mobile background suspension.
- **Decision:**
  1. Split text via `Intl.Segmenter` into sentence chunks $\le 220$ characters.
  2. Queue one chunk at a time (`speechSynthesis.cancel()` before speaking).
  3. Implement `pause()` as `cancel()` + saving the active chunk index, and `resume()` as re-speaking from that chunk.
  4. Run a watchdog timer $(\text{estimatedDuration} \times 3 + 5\text{s})$ to recover from silent stalls.
  5. Prefer `localService === true` voices and hold a Screen Wake Lock (`navigator.wakeLock`) while speaking.

---

## ADR-003: Multi-Translation Bible Architecture (Public-Domain + Personal Translation Packs)
- **Date:** 2026-10-12
- **Context:** The user requested 8 Bible translations: **KJV, WEB, ASV, BSB, YLT**, plus **NLT (New Living Translation), TPT (The Passion Translation), and MSG (The Message)**.
- **Decision:**
  1. Bundle public-domain / open-licensed translations (**KJV, WEB, ASV, BSB, YLT**) in `public/bible/{translation}/{bookOsis}.json`.
  2. Support **NLT, TPT, and MSG** as first-class translations in the UI, Translation Switcher, and Parallel View via **Personal Translation Packs** (loaded from gitignored local files or imported into IndexedDB `bibleTranslations` store on-device) so copyrighted modern translations work identically offline without being committed to a public Git repo.
  3. Anchor all notes, highlights, and Reverse Scripture Concordance links to standard OSIS IDs (`JHN.3.16`) so they appear across all 8 translations (`KJV`, `WEB`, `ASV`, `BSB`, `YLT`, `NLT`, `TPT`, `MSG`).

---

## ADR-004: Integrating All 5 Study Modules into the Client-First Architecture
- **Date:** 2026-10-12
- **Context:** The user requested all 5 proposed ideas alongside the *Selah Architecture Prompt Pack*:
  1. Offline-First E-Reader & Audiobook PWA
  2. "Ask the Library" Study Companion & "Compare Teachers" synthesis
  3. Reverse Scripture Concordance across all imported books
  4. Guided Spiritual Growth Tracks (mapped to the 10 folders) & Daily Confession Deck
  5. Revival History & "God's Generals" Interactive Explorer
- **Decision:** Integrate a **Scripture Citation & Confession Extractor** directly into the `pdf-extract.worker.ts` pipeline. As books are imported, every Bible citation is indexed into Dexie's `scriptureCitations` store by OSIS ID, and paragraphs are indexed in `search.worker.ts` with author/category metadata. This powers instant Reverse Concordance drawers inside the Bible reader, cross-author comparisons in "Ask the Library", and dynamic links from the God's Generals timeline and Growth Tracks into the user's imported books.

---

## ADR-005: Three-Layer Phone Alarm & Reminder System (`AlarmEngine`)
- **Date:** 2026-10-12
- **Context:** Mobile OS browsers (iOS Safari and Android Chrome) restrict background web pages from running arbitrary timers when the app is closed, so a naive `setTimeout` alarm will not ring when the phone is locked in a pocket.
- **Decision:** Implement a three-layer alarm architecture:
  1. **Web Push Notifications (Service Worker + VAPID):** Server/cron-triggered push notifications wake the phone lock screen at the user's scheduled alarm times with action buttons (*"Read Bible"*, *"Listen to Book"*, *"Snooze"*).
  2. **In-App / Bedside Wake-Lock Alarm:** When the app is open, `AlarmEngine` plays an escalating synthesized Web Audio chime (`AudioEngine`) and opens a 1-tap modal that starts TTS reading immediately.
  3. **Native OS Alarm / Calendar Sync (`.ics` Export):** 1-tap generation of recurring `.ics` `VALARM` schedules containing deep links (`/bible?daily=true`, `/read?resume=true`) so the phone's native iOS/Android alarm/calendar system provides a 100% OS-guaranteed ringtone with a direct link into Selah.

---

## ADR-006: Web Audio API Routing for iOS Volume & TTS Ducking
- **Date:** 2026-10-12
- **Context:** iOS Safari ignores `HTMLMediaElement.volume` (making volume sliders and background ducking fail on iPhones if implemented on `<audio>`).
- **Decision:** Route all audio sources (`createMediaElementSource` for long tracks, `AudioBufferSourceNode` for bells/loops, and oscillator/noise nodes for procedural ambient soundscapes) through Web Audio `GainNode` channels (`musicGain`, `ambientGain`, `bellGain` $\to$ `masterGain` $\to$ `AudioContext.destination`). During "Read while meditating", `musicGain` and `ambientGain` smoothly ramp down to `0.25` via `linearRampToValueAtTime` whenever `TtsEngine` is speaking.
