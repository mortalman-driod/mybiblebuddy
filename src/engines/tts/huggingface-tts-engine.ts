import type {
  TtsChunk,
  TtsEngine,
  TtsEngineCallbacks,
  TtsPlaybackState,
  TtsSpeakOptions,
  TtsVoiceInfo,
} from './types';
import {
  HUGGINGFACE_VOICE_PROFILES,
  getHuggingFaceVoiceByURI,
  isHuggingFaceVoice,
  getDefaultHuggingFaceVoice,
} from './huggingface-voices';

export class HuggingFaceTtsEngine implements TtsEngine {
  private chunks: TtsChunk[] = [];
  private currentIndex = 0;
  private state: TtsPlaybackState = 'idle';
  private rate = 0.95;
  private pitch = 1.0;
  private voiceURI = 'hf:kokoro:am_adam'; // Default: Brother Adam (Warm American Baritone)
  private voiceGender: 'male' | 'female' | 'system' = 'male';
  private callbacks: TtsEngineCallbacks = {};
  private currentAudio: HTMLAudioElement | null = null;
  private currentObjectUrl: string | null = null;
  private preloadedUrls = new Map<number, string>();
  private prefetching = new Set<number>();
  private playSessionId = 0;
  private sleepTimerTimeout: ReturnType<typeof setTimeout> | null = null;

  public async getVoices(): Promise<TtsVoiceInfo[]> {
    return HUGGINGFACE_VOICE_PROFILES.map((v, i) => ({
      voiceURI: v.voiceURI,
      name: `${v.avatarEmoji} ${v.name} · ${v.title}`,
      lang: v.lang,
      localService: false,
      default: i === 0,
      gender: v.gender,
    }));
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
    if (this.currentAudio) {
      this.currentAudio.playbackRate = this.rate;
    }
  }

  public setPitch(pitch: number): void {
    this.pitch = Math.max(0.5, Math.min(1.5, pitch));
  }

  public setVoice(voiceURI: string): void {
    if (isHuggingFaceVoice(voiceURI)) {
      this.voiceURI = voiceURI;
      const v = getHuggingFaceVoiceByURI(voiceURI);
      if (v) this.voiceGender = v.gender;
    }
  }

  public setVoiceGender(gender: 'male' | 'female' | 'system'): void {
    this.voiceGender = gender;
    const current = getHuggingFaceVoiceByURI(this.voiceURI);
    if (gender === 'male' && current?.gender !== 'male') {
      const defaultMale = getDefaultHuggingFaceVoice('male');
      this.voiceURI = defaultMale.voiceURI;
    } else if (gender === 'female' && current?.gender !== 'female') {
      const defaultFemale = getDefaultHuggingFaceVoice('female');
      this.voiceURI = defaultFemale.voiceURI;
    }
  }

  public async speak(chunks: TtsChunk[], options?: TtsSpeakOptions): Promise<void> {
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
    this.prefetchNextChunks(this.currentIndex, 3);
    await this.playChunkAt(this.currentIndex, sessionId);
  }

  public pause(): void {
    if (this.state === 'speaking') {
      if (this.currentAudio) {
        this.currentAudio.pause();
      }
      this.setState('paused');
    }
  }

  public resume(): void {
    if (this.state === 'paused') {
      if (this.currentAudio && this.currentAudio.paused) {
        void this.currentAudio.play().catch(() => {});
      } else if (!this.currentAudio && this.chunks.length > 0) {
        void this.playChunkAt(this.currentIndex, this.playSessionId);
      }
      this.setState('speaking');
    }
  }

