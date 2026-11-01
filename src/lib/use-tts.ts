'use client';

import { useEffect, useState, useCallback } from 'react';
import { create } from 'zustand';
import { getTtsEngine } from '@/engines/tts/hybrid-tts-engine';
import { chunkParagraphsForTts } from '@/engines/tts/chunker';
import type {
  TtsChunk,
  TtsPlaybackState,
  TtsVoiceInfo,
} from '@/engines/tts/types';
import { db } from '@/db/schema';
import { CURATED_VOICE_PROFILES } from '@/engines/tts/web-speech-engine';
import { normalizeDocumentText } from '@/engines/tts/voxchronos-normalizer';
import {
  isVoxChronosVoice,
  parseVoxChronosURI,
} from '@/engines/tts/voxchronos-voices';
import {
  isHuggingFaceVoice,
  getHuggingFaceVoiceByURI,
} from '@/engines/tts/huggingface-voices';

interface GlobalTtsStore {
  state: TtsPlaybackState;
  title: string;
  subtitle: string;
  sourceKind: 'book' | 'bible' | 'dev' | null;
  sourceId: string | null;
  chapterIndex: number;
  chunks: TtsChunk[];
  activeChunkIndex: number;
  activeParagraphIndex: number;
  rate: number;
  pitch: number;
  voiceURI: string;
  voiceGender: 'male' | 'female' | 'system';
  voices: TtsVoiceInfo[];
  lastError: string | null;
  setMetadata: (meta: {
    title: string;
    subtitle: string;
    sourceKind: 'book' | 'bible' | 'dev' | null;
    sourceId: string | null;
    chapterIndex: number;
    chunks: TtsChunk[];
  }) => void;
  setPlaybackState: (state: TtsPlaybackState) => void;
  setActivePosition: (chunkIndex: number, paragraphIndex: number) => void;
  setVoices: (voices: TtsVoiceInfo[]) => void;
  setRate: (rate: number) => void;
  setPitch: (pitch: number) => void;
  setVoiceURI: (voiceURI: string) => void;
  setVoiceGender: (gender: 'male' | 'female' | 'system') => void;
  setError: (err: string | null) => void;
}

export const useGlobalTtsStore = create<GlobalTtsStore>((set) => ({
  state: 'idle',
  title: '',
  subtitle: '',
  sourceKind: null,
  sourceId: null,
  chapterIndex: 0,
  chunks: [],
  activeChunkIndex: 0,
  activeParagraphIndex: 0,
  rate: 0.95,
  pitch: 1.0,
  voiceURI: 'voxchronos:marcus-male-baritone:lagos-nigerian',
  voiceGender: 'male',
  voices: [],
  lastError: null,
  setMetadata: (meta) => set((prev) => ({ ...prev, ...meta })),
  setPlaybackState: (state) => set({ state }),
  setActivePosition: (activeChunkIndex, activeParagraphIndex) =>
    set({ activeChunkIndex, activeParagraphIndex }),
  setVoices: (voices) => set({ voices }),
  setRate: (rate) => set({ rate }),
  setPitch: (pitch) => set({ pitch }),
  setVoiceURI: (voiceURI) => set({ voiceURI }),
  setVoiceGender: (voiceGender) => set({ voiceGender }),
  setError: (lastError) => set({ lastError }),
}));

let engineSubscribed = false;

