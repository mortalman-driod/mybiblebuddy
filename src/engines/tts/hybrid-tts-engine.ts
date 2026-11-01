import type {
  TtsChunk,
  TtsEngine,
  TtsEngineCallbacks,
  TtsPlaybackState,
  TtsSpeakOptions,
  TtsVoiceInfo,
} from './types';
import { WebSpeechEngine, CURATED_VOICE_PROFILES } from './web-speech-engine';
import { HuggingFaceTtsEngine } from './huggingface-tts-engine';
import {
  HUGGINGFACE_VOICE_PROFILES,
  isHuggingFaceVoice,
  getHuggingFaceVoiceByURI,
} from './huggingface-voices';
import { VoxChronosTtsEngine } from './voxchronos-engine';
import {
  isVoxChronosVoice,
  parseVoxChronosURI,
} from './voxchronos-voices';

export class HybridTtsEngine implements TtsEngine {
  private voxChronos = new VoxChronosTtsEngine();
  private huggingFace = new HuggingFaceTtsEngine();
  private webSpeech = new WebSpeechEngine();
  private activeVoiceURI = 'voxchronos:marcus-male-baritone:lagos-nigerian'; // Default: Marcus (Nigerian Lagos)
  private activeGender: 'male' | 'female' | 'system' = 'male';
  private rate = 0.95;
  private pitch = 1.0;
  private subscribers = new Set<TtsEngineCallbacks>();

  constructor() {
    // Forward callbacks from all active engines to subscribers
    const forwarder: TtsEngineCallbacks = {
      onChunkStart: (idx, chunk) => {
        for (const s of this.subscribers) s.onChunkStart?.(idx, chunk);
      },
      onChunkEnd: (idx, chunk) => {
        for (const s of this.subscribers) s.onChunkEnd?.(idx, chunk);
      },
      onBoundary: (chunkIdx, charIdx) => {
        for (const s of this.subscribers) s.onBoundary?.(chunkIdx, charIdx);
      },
      onStateChange: (state) => {
        for (const s of this.subscribers) s.onStateChange?.(state);
      },
      onError: (err) => {
        for (const s of this.subscribers) s.onError?.(err);
      },
      onEnd: () => {
        for (const s of this.subscribers) s.onEnd?.();
      },
    };

    this.voxChronos.subscribe(forwarder);
    this.huggingFace.subscribe(forwarder);
    this.webSpeech.subscribe(forwarder);
  }

  public subscribe(callbacks: TtsEngineCallbacks): () => void {
    this.subscribers.add(callbacks);
    return () => {
      this.subscribers.delete(callbacks);
    };
  }

  public async getVoices(): Promise<TtsVoiceInfo[]> {
    const voices: TtsVoiceInfo[] = [];

    // 1. VoxChronos Studio Personas with Regional Accent Modulation
    const voxVoices = await this.voxChronos.getVoices();
    for (const v of voxVoices) {
      voices.push(v);
    }

    // 2. Keep 2 Trained Core Pastoral Profiles (100% Free & Mobile Safe)
    const TRAINED_VOICES = CURATED_VOICE_PROFILES.slice(0, 2);
    for (let i = 0; i < TRAINED_VOICES.length; i++) {
      const p = TRAINED_VOICES[i];
      voices.push({
        voiceURI: p.voiceURI,
        name: p.name,
        lang: p.lang,
        localService: true,
        default: false,
        gender: p.gender,
      });
    }

    // 3. Studio Companion Voices (Reverent Liturgical & Devotional Narration)
    for (const hf of HUGGINGFACE_VOICE_PROFILES) {
      voices.push({
        voiceURI: hf.voiceURI,
        name: `${hf.avatarEmoji} ${hf.name} · ${hf.title}`,
        lang: hf.lang,
        localService: false,
        default: false,
        gender: hf.gender,
      });
    }

    return voices;
  }

  private isVoxChronosActive(): boolean {
    return isVoxChronosVoice(this.activeVoiceURI);
  }

  private isHuggingFaceActive(): boolean {
    return isHuggingFaceVoice(this.activeVoiceURI);
  }

  private getActiveEngine(): TtsEngine {
    if (this.isVoxChronosActive()) {
      return this.voxChronos;
    }
    if (this.isHuggingFaceActive()) {
      return this.huggingFace;
    }
    return this.webSpeech;
  }