  public cancel(): void {
    this.playSessionId++;
    if (this.sleepTimerTimeout) {
      clearTimeout(this.sleepTimerTimeout);
      this.sleepTimerTimeout = null;
    }
    this.cleanupCurrentAudio();
    this.clearPreloads();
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
          next === 'speaking' ? 'playing' : next === 'paused' ? 'paused' : 'none';
      }
    }
  }

  private cleanupCurrentAudio(): void {
    if (this.currentAudio) {
      this.currentAudio.onended = null;
      this.currentAudio.onerror = null;
      this.currentAudio.pause();
      this.currentAudio.removeAttribute('src');
      this.currentAudio = null;
    }
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = null;
    }
  }

  private clearPreloads(): void {
    for (const url of this.preloadedUrls.values()) {
      URL.revokeObjectURL(url);
    }
    this.preloadedUrls.clear();
    this.prefetching.clear();
  }

  private async fetchChunkAudioUrl(chunk: TtsChunk): Promise<string> {
    const rawVoice = this.voiceURI.replace('hf:kokoro:', '').replace('hf:', '').trim() || 'am_adam';

    const res = await fetch('/api/tts/huggingface', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: chunk.text,
        voiceId: rawVoice,
        speed: 1.0,
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Voice narrator error' }));
      throw new Error(err.details || err.error || `HTTP ${res.status}`);
    }

    const blob = await res.blob();
    return URL.createObjectURL(blob);
  }

  private prefetchNextChunks(fromIndex: number, count = 3): void {
    for (let i = fromIndex + 1; i <= fromIndex + count && i < this.chunks.length; i++) {
      if (this.preloadedUrls.has(i) || this.prefetching.has(i)) continue;

      this.prefetching.add(i);
      const targetChunk = this.chunks[i];
      void this.fetchChunkAudioUrl(targetChunk)
        .then((url) => {
          this.preloadedUrls.set(i, url);
        })
        .catch((err) => {
          console.warn(`Spoken verse prefetch note for chunk ${i}:`, err);
        })
        .finally(() => {
          this.prefetching.delete(i);
        });
    }
  }

  private async playChunkAt(index: number, sessionId: number): Promise<void> {
    if (sessionId !== this.playSessionId) return;

    if (index >= this.chunks.length) {
      this.cleanupCurrentAudio();
      this.clearPreloads();
      this.setState('idle');
      this.callbacks.onEnd?.();
      return;
    }

    this.currentIndex = index;
    const chunk = this.chunks[index];

    this.setState('speaking');
    this.callbacks.onChunkStart?.(index, chunk);

    try {
      let audioUrl = this.preloadedUrls.get(index);
      if (audioUrl) {
        this.preloadedUrls.delete(index);
      } else {
        audioUrl = await this.fetchChunkAudioUrl(chunk);
      }

      if (sessionId !== this.playSessionId) {
        URL.revokeObjectURL(audioUrl);
        return;
      }

      this.cleanupCurrentAudio();
      this.currentObjectUrl = audioUrl;

      const audio = new Audio(audioUrl);
      this.currentAudio = audio;
      audio.playbackRate = this.rate;

      // Start prefetching the subsequent chunks for zero gap between verses
      this.prefetchNextChunks(index, 3);

      audio.onended = () => {
        if (sessionId !== this.playSessionId) return;
        this.callbacks.onChunkEnd?.(index, chunk);
        this.playChunkAt(index + 1, sessionId);
      };

      audio.onerror = (e) => {
        if (sessionId !== this.playSessionId) return;
        console.warn('Audio element playback note, advancing:', e);
        this.callbacks.onChunkEnd?.(index, chunk);
        void this.playChunkAt(index + 1, sessionId);
      };

      await audio.play();
    } catch (err: unknown) {
      if (sessionId !== this.playSessionId) return;
      console.warn('playChunkAt audio error, advancing to next verse:', err);
      this.callbacks.onChunkEnd?.(index, chunk);
      if (index + 1 < this.chunks.length) {
        void this.playChunkAt(index + 1, sessionId);
      } else {
        this.cancel();
        this.callbacks.onEnd?.();
      }
    }
  }

  private setupMediaSession(metadata?: TtsSpeakOptions['metadata']): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;

    const currentVoice = getHuggingFaceVoiceByURI(this.voiceURI);
    const voiceLabel = currentVoice ? `${currentVoice.name} (${currentVoice.title})` : 'Spiritual Companion Voice';

    navigator.mediaSession.metadata = new MediaMetadata({
      title: metadata?.title || metadata?.chapterTitle || 'Holy Scripture',
      artist: metadata?.author || voiceLabel,
      album: metadata?.bookTitle || 'My Bible Buddy',
      artwork: [
        { src: '/icons/icon-192.svg', sizes: '192x192', type: 'image/svg+xml' },
        { src: '/icons/icon-512.svg', sizes: '512x512', type: 'image/svg+xml' },
      ],
    });

    navigator.mediaSession.setActionHandler('play', () => this.resume());
    navigator.mediaSession.setActionHandler('pause', () => this.pause());
    navigator.mediaSession.setActionHandler('nexttrack', () => this.nextChunk());
    navigator.mediaSession.setActionHandler('previoustrack', () => this.previousChunk());
  }
}
