import type {
  TtsChunk,
  TtsEngine,
  TtsEngineCallbacks,
  TtsPlaybackState,
  TtsSpeakOptions,
  TtsVoiceInfo,
} from './types';

export class MockTtsEngine implements TtsEngine {
  private chunks: TtsChunk[] = [];
  private currentIndex = 0;
  private state: TtsPlaybackState = 'idle';
  private subscribers = new Set<TtsEngineCallbacks>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private stepDelayMs: number;

  constructor(stepDelayMs = 40) {
    this.stepDelayMs = stepDelayMs;
  }

  public async getVoices(): Promise<TtsVoiceInfo[]> {
    return [
      {
        voiceURI: 'mock-en-local',
        name: 'Selah Sanctuary English (Local)',
        lang: 'en-US',
        localService: true,
        default: true,
      },
      {
        voiceURI: 'mock-en-uk-local',
        name: 'Selah British Serif (Local)',
        lang: 'en-GB',
        localService: true,
        default: false,
      },
    ];
  }

  public async speak(chunks: TtsChunk[], options?: TtsSpeakOptions): Promise<void> {
    this.clearTimer();
    this.chunks = chunks;
    this.currentIndex = options?.startIndex ?? 0;

    if (chunks.length === 0) {
      this.setState('idle');
      for (const s of this.subscribers) s.onEnd?.();
      return;
    }

    this.setState('speaking');
    this.advance();
  }

  private advance(): void {
    if (this.state !== 'speaking') return;
    if (this.currentIndex >= this.chunks.length) {
      this.setState('idle');
      for (const s of this.subscribers) s.onEnd?.();
      return;
    }

    const chunk = this.chunks[this.currentIndex];
    for (const s of this.subscribers) {
      s.onChunkStart?.(this.currentIndex, chunk);
    }

    this.timer = setTimeout(() => {
      if (this.state !== 'speaking') return;
      for (const s of this.subscribers) {
        s.onChunkEnd?.(this.currentIndex, chunk);
      }
      this.currentIndex++;
      this.advance();
    }, this.stepDelayMs);
  }

  public pause(): void {
    this.clearTimer();
    if (this.state === 'speaking') {
      this.setState('paused');
    }
  }

  public resume(): void {
    if (this.state === 'paused') {
      this.setState('speaking');
      this.advance();
    }
  }

  public cancel(): void {
    this.clearTimer();
    this.setState('idle');
  }

  public jumpToChunk(index: number): void {
    this.clearTimer();
    this.currentIndex = Math.max(0, Math.min(index, this.chunks.length - 1));
    if (this.state === 'speaking') {
      this.advance();
    }
  }

  public nextChunk(): void {
    if (this.currentIndex < this.chunks.length - 1) {
      this.jumpToChunk(this.currentIndex + 1);
    }
  }

  public previousChunk(): void {
    if (this.currentIndex > 0) {
      this.jumpToChunk(this.currentIndex - 1);
    }
  }

  public setRate(): void {}
  public setPitch(): void {}
  public setVoice(): void {}

  public setVoiceGender(_gender: 'male' | 'female' | 'system'): void {}

  public getState(): TtsPlaybackState {
    return this.state;
  }

  public getCurrentChunkIndex(): number {
    return this.currentIndex;
  }

  public subscribe(callbacks: TtsEngineCallbacks): () => void {
    this.subscribers.add(callbacks);
    return () => {
      this.subscribers.delete(callbacks);
    };
  }

  private setState(state: TtsPlaybackState): void {
    this.state = state;
    for (const s of this.subscribers) {
      s.onStateChange?.(state);
    }
  }

  private clearTimer(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