export function useTts() {
  const store = useGlobalTtsStore();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const engine = getTtsEngine();
    void Promise.all([
      engine.getVoices(),
      db.settings.get('default').catch(() => undefined),
    ]).then(([list, savedSettings]) => {
      store.setVoices(list);
      let preferredVoice =
        savedSettings?.voiceURI || store.voiceURI || list[0]?.voiceURI || 'voxchronos:marcus-male-baritone:lagos-nigerian';
      // Automatically migrate exhausted/legacy Cartesia voices to VoxChronos Marcus
      if (preferredVoice.startsWith('cartesia:') || !preferredVoice) {
        preferredVoice = 'voxchronos:marcus-male-baritone:lagos-nigerian';
        void db.settings
          .update('default', {
            voiceURI: 'voxchronos:marcus-male-baritone:lagos-nigerian',
            updatedAt: Date.now(),
            dirty: 1,
          })
          .catch(() => undefined);
      }
      const savedGender =
        savedSettings?.voiceGender || store.voiceGender || 'male';
      const curated = CURATED_VOICE_PROFILES.find(
        (p) => p.voiceURI === preferredVoice
      );
      if (savedGender === 'male' && curated?.gender === 'female') {
        preferredVoice = 'voxchronos:marcus-male-baritone:lagos-nigerian';
      }
      const preferredGender = savedGender;
      store.setVoiceURI(preferredVoice);
      store.setVoiceGender(preferredGender);
      engine.setVoice(preferredVoice);
      engine.setVoiceGender(preferredGender);
      setReady(true);
    });

    if (!engineSubscribed) {
      engineSubscribed = true;
      engine.subscribe({
        onStateChange: (nextState) => {
          useGlobalTtsStore.getState().setPlaybackState(nextState);
        },
        onChunkStart: (idx, chunk) => {
          const st = useGlobalTtsStore.getState();
          st.setActivePosition(idx, chunk.paragraphIndex);
          // Persist reading position to IndexedDB
          if (st.sourceKind && st.sourceId && st.sourceKind !== 'dev') {
            const key = `${st.sourceKind}:${st.sourceId}`;
            void db.progress.put({
              key,
              kind: st.sourceKind,
              title: st.title,
              subtitle: st.subtitle,
              position: {
                chapterIndex: st.chapterIndex,
                paragraphIndex: chunk.paragraphIndex,
                chunkIndex: idx,
              },
              percentComplete:
                st.chunks.length > 0
                  ? Math.round(((idx + 1) / st.chunks.length) * 100)
                  : 0,
              updatedAt: Date.now(),
              dirty: 1,
            });
          }
        },
        onError: (err) => {
          useGlobalTtsStore.getState().setError(err);
        },
      });
    }
  }, []);

  const speakParagraphs = useCallback(
    async (params: {
      title: string;
      subtitle: string;
      sourceKind: 'book' | 'bible' | 'dev';
      sourceId: string;
      chapterIndex: number;
      paragraphs: string[];
      startParagraphIndex?: number;
      sleepTimerMinutes?: number;
    }) => {
      const engine = getTtsEngine();
      // Normalize document text for sacred spoken narration (expanding citations, removing raw brackets, fixing PDF hyphens)
      const cleanParagraphs = params.paragraphs.map((p) =>
        normalizeDocumentText(p, {
          repairPdfHyphens: true,
          stripVerseNumbers: true,
          expandBibleCitations: true,
          stripAcademicBrackets: true,
        })
      );
      const chunks = chunkParagraphsForTts(cleanParagraphs, 220, 'en');
      let startChunkIndex = 0;
      if (params.startParagraphIndex !== undefined && params.startParagraphIndex > 0) {
        const found = chunks.findIndex(
          (c) => c.paragraphIndex >= (params.startParagraphIndex ?? 0)
        );
        if (found >= 0) startChunkIndex = found;
      }

      store.setMetadata({
        title: params.title,
        subtitle: params.subtitle,
        sourceKind: params.sourceKind,
        sourceId: params.sourceId,
        chapterIndex: params.chapterIndex,
        chunks,
      });

      await engine.speak(chunks, {
        rate: store.rate,
        pitch: store.pitch,
        voiceURI: store.voiceURI || undefined,
        voiceGender: store.voiceGender,
        startIndex: startChunkIndex,
        sleepTimerMinutes: params.sleepTimerMinutes,
        metadata: {
          title: params.title,
          author: params.subtitle,
          chapterTitle: params.title,
        },
      });
    },
    [store]
  );

  const pause = useCallback(() => {
    getTtsEngine().pause();
  }, []);

  const resume = useCallback(() => {
    getTtsEngine().resume();
  }, []);

  const stop = useCallback(() => {
    getTtsEngine().cancel();
  }, []);

  const nextSentence = useCallback(() => {
    getTtsEngine().nextChunk();
  }, []);

  const previousSentence = useCallback(() => {
    getTtsEngine().previousChunk();
  }, []);

  const changeRate = useCallback(
    (rate: number) => {
      store.setRate(rate);
      getTtsEngine().setRate(rate);
    },
    [store]
  );

  const changePitch = useCallback(
    (pitch: number) => {
      store.setPitch(pitch);
      getTtsEngine().setPitch(pitch);
    },
    [store]
  );

  const changeVoice = useCallback(
    (voiceURI: string) => {
      store.setVoiceURI(voiceURI);
      let detectedGender: 'male' | 'female' | 'system' = store.voiceGender;

      if (isVoxChronosVoice(voiceURI)) {
        const { persona } = parseVoxChronosURI(voiceURI);
        detectedGender = persona.gender;
      } else if (isHuggingFaceVoice(voiceURI)) {
        const hf = getHuggingFaceVoiceByURI(voiceURI);
        if (hf) detectedGender = hf.gender;
      } else {
        const curated = CURATED_VOICE_PROFILES.find((p) => p.voiceURI === voiceURI);
        if (curated) detectedGender = curated.gender;
      }

      store.setVoiceGender(detectedGender);
      getTtsEngine().setVoiceGender(detectedGender);
      getTtsEngine().setVoice(voiceURI);

      void db.settings
        .update('default', {
          voiceURI,
          voiceGender: detectedGender,
          updatedAt: Date.now(),
          dirty: 1,
        })
        .catch(() => undefined);
    },
    [store]
  );

  const changeVoiceGender = useCallback(
    (gender: 'male' | 'female' | 'system') => {
      store.setVoiceGender(gender);
      getTtsEngine().setVoiceGender(gender);

      if (gender === 'male') {
        const currentVoice = store.voices.find((v) => v.voiceURI === store.voiceURI);
        const isAlreadyMale =
          currentVoice?.gender === 'male' ||
          (isVoxChronosVoice(store.voiceURI) &&
            parseVoxChronosURI(store.voiceURI).persona.gender === 'male') ||
          (isHuggingFaceVoice(store.voiceURI) &&
            getHuggingFaceVoiceByURI(store.voiceURI)?.gender === 'male') ||
          CURATED_VOICE_PROFILES.some(
            (p) => p.voiceURI === store.voiceURI && p.gender === 'male'
          );

        if (!isAlreadyMale) {
          const nextMaleVoice = 'voxchronos:marcus-male-baritone:lagos-nigerian';
          store.setVoiceURI(nextMaleVoice);
          getTtsEngine().setVoice(nextMaleVoice);
          void db.settings
            .update('default', {
              voiceURI: nextMaleVoice,
              voiceGender: gender,
              updatedAt: Date.now(),
              dirty: 1,
            })
            .catch(() => undefined);
          return;
        }
      } else if (gender === 'female') {
        const currentVoice = store.voices.find((v) => v.voiceURI === store.voiceURI);
        const isAlreadyFemale =
          currentVoice?.gender === 'female' ||
          (isVoxChronosVoice(store.voiceURI) &&
            parseVoxChronosURI(store.voiceURI).persona.gender === 'female') ||
          (isHuggingFaceVoice(store.voiceURI) &&
            getHuggingFaceVoiceByURI(store.voiceURI)?.gender === 'female') ||
          CURATED_VOICE_PROFILES.some(
            (p) => p.voiceURI === store.voiceURI && p.gender === 'female'
          );

        if (!isAlreadyFemale) {
          const nextFemaleVoice = 'voxchronos:elena-female-contralto:lagos-nigerian';
          store.setVoiceURI(nextFemaleVoice);
          getTtsEngine().setVoice(nextFemaleVoice);
          void db.settings
            .update('default', {
              voiceURI: nextFemaleVoice,
              voiceGender: gender,
              updatedAt: Date.now(),
              dirty: 1,
            })
            .catch(() => undefined);
          return;
        }
      }

      void db.settings
        .update('default', {
          voiceGender: gender,
          updatedAt: Date.now(),
          dirty: 1,
        })
        .catch(() => undefined);
    },
    [store]
  );

  const filteredVoices = store.voices.filter((v) => {
    if (store.voiceGender === 'male') {
      const prof = CURATED_VOICE_PROFILES.find((p) => p.voiceURI === v.voiceURI);
      if (prof) return prof.gender === 'male';
      if (v.gender) return v.gender === 'male' || v.gender === 'system';
      if (v.voiceURI === 'preset:system-default') return true;
      const lower = `${v.name} ${v.voiceURI}`.toLowerCase();
      return (
        !lower.includes('female') &&
        !lower.includes('sister') &&
        !lower.includes('hannah') &&
        !lower.includes('esther') &&
        !lower.includes('ngozi')
      );
    }
    if (store.voiceGender === 'female') {
      const prof = CURATED_VOICE_PROFILES.find((p) => p.voiceURI === v.voiceURI);
      if (prof) return prof.gender === 'female';
      if (v.gender) return v.gender === 'female' || v.gender === 'system';
      if (v.voiceURI === 'preset:system-default') return true;
      const lower = `${v.name} ${v.voiceURI}`.toLowerCase();
      return (
        !lower.includes('male') &&
        !lower.includes('pastor') &&
        !lower.includes('brother') &&
        !lower.includes('caleb') &&
        !lower.includes('christopher') &&
        !lower.includes('emmanuel')
      );
    }
    return true;
  });

  return {
    ready,
    state: store.state,
    title: store.title,
    subtitle: store.subtitle,
    sourceKind: store.sourceKind,
    sourceId: store.sourceId,
    chapterIndex: store.chapterIndex,
    chunks: store.chunks,
    activeChunkIndex: store.activeChunkIndex,
    activeParagraphIndex: store.activeParagraphIndex,
    rate: store.rate,
    pitch: store.pitch,
    voiceURI: store.voiceURI,
    voiceGender: store.voiceGender,
    voices: filteredVoices,
    allVoices: store.voices,
    lastError: store.lastError,
    speakParagraphs,
    pause,
    resume,
    stop,
    nextSentence,
    previousSentence,
    changeRate,
    changePitch,
    changeVoice,
    changeVoiceGender,
  };
}
