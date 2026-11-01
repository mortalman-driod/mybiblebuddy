# My Bible Buddy (Selah PWA) — Your Daily Spiritual Walk, Multi-Bible, Devotionals & Neural Voice Reader

**My Bible Buddy** (built on the Selah architecture) is an installable, offline-first Progressive Web App (PWA) running on Vercel at [https://mybiblebuddy.vercel.app](https://mybiblebuddy.vercel.app). It provides:

1. **Complete 66-Book Authentic Holy Bible in 11 Translations (`/bible`)**
   - Ingested 100% authentic, word-for-word original text across all 66 books and 31,102 verses:
     - **`MSG`**: Eugene Peterson's complete *The Message*
     - **`AMP`**: Official *Amplified Bible* (2015) with bracketed amplifications `[...]`
     - **`TLB`**: Kenneth N. Taylor's 1971 *The Living Bible*
     - **`TPT`**: Brian Simmons' 2020 *The Passion Translation* (51 published books)
     - **`NLT`**: Official 2015 *New Living Translation*
     - **`KJV`, `BSB`, `WEB`, `ASV`, `YLT`** (Full public-domain & study standards)
     - **`VOICE`** & **`NIV`** YouVersion Platform deep-linking
   - Side-by-side parallel reader, verse-by-verse audio narration, cross-translation OSIS notes.

2. **Edge Neural Vocal Engine & Mobile Reader**
   - Natural, high-fidelity neural voices with Nigerian & African English accents (Marcus: `en-NG-AbeoNeural`, Elena: `en-NG-EzinneNeural`, etc.).
   - IndexedDB audio caching (`v3`) with zero-latency repeat playback and automatic fallback.

3. **365-Day Morning & Evening Devotionals (`/devotional`)**
   - Scripture meditation, inspirational burdens, daily confessions, and prayer focus.

4. **The Generals’ E-Reader & Christian Classics Library (`/library`, `/read/[bookId]`)**
   - 159 Christian classics across 10 ministry categories.
   - On-device PDF import with automatic chapter reconstruction.
   - **Side-by-Side Parallel View**, flexible reference jump (`John 3:16`, `Gal 5:16`, `Rom 8:2`, `Heb 11:1`), cross-translation OSIS highlights & notes, and an automatic **Reverse Library Concordance Drawer** showing every book paragraph that expounds on the active Bible chapter/verse.
3. **Ask the Library & Compare Teachers (`/ask`)**
   - Instant full-text search across your imported books with a **Compare Teachers** side-by-side synthesis view (e.g., Kenneth Copeland, Kenneth E. Hagin, John G. Lake, Andrew Wommack, Watchman Nee, Derek Prince, Joyce Meyer, T.L. Osborn).
4. **Guided Spiritual Growth Tracks & Daily Faith Confession Deck (`/tracks`)**
   - 7-Day structured discipleship tracks + playable Daily Faith Confession cards.
5. **God’s Generals & Revival History Interactive Explorer (`/generals`)**
   - Biographical profiles, revival lessons, and book links for Smith Wigglesworth, John G. Lake, Evan Roberts, Kathryn Kuhlman, T.L. Osborn, and Kenneth E. Hagin.
6. **Sanctuary Meditation & Web Audio Engine (`/meditate`)**
   - Zero-byte procedural Web Audio soundscapes (*Sanctuary Warm Pad, Gentle Rain, Galilee Ocean Waves, Horeb Mountain Wind, Still Waters*) routed through `GainNode`s with automatic **25% TTS audio ducking** during *Read While Meditating*.
7. **Phone Study Alarms (`/alarms`)**
   - Scheduled daily reminders to read the Bible and listen to your books using Web Audio chimes, Service Worker notifications, and **1-Tap Native Phone Alarm / Calendar Sync (`.ics`)** with deep links.

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Pre-index all 159 local PDFs into gitignored public/local-library/catalog.json
npm run library:preindex

# 3. Build static Bible index
npm run bible:build

# 4. Run unit tests (Vitest)
npm run test

# 5. Start development server
npm run dev
```

Open `http://localhost:3000` in your browser (or on your phone over local Wi-Fi).

---

## Deploying to Vercel

1. Push the repository to GitHub (`.gitignore` automatically excludes the 10 local PDF folders so your repo stays lightweight and copyright-safe).
2. Import the repository in **Vercel** — Next.js will build and deploy with strict CSP and Service Worker headers configured in [`next.config.ts`](file:///c:/Users/ezeki/Desktop/New%20folder%20(4)/voip-data/next.config.ts).
3. Open the deployed Vercel URL on your phone, tap **Install Selah App** (Android) or **Share → Add to Home Screen** (iPhone), and import your local books folder once on-device for permanent offline reading and listening.