  public async speak(chunks: TtsChunk[], options?: TtsSpeakOptions): Promise<void> {
    const requestedVoice = options?.voiceURI || this.activeVoiceURI;
    if (requestedVoice) {
      this.setVoice(requestedVoice);
    }
    if (options?.voiceGender) {
      this.setVoiceGender(options.voiceGender);
    }

    // Stop all engines first
    this.voxChronos.cancel();
    this.huggingFace.cancel();
    this.webSpeech.cancel();

    const mergedOptions: TtsSpeakOptions = {
      ...options,
      voiceURI: this.activeVoiceURI,
      voiceGender: this.activeGender,
      rate: options?.rate ?? this.rate,
      pitch: options?.pitch ?? this.pitch,
    };

    if (this.isVoxChronosActive()) {
      try {
        await this.voxChronos.speak(chunks, mergedOptions);
      } catch (vcErr) {
        console.warn('VoxChronos TTS encountered an issue, falling back to Web Speech engine:', vcErr);
        await this.webSpeech.speak(chunks, {
          ...mergedOptions,
          voiceURI: 'preset:caleb-pastor',
        });
      }
    } else if (this.isHuggingFaceActive()) {
      try {
        await this.huggingFace.speak(chunks, mergedOptions);
      } catch (hfErr) {
        console.warn('Hugging Face TTS encountered an issue, falling back to Web Speech engine:', hfErr);
        await this.webSpeech.speak(chunks, {
          ...mergedOptions,
          voiceURI: 'preset:caleb-pastor',
        });
      }
    } else {
      await this.webSpeech.speak(chunks, mergedOptions);
    }
  }

  public pause(): void {
    this.getActiveEngine().pause();
  }

  public resume(): void {
    this.getActiveEngine().resume();
  }

  public cancel(): void {
    this.voxChronos.cancel();
    this.huggingFace.cancel();
    this.webSpeech.cancel();
  }

  public jumpToChunk(index: number): void {
    this.getActiveEngine().jumpToChunk(index);
  }

  public nextChunk(): void {
    this.getActiveEngine().nextChunk();
  }

  public previousChunk(): void {
    this.getActiveEngine().previousChunk();
  }

  public setRate(rate: number): void {
    this.rate = rate;
    this.voxChronos.setRate(rate);
    this.huggingFace.setRate(rate);
    this.webSpeech.setRate(rate);
  }

  public setPitch(pitch: number): void {
    this.pitch = pitch;
    this.voxChronos.setPitch(pitch);
    this.huggingFace.setPitch(pitch);
    this.webSpeech.setPitch(pitch);
  }

  public setVoice(voiceURI: string): void {
    this.activeVoiceURI = voiceURI;
    if (isVoxChronosVoice(voiceURI)) {
      const { persona } = parseVoxChronosURI(voiceURI);
      this.activeGender = persona.gender;
      this.voxChronos.setVoice(voiceURI);
    } else if (isHuggingFaceVoice(voiceURI)) {
      const hfProfile = getHuggingFaceVoiceByURI(voiceURI);
      if (hfProfile) {
        this.activeGender = hfProfile.gender;
        this.huggingFace.setVoice(voiceURI);
      }
    } else {
      const profile = CURATED_VOICE_PROFILES.find((p) => p.voiceURI === voiceURI);
      if (profile) {
        this.activeGender = profile.gender;
        this.webSpeech.setVoiceGender(profile.gender);
      }
      this.webSpeech.setVoice(voiceURI);
    }
  }

  public setVoiceGender(gender: 'male' | 'female' | 'system'): void {
    this.activeGender = gender;
    this.voxChronos.setVoiceGender(gender);
    this.huggingFace.setVoiceGender(gender);
    this.webSpeech.setVoiceGender(gender);
  }

  public getState(): TtsPlaybackState {
    return this.getActiveEngine().getState();
  }

  public getCurrentChunkIndex(): number {
    return this.getActiveEngine().getCurrentChunkIndex();
  }
}

let sharedHybridEngine: HybridTtsEngine | null = null;

export function getTtsEngine(): HybridTtsEngine {
  if (!sharedHybridEngine) {
    sharedHybridEngine = new HybridTtsEngine();
  }
  return sharedHybridEngine;
}
