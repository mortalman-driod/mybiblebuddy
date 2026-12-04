import type {
  TtsChunk,
  TtsEngine,
  TtsEngineCallbacks,
  TtsPlaybackState,
  TtsSpeakOptions,
  TtsVoiceInfo,
} from './types';
import {
  VOXCHRONOS_PERSONAS,
  VOXCHRONOS_ACCENTS,
  isVoxChronosVoice,
  parseVoxChronosURI,
  buildVoxChronosURI,
} from './voxchronos-voices';
import {
  normalizeDocumentText,
  ensureValidWavBytes,
  createAudioBlob,
  speakWithNativeSpeechFallback,
} from './voxchronos-normalizer';

const LEGACY_IDB_NAMES = [
  'voxchronos_mobile_audio_v1',
  'voxchronos_mobile_audio_v2',
];
const IDB_NAME = 'voxchronos_mobile_audio_v3';
const IDB_STORE = 'audio_segments';
let legacyPurged = false;

function openAudioIdb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  // Automatically purge legacy v1/v2 databases that may have cached old humming formant audio
  if (!legacyPurged) {
    legacyPurged = true;
    for (const oldName of LEGACY_IDB_NAMES) {
      try {
        window.indexedDB.deleteDatabase(oldName);
      } catch {}
    }
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGetWavBytes(key: string): Promise<Uint8Array | null> {
  const db = await openAudioIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => {
        if (req.result instanceof Uint8Array) {
          resolve(req.result);
        } else if (req.result instanceof ArrayBuffer) {
          resolve(new Uint8Array(req.result));
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSetWavBytes(key: string, bytes: Uint8Array): Promise<void> {
  const db = await openAudioIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(bytes, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export class VoxChronosTtsEngine implements TtsEngine {
  private chunks: TtsChunk[] = [];
  private currentIndex = 0;
  private state: TtsPlaybackState = 'idle';
  private rate = 1.0;
  private pitch = 1.0;
  private voiceURI = 'voxchronos:marcus-male-baritone:lagos-nigerian';
  private voiceGender: 'male' | 'female' | 'system' = 'male';
  private callbacks: TtsEngineCallbacks = {};

  // Dual-Audio Deck A & Deck B for 0.0ms gapless mobile playback
  private deckA: HTMLAudioElement | null = null;
  private deckB: HTMLAudioElement | null = null;
  private activeDeck: 'A' | 'B' = 'A';

  private preloadedUrls = new Map<number, string>();
  private inFlightPrefetches = new Map<number, Promise<string>>();
  private playSessionId = 0;
  private sleepTimerTimeout: ReturnType<typeof setTimeout> | null = null;
  private wakeLock: any = null;

  private getDecks(): { active: HTMLAudioElement | null; standby: HTMLAudioElement | null } {
    if (typeof window === 'undefined') {
      return { active: null, standby: null };
    }
    if (!this.deckA) {
      this.deckA = new Audio();
      this.deckA.preload = 'auto';
    }
    if (!this.deckB) {
      this.deckB = new Audio();
      this.deckB.preload = 'auto';
    }
    return this.activeDeck === 'A'
      ? { active: this.deckA, standby: this.deckB }
      : { active: this.deckB, standby: this.deckA };
  }

  public async getVoices(): Promise<TtsVoiceInfo[]> {
    const list: TtsVoiceInfo[] = [];

    // Curate the most loved, sacred pairings of Personas and Accents
    for (const persona of VOXCHRONOS_PERSONAS) {
      for (const accent of VOXCHRONOS_ACCENTS) {
        const uri = buildVoxChronosURI(persona.id, accent.id);
        const isDefault =
          persona.id === 'marcus-male-baritone' &&
          accent.id === 'lagos-nigerian';

        list.push({
          voiceURI: uri,
          name: `${persona.avatarEmoji} ${persona.shortName} (${persona.registerLabel}) · ${accent.flagEmoji} ${accent.shortLabel}`,
          lang: accent.localeCode,
          localService: false,
          default: isDefault,
          gender: persona.gender,
        });
      }
    }

    return list;
  }

  public subscribe(callbacks: TtsEngineCallbacks): () => void {
    this.callbacks = { ...this.callbacks, ...callbacks };
    return () => {
      this.callbacks = {};
    };
  }

  public getState(): TtsPlaybackState {
    return this.state;
  }

  public getCurrentChunkIndex(): number {
    return this.currentIndex;
  }

  public setRate(rate: number): void {
    this.rate = Math.max(0.5, Math.min(2.0, rate));
    if (this.deckA) this.deckA.playbackRate = this.rate;
    if (this.deckB) this.deckB.playbackRate = this.rate;
    if (typeof window !== 'undefined') {
      const bridge = (window as unknown as {
        MyBibleBuddyNative?: { setPlaybackRate?: (r: number) => void };
      }).MyBibleBuddyNative;
      bridge?.setPlaybackRate?.(this.rate);
    }
  }

  public setPitch(pitch: number): void {
    this.pitch = Math.max(0.5, Math.min(1.5, pitch));
  }

  public setVoice(voiceURI: string): void {
    if (isVoxChronosVoice(voiceURI)) {
      this.voiceURI = voiceURI;
      const { persona } = parseVoxChronosURI(voiceURI);
      this.voiceGender = persona.gender;
    }
  }

  public setVoiceGender(gender: 'male' | 'female' | 'system'): void {
    this.voiceGender = gender;
    const { persona, accentId } = parseVoxChronosURI(this.voiceURI);
    if (gender === 'male' && persona.gender !== 'male') {
      this.voiceURI = buildVoxChronosURI('marcus-male-baritone', accentId);
    } else if (gender === 'female' && persona.gender !== 'female') {
      this.voiceURI = buildVoxChronosURI('elena-female-contralto', accentId);
    }
  }

  public async speak(
    chunks: TtsChunk[],
    options?: TtsSpeakOptions
  ): Promise<void> {
    this.cancel();

    if (!chunks || chunks.length === 0) {
      this.setState('idle');
      return;
    }

    this.chunks = chunks;
    this.currentIndex = options?.startIndex ?? 0;
    if (this.currentIndex >= chunks.length || this.currentIndex < 0) {
      this.currentIndex = 0;
    }

    if (options?.rate) this.setRate(options.rate);
    if (options?.pitch) this.setPitch(options.pitch);
    if (options?.voiceURI) this.setVoice(options.voiceURI);
    if (options?.voiceGender) this.setVoiceGender(options.voiceGender);

    if (options?.sleepTimerMinutes && options.sleepTimerMinutes > 0) {
      this.sleepTimerTimeout = setTimeout(() => {
        this.cancel();
      }, options.sleepTimerMinutes * 60 * 1000);
    }

    this.playSessionId++;
    const sessionId = this.playSessionId;

    this.setupMediaSession(options?.metadata);
    // Eagerly prefetch upcoming chunks immediately for 0ms gapless speech transitions
    this.prefetchLookahead(this.currentIndex);
    await this.playChunkAt(this.currentIndex, sessionId);
  }

  public pause(): void {
    if (this.state === 'speaking') {
      const { active } = this.getDecks();
      if (active) {
        active.pause();
      }
      this.releaseWakeLock();
      this.setState('paused');
    }
  }

  public resume(): void {
    if (this.state === 'paused') {
      const { active } = this.getDecks();
      if (active && active.src) {
        void active.play().catch(() => {});
      } else if (this.chunks.length > 0) {
        void this.playChunkAt(this.currentIndex, this.playSessionId);
      }
      void this.acquireWakeLock();
      this.setState('speaking');
    }
  }

  public cancel(): void {
    this.playSessionId++;
    if (this.sleepTimerTimeout) {
      clearTimeout(this.sleepTimerTimeout);
      this.sleepTimerTimeout = null;
    }
    this.cleanupDecks();
    this.clearPreloads();
    this.releaseWakeLock();
    this.setState('idle');
  }

  public jumpToChunk(index: number): void {
    if (index < 0 || index >= this.chunks.length) return;
    this.currentIndex = index;
    this.playSessionId++;
    void this.playChunkAt(index, this.playSessionId);
  }

  public nextChunk(): void {
    if (this.currentIndex + 1 < this.chunks.length) {
      this.jumpToChunk(this.currentIndex + 1);
    } else {
      this.cancel();
      this.callbacks.onEnd?.();
    }
  }

  public previousChunk(): void {
    if (this.currentIndex > 0) {
      this.jumpToChunk(this.currentIndex - 1);
    }
  }

  private setState(next: TtsPlaybackState): void {
    if (this.state !== next) {
      this.state = next;
      this.callbacks.onStateChange?.(next);
      if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
        navigator.mediaSession.playbackState =
          next === 'speaking'
            ? 'playing'
            : next === 'paused'
            ? 'paused'
            : 'none';
      }
    }
  }

  private cleanupDecks(): void {
    if (typeof window !== 'undefined') {
      const bridge = (window as unknown as {
        MyBibleBuddyNative?: { stopAudio?: () => void; stopTts?: () => void };
      }).MyBibleBuddyNative;
      bridge?.stopAudio?.();
      bridge?.stopTts?.();
    }
    if (this.deckA) {
      this.deckA.onended = null;
      this.deckA.onerror = null;
      this.deckA.pause();
      this.deckA.removeAttribute('src');
    }
    if (this.deckB) {
      this.deckB.onended = null;
      this.deckB.onerror = null;
      this.deckB.pause();
      this.deckB.removeAttribute('src');
    }
  }

  private clearPreloads(): void {
    for (const url of this.preloadedUrls.values()) {
      try {
        URL.revokeObjectURL(url);
      } catch {}
    }
    this.preloadedUrls.clear();
    this.inFlightPrefetches.clear();
  }

  private async acquireWakeLock(): Promise<void> {
    if (typeof navigator !== 'undefined' && 'wakeLock' in navigator && !this.wakeLock) {
      try {
        this.wakeLock = await (navigator as any).wakeLock.request('screen');
        this.wakeLock.addEventListener('release', () => {
          this.wakeLock = null;
        });
      } catch {}
    }
  }

  private releaseWakeLock(): void {
    if (this.wakeLock) {
      try {
        this.wakeLock.release();
      } catch {}
      this.wakeLock = null;
    }
  }

  private async fetchChunkAudioUrl(chunk: TtsChunk): Promise<string> {
    const { personaId, accentId } = parseVoxChronosURI(this.voiceURI);
    const textToSpeak = normalizeDocumentText(chunk.text);
    const idbKey = `${this.voiceURI}:${this.rate.toFixed(2)}:${textToSpeak}`;

    // 1. Check local client IndexedDB audio cache (v3) for 0ms repeat playback
    try {
      const cached = await idbGetWavBytes(idbKey);
      if (cached && cached.byteLength > 44) {
        const { blob } = createAudioBlob(cached);
        return URL.createObjectURL(blob);
      }
    } catch {
      // Ignore IDB read error and proceed to network fetch
    }

    // 2. Fetch server neural synthesis (Microsoft Edge Neural Voices)
    const res = await fetch('/api/tts/voxchronos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: textToSpeak,
        voiceId: personaId,
        accentId,
        tempoMultiplier: this.rate,
        emotionPreset: 'sacred_liturgical',
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      throw new Error(`VoxChronos API returned ${res.status}`);
    }

    const arrayBuffer = await res.arrayBuffer();
    const rawBytes = new Uint8Array(arrayBuffer);

    if (rawBytes.byteLength < 100) {
      throw new Error('Received empty audio payload from synthesis server');
    }

    // Create proper Audio Blob (MPEG for Edge MP3, WAV for PCM)
    const { blob } = createAudioBlob(rawBytes);

    // Persist verified audio stream to IndexedDB v3 asynchronously
    void idbSetWavBytes(idbKey, rawBytes);

    return URL.createObjectURL(blob);
  }

  private getAudioUrlForChunk(index: number): Promise<string> {
    if (this.preloadedUrls.has(index)) {
      return Promise.resolve(this.preloadedUrls.get(index)!);
    }
    if (this.inFlightPrefetches.has(index)) {
      return this.inFlightPrefetches.get(index)!;
    }
    if (index >= this.chunks.length || index < 0) {
      return Promise.reject(new Error('Index out of bounds'));
    }

    const promise = this.fetchChunkAudioUrl(this.chunks[index])
      .then((url) => {
        this.preloadedUrls.set(index, url);
        this.inFlightPrefetches.delete(index);
        return url;
      })
      .catch((err) => {
        this.inFlightPrefetches.delete(index);
        throw err;
      });

    this.inFlightPrefetches.set(index, promise);
    return promise;
  }

  private prefetchLookahead(currentIndex: number): void {
    // Eagerly prefetch next 3 upcoming verses/paragraphs in parallel for 0ms gapless transitions
    const targets = [currentIndex + 1, currentIndex + 2, currentIndex + 3];
    for (const target of targets) {
      if (target < this.chunks.length && !this.preloadedUrls.has(target) && !this.inFlightPrefetches.has(target)) {
        void this.getAudioUrlForChunk(target).catch(() => {});
      }
    }
  }

  private async playChunkAt(index: number, sessionId: number): Promise<void> {
    if (sessionId !== this.playSessionId) return;

    if (index >= this.chunks.length) {
      this.cancel();
      this.callbacks.onEnd?.();
      return;
    }

    const chunk = this.chunks[index];
    this.currentIndex = index;
    this.setState('speaking');
    void this.acquireWakeLock();
    this.callbacks.onChunkStart?.(index, chunk);

    // Trigger lookahead prefetching for upcoming chunks
    this.prefetchLookahead(index);

    let audioUrl: string;
    try {
      audioUrl = await this.getAudioUrlForChunk(index);
      if (sessionId !== this.playSessionId) {
        return;
      }
    } catch (err) {
      console.error('Failed to obtain audio for chunk', index, err);
      // Fallback immediately to native browser speech synthesis
      const { persona, accent } = parseVoxChronosURI(this.voiceURI);
      speakWithNativeSpeechFallback(chunk.text, persona, accent, this.rate, () => {
        if (index + 1 < this.chunks.length) {
          void this.playChunkAt(index + 1, sessionId);
        } else {
          this.cancel();
          this.callbacks.onEnd?.();
        }
      });
      return;
    }

    const { active, standby } = this.getDecks();
    if (!active) return;

    // Preload next chunk into the standby deck so it is 100% buffered and ready to play at 0.0ms
    if (index + 1 < this.chunks.length && standby) {
      this.getAudioUrlForChunk(index + 1)
        .then((nextUrl) => {
          if (sessionId === this.playSessionId && standby) {
            standby.src = nextUrl;
            standby.playbackRate = this.rate;
            if ('preservesPitch' in standby) {
              (standby as any).preservesPitch = true;
            }
            standby.load();
          }
        })
        .catch(() => {});
    }

    active.onended = null;
    active.onerror = null;

    if (active.src !== audioUrl) {
      active.src = audioUrl;
    }
    active.playbackRate = this.rate;
    if ('preservesPitch' in active) {
      (active as any).preservesPitch = true;
    }

    active.onended = () => {
      if (sessionId !== this.playSessionId) return;
      this.callbacks.onChunkEnd?.(index, chunk);
      // Ping-pong to standby deck for 0.0ms gapless transition
      this.activeDeck = this.activeDeck === 'A' ? 'B' : 'A';
      void this.playChunkAt(index + 1, sessionId);
    };

    active.onerror = (e) => {
      if (sessionId !== this.playSessionId) return;
      console.warn('Audio playback error on chunk', index, e);
      // Graceful fallback to native browser speech
      const { persona, accent } = parseVoxChronosURI(this.voiceURI);
      speakWithNativeSpeechFallback(chunk.text, persona, accent, this.rate, () => {
        this.callbacks.onChunkEnd?.(index, chunk);
        this.activeDeck = this.activeDeck === 'A' ? 'B' : 'A';
        void this.playChunkAt(index + 1, sessionId);
      });
    };

    try {
      await active.play();
    } catch (playErr) {
      if (sessionId !== this.playSessionId) return;
      console.warn('Playback play() call failed (user gesture required?):', playErr);
      const { persona, accent } = parseVoxChronosURI(this.voiceURI);
      speakWithNativeSpeechFallback(chunk.text, persona, accent, this.rate, () => {
        this.callbacks.onChunkEnd?.(index, chunk);
        this.activeDeck = this.activeDeck === 'A' ? 'B' : 'A';
        void this.playChunkAt(index + 1, sessionId);
      });
      this.setState('speaking');
    }
  }

  private setupMediaSession(metadata?: TtsSpeakOptions['metadata']): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return;
    }

    const { persona, accent } = parseVoxChronosURI(this.voiceURI);

    navigator.mediaSession.metadata = new MediaMetadata({
      title: metadata?.title || 'Holy Scripture Narration',
      artist: `${persona.shortName} (${accent.shortLabel}) · VoxChronos Studio`,
      album: metadata?.chapterTitle || metadata?.bookTitle || 'My Bible Buddy',
      artwork: [
        {
          src: '/icons/icon-192.svg',
          sizes: '192x192',
          type: 'image/svg+xml',
        },
        {
          src: '/icons/icon-512.svg',
          sizes: '512x512',
          type: 'image/svg+xml',
        },
      ],
    });

    navigator.mediaSession.setActionHandler('play', () => this.resume());
    navigator.mediaSession.setActionHandler('pause', () => this.pause());
    navigator.mediaSession.setActionHandler('nexttrack', () => this.nextChunk());
    navigator.mediaSession.setActionHandler('previoustrack', () =>
      this.previousChunk()
    );
    navigator.mediaSession.setActionHandler('stop', () => this.cancel());
  }
}
