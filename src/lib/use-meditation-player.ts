'use client';

import { create } from 'zustand';
import { db, type MeditationTrack } from '@/db/schema';
import {
  getAudioEngine,
  type SoundscapeId,
} from '@/engines/audio/web-audio-engine';

export interface MeditationPlayerState {
  playlist: MeditationTrack[];
  currentTrackIdx: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  repeatMode: 'off' | 'all' | 'one';
  isShuffle: boolean;
  activeSoundscape: SoundscapeId | null;
  soundscapeVolume: number;
  isSoundscapePlaying: boolean;
  activeObjectUrl: string | null;
  isLoaded: boolean;
  seekRequested: number | null;
  isVideoVisible: boolean;
  isDismissed: boolean;
  isAutoplayRelated: boolean;

  // Actions
  loadSavedPlaylist: () => Promise<void>;
  playTrack: (idx: number) => void;
  togglePlay: () => void;
  play: () => void;
  pause: () => void;
  stop: () => void;
  nextTrack: () => Promise<void>;
  prevTrack: () => void;
  seek: (seconds: number) => void;
  clearSeekRequest: () => void;
  setVolume: (vol: number) => void;
  setRepeatMode: (mode: 'off' | 'all' | 'one') => void;
  setShuffle: (shuffle: boolean) => void;
  addTrack: (track: Omit<MeditationTrack, 'id' | 'createdAt'>) => Promise<MeditationTrack>;
  deleteTrack: (id: string) => Promise<void>;
  reorderTrack: (fromIdx: number, toIdx: number) => Promise<void>;
  setCurrentTime: (time: number) => void;
  setDuration: (dur: number) => void;
  setIsPlaying: (playing: boolean) => void;
  setActiveObjectUrl: (url: string | null) => void;
  startSoundscape: (id: SoundscapeId, vol?: number) => void;
  stopSoundscape: () => void;
  setSoundscapeVolume: (vol: number) => void;
  setIsVideoVisible: (visible: boolean) => void;
  toggleVideoVisible: () => void;
  setIsDismissed: (dismissed: boolean) => void;
  setIsAutoplayRelated: (autoplay: boolean) => void;
  toggleAutoplayRelated: () => void;
  fetchAndQueueRelatedTracks: () => Promise<boolean>;
  sleepTimerMinutes: number | null;
  sleepTimerExpiresAt: number | null;
  setSleepTimer: (minutes: number | null) => void;
  loadPresetTracks: () => Promise<void>;
}

export const DEFAULT_PRESET_TRACKS: Omit<MeditationTrack, 'createdAt'>[] = [
  {
    id: 'yt-zI8mwLq7c9k',
    title: 'Abide in His Presence: Soaking Piano Worship',
    channelTitle: 'DappyTKeys',
    youtubeId: 'zI8mwLq7c9k',
    thumbnailUrl: '/api/youtube/thumbnail?id=zI8mwLq7c9k',
    sourceType: 'youtube',
    durationText: '1:33:44',
    sortOrder: 0,
  },
  {
    id: 'yt-fOB73qRVGJs',
    title: 'Alone With God: Secret Place Prayer & Meditation',
    channelTitle: 'DappyTKeys',
    youtubeId: 'fOB73qRVGJs',
    thumbnailUrl: '/api/youtube/thumbnail?id=fOB73qRVGJs',
    sourceType: 'youtube',
    durationText: '3:04:06',
    sortOrder: 1,
  },
  {
    id: 'yt-PFLT7G_qZ_4',
    title: 'Piano Songs for Peace: Worship Instrumental',
    channelTitle: 'In His Presence - Piano',
    youtubeId: 'PFLT7G_qZ_4',
    thumbnailUrl: '/api/youtube/thumbnail?id=PFLT7G_qZ_4',
    sourceType: 'youtube',
    durationText: '2:01:21',
    sortOrder: 2,
  },
  {
    id: 'yt-R1001CJ37cs',
    title: 'Healing Scriptures & Promises with Soaking Music',
    channelTitle: 'SOAKSTREAM - Healing Scriptures',
    youtubeId: 'R1001CJ37cs',
    thumbnailUrl: '/api/youtube/thumbnail?id=R1001CJ37cs',
    sourceType: 'youtube',
    durationText: '11:59:54',
    sortOrder: 3,
  },
];

