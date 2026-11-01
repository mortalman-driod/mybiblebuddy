# Selah — Web Audio, Ducking & Phone Alarm Notes (`docs/AUDIO-DEVICE-NOTES.md`)

## 1. Web Audio Routing (`src/engines/audio/web-audio-engine.ts`)
- **iOS Volume Control Fix:** iOS Safari ignores `HTMLMediaElement.volume`. All audio sources in Selah are routed through Web Audio `GainNode` channels (`ambientGain`, `bellGain` $\to$ `masterGain` $\to$ `AudioContext.destination`), making the volume slider and automatic TTS ducking work reliably on iPhones, iPads, and Android phones.
- **TTS Ducking ("Read While Meditating"):** When `TtsEngine` transitions to `'speaking'`, `ambientGain.gain` smoothly ramps down to `0.25` (25%) over `600 ms` via `linearRampToValueAtTime`, and restores to `1.0` when speech pauses or ends.
- **Offline Audio Range Requests:** `public/sw.js` implements HTTP `206 Partial Content` (`Range: bytes=...`) responses from Cache Storage so iOS Safari can seek and loop cached audio offline.

## 2. Three-Layer Phone Alarm System (`src/engines/alarms/`)
1. **In-App / Bedside Chime:** Synthesized harmonic bells (`morning-chime`, `singing-bowl`, `gentle-bell`, `harp-arpeggio`) + full-screen wake modal when the app is open.
2. **Service Worker Notifications:** Triggers system notifications with deep links when permission is granted.
3. **Native Phone Alarm / Calendar Sync (`.ics`):** Generates RFC 5545 `VALARM` schedules with deep links (`/bible?autoplay=true`, `/library?resume=true`) so iOS and Android native alarms ring even when the browser is closed.
