# Selah — Real-Device Text-to-Speech (TTS) Notes (`docs/TTS-DEVICE-NOTES.md`)

## 1. Engine Implementation Summary (`src/engines/tts/web-speech-engine.ts`)
- **Chunking:** Uses `Intl.Segmenter` (`granularity: 'sentence'`) + clause/word fallback so no utterance exceeds `220` characters.
- **Voice Discovery:** Waits for `speechSynthesis.onvoiceschanged` with a `1,500 ms` fallback timer for iOS Safari, sorting `localService === true` voices first.
- **Pause/Resume:** Native `speechSynthesis.pause()` is avoided because it stalls on Chrome/Android. Instead, `pause()` calls `cancel()` while preserving `currentChunkIndex`, and `resume()` re-speaks the active chunk.
- **Stall Watchdog:** Automatically advances to the next chunk if `onend` fails to fire within `(estimatedSeconds * 3 + 5)s`.
- **Screen Lock & Background:** Requests `navigator.wakeLock.request('screen')` while speaking. On `visibilitychange -> hidden`, pauses cleanly and saves position to IndexedDB (`db.progress`).

## 2. Device Behavior Matrix
| Platform | Local Voices | Network Voices | Screen Lock Behavior |
| :--- | :--- | :--- | :--- |
| **Android Chrome (Installed PWA)** | Works offline without cutoff | May cut off if >220 chars (mitigated by chunker) | Wake Lock keeps screen awake while reading; locking screen pauses & saves exact sentence |
| **iOS Safari / Home Screen PWA** | Requires user tap on Play; `localService` Siri voices work offline | N/A | Wake Lock supported in iOS 16.4+; switching apps pauses & displays 1-tap Resume bar |
| **Windows / macOS Desktop** | Full support + Space/Arrow keyboard shortcuts | Natural voices supported via 220-char chunking | Continuous playback in background tabs |
