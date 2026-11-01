# Selah — Content, Bible Translation & Audio Licenses (`docs/LICENSES.md`)

> **Last Verified:** 2026-10-12

---

## 1. Bundled Public-Domain / Open Bible Translations

These translations are shipped in `public/bible/` and may be freely redistributed:

| Code | Translation Name | License / Status | Source | Date Verified |
| :--- | :--- | :--- | :--- | :--- |
| **KJV** | King James Version (1769 Oxford Standardized) | Public Domain (Worldwide; UK Crown Copyright applies only within the UK to print editions, digital public domain texts from scrollmapper/ebible) | Open Bible Databases / eBible.org | 2026-10-12 |
| **WEB** | World English Bible | Public Domain (Dedicated to the Public Domain by Michael Paul Johnson & contributors; trademark stipulation: unmodified text if called "World English Bible") | eBible.org / WorldEnglish.Bible | 2026-10-12 |
| **ASV** | American Standard Version (1901) | Public Domain | eBible.org / Scrollmapper | 2026-10-12 |
| **BSB** | Berean Standard Bible | Public Domain (CC0 / Public Domain dedication by Bible Hub / Berean.Bible as of 2023) | Berean.Bible | 2026-10-12 |
| **YLT** | Young's Literal Translation (1898) | Public Domain | eBible.org / Scrollmapper | 2026-10-12 |

---

## 2. Personal / User-Imported Bible Translation Packs (On-Device Only)

Selah supports loading **Personal Translation Packs** (stored locally in IndexedDB on the user's device or in gitignored local folders, never bundled into the public Git repository or redistributed by the server):

| Code | Translation Name | Copyright Holder | Distribution Policy in Selah |
| :--- | :--- | :--- | :--- |
| **NLT** | New Living Translation | Tyndale House Foundation | **Not bundled publicly.** Loaded by the user via local/personal translation pack (`IndexedDB` / gitignored local JSON) for personal offline study. |
| **TPT** | The Passion Translation | Passion & Fire Ministries / BroadStreet Publishing | **Not bundled publicly.** Loaded by the user via local/personal translation pack (`IndexedDB` / gitignored local JSON) for personal offline study. |
| **MSG** | The Message | Eugene H. Peterson / NavPress | **Not bundled publicly.** Loaded by the user via local/personal translation pack (`IndexedDB` / gitignored local JSON) for personal offline study. |

---

## 3. User-Imported & Local Pre-Indexed PDF Books

- **Policy:** All PDF books in the local workspace (`Books on ADDICTION`, `Books on BIBLE CHARACTERS and COMMENTARY`, `Books on CHARACTER, TEMPERAMENT and EMOTIONS`, `Books on DISCIPLESHIP`, `Books on EVANGELISM and SOUL WINNING`, `Books on FAITH`, `Books on GOD'S GENERALS`, `Books on HEALING`, `Books on HEARING FROM GOD AND GOD'S WILL`, `Books on the HOLY SPIRIT`) are **strictly excluded from Git via `.gitignore`**.
- **Client-First Processing:** Extracted book text, chapters, and Scripture concordance indexes reside in the user's local IndexedDB (`Dexie`) or gitignored local index files and are never transmitted to any external server.

---

## 4. Meditation Audio & Procedural Soundscapes

- **Procedural Web Audio Soundscapes:** Warm Sanctuary Pad, Gentle Rain, Soft Wind, Ocean Waves, Tibetan Singing Bowl, and Morning Chime are synthesized in real time using the browser's native Web Audio API (`OscillatorNode`, `BiquadFilterNode`, `GainNode`). **100% original code, zero copyright risk, 0 KB audio asset download.**
- **External CC0 Tracks:** Any optional `.mp3` / `.ogg` tracks added to `public/audio/` must be documented in `public/audio/CREDITS.md` with verified CC0 or project-owned licenses.