function extractWorshipGenreKeywords(title: string, channel?: string): string {
  const clean = title
    .replace(/\b(202\d|201\d)\b/gi, '')
    .replace(/\b\d+\s*(hours?|hrs?|mins?|minutes?)\b/gi, '')
    .replace(/[\[\]\(\)\-\|\:\.\,\_\/]/g, ' ')
    .replace(/\b(full album|official video|video|lyrics|hd|4k|nonstop|playlist|mp3|live)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  const words = clean.split(' ').filter((w) => w.length > 2).slice(0, 4).join(' ');
  const cleanChannel = (channel || '').replace(/[\[\]\(\)\-\|\:\.\,\_]/g, ' ').trim();
  return `${words} ${cleanChannel} christian worship soaking instrumental`.trim();
}

export const useMeditationPlayer = create<MeditationPlayerState>((set, get) => ({
  playlist: [],
  currentTrackIdx: 0,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: 0.8,
  repeatMode: 'all',
  isShuffle: false,
  activeSoundscape: null,
  soundscapeVolume: 0.4,
  isSoundscapePlaying: false,
  activeObjectUrl: null,
  isLoaded: false,
  seekRequested: null,
  isVideoVisible: false,
  isDismissed: false,
  isAutoplayRelated: true,
  sleepTimerMinutes: null,
  sleepTimerExpiresAt: null,

  setSleepTimer: (minutes: number | null) => {
    if (minutes === null || minutes <= 0) {
      set({ sleepTimerMinutes: null, sleepTimerExpiresAt: null });
    } else {
      set({
        sleepTimerMinutes: minutes,
        sleepTimerExpiresAt: Date.now() + minutes * 60 * 1000,
      });
    }
  },

  loadPresetTracks: async () => {
    const existing = get().playlist;
    const existingIds = new Set(existing.map((t) => t.id));
    const toAdd = DEFAULT_PRESET_TRACKS.filter((t) => !existingIds.has(t.id)).map((t, idx) => ({
      ...t,
      sortOrder: existing.length + idx,
      createdAt: Date.now() + idx,
    }));
    if (toAdd.length > 0) {
      await db.meditationTracks.bulkPut(toAdd);
      set((state) => ({ playlist: [...state.playlist, ...toAdd] }));
    }
  },

  loadSavedPlaylist: async () => {
    try {
      // Purge legacy synthetic wav presets from IndexedDB
      await db.meditationTracks
        .where('id')
        .startsWith('track-preset-')
        .delete();

      let savedTracks = await db.meditationTracks.toArray();
      if (savedTracks.length === 0) {
        const seeded: MeditationTrack[] = DEFAULT_PRESET_TRACKS.map((t, i) => ({
          ...t,
          createdAt: Date.now() + i,
        }));
        await db.meditationTracks.bulkPut(seeded);
        savedTracks = seeded;
      }
      const sorted = savedTracks.sort((a, b) => {
        const orderA = a.sortOrder !== undefined ? a.sortOrder : a.createdAt;
        const orderB = b.sortOrder !== undefined ? b.sortOrder : b.createdAt;
        return orderA - orderB;
      });
      set({ playlist: sorted, isLoaded: true });
    } catch (err) {
      console.error('Failed to load meditation tracks:', err);
      set({ isLoaded: true });
    }
  },

  fetchAndQueueRelatedTracks: async () => {
    const { playlist, currentTrackIdx } = get();
    const currentTrack = playlist[currentTrackIdx];
    if (!currentTrack || currentTrack.sourceType !== 'youtube') return false;

    try {
      const q = extractWorshipGenreKeywords(currentTrack.title, currentTrack.channelTitle);
      const res = await fetch(`/api/youtube/search?q=${encodeURIComponent(q)}`);
      if (!res.ok) return false;
      const data = await res.json();
      const results: { id: string; title: string; channel: string; duration: string; thumbnail: string }[] = data.results || [];
      if (results.length === 0) return false;

      const existingIds = new Set(playlist.map((t) => t.youtubeId).filter(Boolean));
      const candidates = results.filter((v) => !existingIds.has(v.id));
      if (candidates.length === 0) return false;

      const toAdd = candidates.slice(0, 4);
      const newTracks: MeditationTrack[] = [];
      const baseIdx = get().playlist.length;

      for (let i = 0; i < toAdd.length; i++) {
        const item = toAdd[i];
        const newTrack: MeditationTrack = {
          id: `track-auto-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          title: item.title,
          fileName: `${item.title}.yt`,
          mimeType: 'video/youtube',
          sizeBytes: 0,
          sourceType: 'youtube',
          youtubeId: item.id,
          channelTitle: item.channel,
          durationText: item.duration,
          thumbnailUrl: item.thumbnail || `/api/youtube/thumbnail?id=${item.id}`,
          createdAt: Date.now() + i,
          sortOrder: baseIdx + i,
        };
        await db.meditationTracks.put(newTrack);
        newTracks.push(newTrack);
      }

      set((state) => ({
        playlist: [...state.playlist, ...newTracks],
      }));
      return true;
    } catch (e) {
      console.error('Failed to fetch related tracks:', e);
      return false;
    }
  },

  playTrack: (idx: number) => {
    const { playlist, isAutoplayRelated } = get();
    if (idx < 0 || idx >= playlist.length) return;
    const isYt = playlist[idx]?.sourceType === 'youtube';
    set({
      currentTrackIdx: idx,
      isPlaying: true,
      currentTime: 0,
      isDismissed: false,
      isVideoVisible: isYt ? true : get().isVideoVisible,
    });

    // Proactively pre-fetch next related tracks if starting a YouTube song
    if (
      playlist[idx]?.sourceType === 'youtube' &&
      isAutoplayRelated &&
      idx >= playlist.length - 2
    ) {
      void get().fetchAndQueueRelatedTracks();
    }
  },

  togglePlay: () => {
    const { isPlaying, playlist, currentTrackIdx } = get();
    if (playlist.length === 0) return;
    const next = !isPlaying;
    const isYt = playlist[currentTrackIdx]?.sourceType === 'youtube';
    set({
      isPlaying: next,
      isDismissed: false,
      isVideoVisible: next && isYt ? true : get().isVideoVisible,
    });
  },

  play: () => {
    const { playlist, currentTrackIdx } = get();
    if (playlist.length === 0) return;
    const isYt = playlist[currentTrackIdx]?.sourceType === 'youtube';
    set({
      isPlaying: true,
      isDismissed: false,
      isVideoVisible: isYt ? true : get().isVideoVisible,
    });
  },

  pause: () => {
    set({ isPlaying: false });
  },

  stop: () => {
    set({ isPlaying: false, currentTime: 0, isDismissed: true, isVideoVisible: false });
  },

  nextTrack: async () => {
    const { playlist, isShuffle, currentTrackIdx, isAutoplayRelated } = get();
    if (playlist.length === 0) return;
    if (isShuffle) {
      const nextIdx = Math.floor(Math.random() * playlist.length);
      set({ currentTrackIdx: nextIdx, isPlaying: true, currentTime: 0, isDismissed: false });
      return;
    }

    const currentTrack = playlist[currentTrackIdx];
    const isAtEnd = currentTrackIdx >= playlist.length - 1;

    if (isAtEnd && currentTrack?.sourceType === 'youtube' && isAutoplayRelated) {
      const queued = await get().fetchAndQueueRelatedTracks();
      const updated = get().playlist;
      if (queued && updated.length > currentTrackIdx + 1) {
        set({ currentTrackIdx: currentTrackIdx + 1, isPlaying: true, currentTime: 0, isDismissed: false });
        return;
      }
    }

    const nextIdx = (currentTrackIdx + 1) % playlist.length;
    set({ currentTrackIdx: nextIdx, isPlaying: true, currentTime: 0, isDismissed: false });

    // Pre-fetch ahead if nearing end of YouTube queue
    const updated = get().playlist;
    if (
      updated[nextIdx]?.sourceType === 'youtube' &&
      nextIdx >= updated.length - 2 &&
      isAutoplayRelated
    ) {
      void get().fetchAndQueueRelatedTracks();
    }
  },

  prevTrack: () => {
    const { playlist, currentTime, currentTrackIdx } = get();
    if (playlist.length === 0) return;
    if (currentTime > 3) {
      set({ currentTime: 0, seekRequested: 0, isDismissed: false });
      return;
    }
    const prevIdx = (currentTrackIdx - 1 + playlist.length) % playlist.length;
    set({ currentTrackIdx: prevIdx, isPlaying: true, currentTime: 0, isDismissed: false });
  },

  seek: (seconds: number) => {
    set({ currentTime: seconds, seekRequested: seconds });
  },

  clearSeekRequest: () => {
    set({ seekRequested: null });
  },

  setVolume: (vol: number) => {
    set({ volume: Math.max(0, Math.min(1, vol)) });
  },

  setRepeatMode: (mode: 'off' | 'all' | 'one') => {
    set({ repeatMode: mode });
  },

  setShuffle: (shuffle: boolean) => {
    set({ isShuffle: shuffle });
  },

  addTrack: async (trackData) => {
    const newTrack: MeditationTrack = {
      ...trackData,
      id: `track-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
      sortOrder: get().playlist.length,
    };
    await db.meditationTracks.put(newTrack);
    set((state) => ({
      playlist: [...state.playlist, newTrack],
    }));
    return newTrack;
  },

  deleteTrack: async (id: string) => {
    await db.meditationTracks.delete(id);
    const { playlist, currentTrackIdx, activeObjectUrl } = get();
    const updated = playlist.filter((t) => t.id !== id);
    let nextIdx = currentTrackIdx;
    if (nextIdx >= updated.length) {
      nextIdx = Math.max(0, updated.length - 1);
    }
    if (activeObjectUrl) {
      URL.revokeObjectURL(activeObjectUrl);
    }
    set({
      playlist: updated,
      currentTrackIdx: nextIdx,
      isPlaying: updated.length > 0 ? get().isPlaying : false,
      activeObjectUrl: null,
    });
  },

  reorderTrack: async (fromIdx: number, toIdx: number) => {
    const { playlist } = get();
    if (fromIdx < 0 || fromIdx >= playlist.length || toIdx < 0 || toIdx >= playlist.length) {
      return;
    }
    const updated = [...playlist];
    const [moved] = updated.splice(fromIdx, 1);
    updated.splice(toIdx, 0, moved);

    // Update sortOrder on all tracks and persist in IndexedDB
    for (let i = 0; i < updated.length; i++) {
      updated[i].sortOrder = i;
      await db.meditationTracks.update(updated[i].id, { sortOrder: i });
    }

    set({ playlist: updated, currentTrackIdx: toIdx });
  },

  setCurrentTime: (time: number) => {
    set({ currentTime: time });
  },

  setDuration: (dur: number) => {
    set({ duration: dur });
  },

  setIsPlaying: (playing: boolean) => {
    set({ isPlaying: playing });
  },

  setActiveObjectUrl: (url: string | null) => {
    set({ activeObjectUrl: url });
  },

  startSoundscape: (id: SoundscapeId, vol = 0.4) => {
    getAudioEngine().setMasterVolume(vol);
    getAudioEngine().startSoundscape(id);
    set({
      activeSoundscape: id,
      soundscapeVolume: vol,
      isSoundscapePlaying: true,
    });
  },

  stopSoundscape: () => {
    getAudioEngine().stopSoundscape(0.3);
    set({
      activeSoundscape: null,
      isSoundscapePlaying: false,
    });
  },

  setSoundscapeVolume: (vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    getAudioEngine().setMasterVolume(clamped);
    set({ soundscapeVolume: clamped });
  },

  setIsVideoVisible: (visible: boolean) => {
    set({ isVideoVisible: visible });
  },

  toggleVideoVisible: () => {
    set((state) => ({ isVideoVisible: !state.isVideoVisible }));
  },

  setIsDismissed: (dismissed: boolean) => {
    set({ isDismissed: dismissed });
  },

  setIsAutoplayRelated: (autoplay: boolean) => {
    set({ isAutoplayRelated: autoplay });
  },

  toggleAutoplayRelated: () => {
    set((state) => ({ isAutoplayRelated: !state.isAutoplayRelated }));
  },
}));
