export interface TtsVoiceInfo {
  voiceURI: string;
  name: string;
  lang: string;
  localService: boolean;
  default: boolean;
  gender?: 'male' | 'female' | 'system';
}

export interface TtsChunk {
  index: number;
  text: string;
  paragraphIndex: number;
  startCharOffset: number;
}

export interface TtsSpeakOptions {
  voiceURI?: string;
  voiceGender?: 'male' | 'female' | 'system';
  lang?: string;
  rate?: number; // 0.5 to 2.0
  pitch?: number; // 0.5 to 1.5
  startIndex?: number;
  sleepTimerMinutes?: number;
  metadata?: {
    title?: string;
    author?: string;
    bookTitle?: string;
    chapterTitle?: string;
  };
}

export type TtsPlaybackState = 'idle' | 'speaking' | 'paused';

export interface TtsEngineCallbacks {
  onChunkStart?: (index: number, chunk: TtsChunk) => void;
  onChunkEnd?: (index: number, chunk: TtsChunk) => void;
  onBoundary?: (chunkIndex: number, charIndex: number) => void;
  onStateChange?: (state: TtsPlaybackState) => void;
  onError?: (error: string) => void;
  onEnd?: () => void;
}

export interface TtsEngine {
  getVoices(): Promise<TtsVoiceInfo[]>;
  speak(chunks: TtsChunk[], options?: TtsSpeakOptions): Promise<void>;
  pause(): void;
  resume(): void;
  cancel(): void;
  jumpToChunk(index: number): void;
  nextChunk(): void;
  previousChunk(): void;
  setRate(rate: number): void;
  setPitch(pitch: number): void;
  setVoice(voiceURI: string): void;
  setVoiceGender(gender: 'male' | 'female' | 'system'): void;
  getState(): TtsPlaybackState;
  getCurrentChunkIndex(): number;
  subscribe(callbacks: TtsEngineCallbacks): () => void;
}
