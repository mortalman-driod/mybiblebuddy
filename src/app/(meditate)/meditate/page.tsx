'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Headphones,
  Play,
  Pause,
  Square,
  Bell,
  Volume2,
  VolumeX,
  Music,
  Upload,
  SkipForward,
  SkipBack,
  Trash2,
  Repeat,
  Shuffle,
  Radio,
  Search,
  ArrowUp,
  ArrowDown,
  Youtube,
  ListMusic,
  Check,
  Loader2,
  Plus,
  BookOpen,
  MessageSquarePlus,
  Clock,
  Sparkles,
  X,
  Feather,
  Disc3,
  Moon,
  Sun,
  ShieldCheck,
  Heart,
} from 'lucide-react';
import {
  getAudioEngine,
  type BellPreset,
} from '@/engines/audio/web-audio-engine';
import { DAILY_VERSES } from '@/modules/bible/bible-data';
import {
  db,
  type MeditationSession,
  type MeditationTrack,
} from '@/db/schema';
import { useTts } from '@/lib/use-tts';
import { useMeditationPlayer } from '@/lib/use-meditation-player';
import { formatSecondsToDisplay, parseDurationText } from '@/lib/duration-parser';

const TIMER_PRESETS_MIN = [5, 10, 15, 20, 30, 45, 60];

const BELL_PRESETS: { id: BellPreset; name: string; description: string }[] = [
  { id: 'singing-bowl', name: 'Singing Bowl', description: 'Deep resonant tone' },
  { id: 'morning-chime', name: 'Morning Chime', description: 'Bright gentle chime' },
  { id: 'gentle-bell', name: 'Temple Bell', description: 'Pure sacred bell' },
  { id: 'harp-arpeggio', name: 'Harp Arpeggio', description: 'Acoustic ascending triad' },
];

interface YouTubeSearchResult {
  id: string;
  title: string;
  channel: string;
  duration: string;
  thumbnail: string;
}

interface SoakingStation {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  query: string;
  scriptureAnchor: string;
}

const CURATED_SOAKING_STATIONS: SoakingStation[] = [
  {
    id: 'soaking-piano',
    title: 'Peaceful Soaking Piano',
    subtitle: 'Spontaneous prayer melodies and stillness in His presence',
    tag: 'DappyTKeys & Prayer Piano',
    query: 'peaceful christian soaking piano worship instrumental',
    scriptureAnchor: 'Psalm 46:10 — Be still, and know that I am God.',
  },
  {
    id: 'holy-spirit',
    title: 'Holy Spirit Secret Place',
    subtitle: 'Intimate soaking, waiting on God, and quiet communion',
    tag: 'Spontaneous Worship',
    query: 'holy spirit presence spontaneous worship instrumental',
    scriptureAnchor: '2 Corinthians 13:14 — The communion of the Holy Ghost be with you all.',
  },
  {
    id: 'doxology-strings',
    title: 'Doxology, Cello & Sacred Strings',
    subtitle: 'Contemplative acoustic reverent hymns and sacred peace',
    tag: 'Acoustic & Cello',
    query: 'christian instrumental cello violin worship soaking',
    scriptureAnchor: 'Colossians 3:16 — Singing with grace in your hearts to the Lord.',
  },
  {
    id: 'scriptures-music',
    title: 'Scriptures of Peace & Healing',
    subtitle: 'God’s covenant promises with soft worship background',
    tag: 'Spoken Word & Soaking',
    query: 'scriptures peace healing with soaking worship music',
    scriptureAnchor: 'Jeremiah 33:6 — I will bring health and cure, and will reveal peace.',
  },
  {
    id: 'night-watch',
    title: 'Night Watch & Rest (Psalm 91)',
    subtitle: 'Overcoming anxious thoughts and resting in His shadow',
    tag: 'Restful Sleep',
    query: 'christian instrumental sleep worship prayer soaking',
    scriptureAnchor: 'Psalm 91:1 — He that dwelleth in the secret place shall abide in peace.',
  },
  {
    id: 'morning-praise',
    title: 'Morning Devotion & Acoustic Praise',
    subtitle: 'Fresh gratitude, thanksgiving, and faith to begin the day',
    tag: 'Morning Gratitude',
    query: 'morning christian acoustic worship instrumental peaceful',
    scriptureAnchor: 'Lamentations 3:23 — They are new every morning; great is Thy faithfulness.',
  },
];

const FALLBACK_THUMBNAIL =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" width="100%" height="100%"><rect width="480" height="360" fill="%23141210"/><circle cx="240" cy="180" r="44" fill="%23c5a059" fill-opacity="0.25"/><polygon points="230,162 258,180 230,198" fill="%23c5a059"/><text x="240" y="250" text-anchor="middle" fill="%23a19b8f" font-family="serif" font-size="14" font-weight="600">Sanctuary Worship &amp; Soaking</text></svg>';

export default function MeditatePage() {
  const tts = useTts();
  const [activeTab, setActiveTab] = useState<'streamer' | 'playlist' | 'timer'>('streamer');

  // Global Sanctuary Music Player
  const player = useMeditationPlayer();
  const playlist = player.playlist;
  const currentTrackIdx = player.currentTrackIdx;
  const isPlaying = player.isPlaying;
  const currentTime = player.currentTime;
  const duration = player.duration;
  const volume = player.volume;
  const repeatMode = player.repeatMode;
  const isShuffle = player.isShuffle;
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  // YouTube Worship Search State
  const [youtubeQuery, setYoutubeQuery] = useState('');
  const [isSearchingYoutube, setIsSearchingYoutube] = useState(false);
  const [youtubeResults, setYoutubeResults] = useState<YouTubeSearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [addedVideoIds, setAddedVideoIds] = useState<Record<string, boolean>>({});
  const [youtubeSuggestions, setYoutubeSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState<number>(-1);
  const [activeStationId, setActiveStationId] = useState<string | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  // Word Soak Timer State
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [bellChoice, setBellChoice] = useState<BellPreset>('singing-bowl');
  const [withReading, setWithReading] = useState(true);
  const [selectedPassageIdx, setSelectedPassageIdx] = useState(0);
  const [sessions, setSessions] = useState<MeditationSession[]>([]);
  const [showReflectionPrompt, setShowReflectionPrompt] = useState(false);
  const [reflectionText, setReflectionText] = useState('');

  // Close suggestions on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced auto-complete suggestions query
  useEffect(() => {
    const q = youtubeQuery.trim();
    if (!q || q.length < 2) {
      setYoutubeSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/youtube/suggestions?q=${encodeURIComponent(q)}`);
        if (!res.ok) return;
        const data = await res.json();
        const list: string[] = data.suggestions || [];
        setYoutubeSuggestions(list);
        if (list.length > 0) {
          setShowSuggestions(true);
        }
      } catch {
        // Soft fail
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [youtubeQuery]);

  // Initial load: fetch recent sessions from IndexedDB
  useEffect(() => {
    void db.meditationSessions
      .orderBy('startedAt')
      .reverse()
      .limit(5)
      .toArray()
      .then((savedSessions) => {
        setSessions(savedSessions);
      });
  }, []);

  // Timer Countdown
  useEffect(() => {
    if (!isTimerRunning) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          void handleFinishTimerSession(durationMinutes * 60);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isTimerRunning, durationMinutes]);

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    player.seek(parseFloat(e.target.value));
  };

  const togglePlayPause = () => {
    const track = playlist[currentTrackIdx];
    if (!track) return;
    if (track.sourceType === 'youtube' && !player.isPlaying) {
      player.setIsVideoVisible(true);
    }
    player.togglePlay();
  };

  const handleNextTrack = () => {
    player.nextTrack();
  };

  const handlePrevTrack = () => {
    player.prevTrack();
  };

  const handleMoveTrackUp = async (idx: number) => {
    if (idx <= 0) return;
    await player.reorderTrack(idx, idx - 1);
  };

  const handleMoveTrackDown = async (idx: number) => {
    if (idx >= playlist.length - 1) return;
    await player.reorderTrack(idx, idx + 1);
  };

  const handleDeleteTrack = async (trackId: string) => {
    await player.deleteTrack(trackId);
  };

  const handleClearPlaylist = async () => {
    if (confirm('Are you sure you want to clear your current worship playlist?')) {
      for (const track of playlist) {
        await player.deleteTrack(track.id);
      }
    }
  };

  // Upload local audio files
  const handleUploadMusicFiles = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadStatus(`Adding ${files.length} track(s) to your playlist...`);
    let addedCount = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        const buffer = await file.arrayBuffer();
        const cleanTitle = file.name.replace(/\.[^/.]+$/, '');
        await player.addTrack({
          title: cleanTitle,
          fileName: file.name,
          mimeType: file.type || 'audio/mpeg',
          sizeBytes: file.size,
          audioData: buffer,
          sourceType: 'local',
        });
        addedCount++;
      } catch {
        // Ignore single file error
      }
    }

    if (addedCount > 0) {
      setActiveTab('playlist');
      setUploadStatus(`Added ${addedCount} sacred track(s) to your playlist!`);
      setTimeout(() => setUploadStatus(null), 4000);
    }
    e.target.value = '';
  };

  // YouTube Search Execution
  const handleSearchYoutube = async (e?: React.FormEvent, customQuery?: string) => {
    if (e) e.preventDefault();
    const query = (customQuery !== undefined ? customQuery : youtubeQuery).trim();
    if (!query) return;

    setShowSuggestions(false);
    if (customQuery !== undefined) {
      setYoutubeQuery(customQuery);
    }
    setIsSearchingYoutube(true);
    setHasSearched(true);
    try {
      const res = await fetch(`/api/youtube/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      setYoutubeResults(data.results || []);
    } catch {
      setYoutubeResults([]);
    } finally {
      setIsSearchingYoutube(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions || youtubeSuggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSuggestionIdx((prev) =>
        prev < youtubeSuggestions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSuggestionIdx((prev) =>
        prev > 0 ? prev - 1 : youtubeSuggestions.length - 1
      );
    } else if (e.key === 'Enter') {
      if (activeSuggestionIdx >= 0 && activeSuggestionIdx < youtubeSuggestions.length) {
        e.preventDefault();
        const selected = youtubeSuggestions[activeSuggestionIdx];
        void handleSearchYoutube(undefined, selected);
      }
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  // Add YouTube video to playlist
  const handleAddYoutubeToPlaylist = async (video: YouTubeSearchResult, playImmediately = false) => {
    const existing = playlist.find((t) => t.youtubeId === video.id);
    if (existing) {
      const existingIdx = playlist.findIndex((t) => t.id === existing.id);
      if (playImmediately) {
        player.playTrack(existingIdx);
        if (player.isAutoplayRelated) {
          void player.fetchAndQueueRelatedTracks();
        }
      }
      return;
    }

    await player.addTrack({
      title: video.title,
      fileName: `${video.title}.yt`,
      mimeType: 'video/youtube',
      sizeBytes: 0,
      sourceType: 'youtube',
      youtubeId: video.id,
      channelTitle: video.channel,
      durationText: video.duration,
      thumbnailUrl: video.thumbnail || `/api/youtube/thumbnail?id=${video.id}`,
    });

    setAddedVideoIds((prev) => ({ ...prev, [video.id]: true }));

    if (playImmediately) {
      player.playTrack(player.playlist.length - 1);
      if (player.isAutoplayRelated) {
        void player.fetchAndQueueRelatedTracks();
      }
    }
  };

  // Trigger Curated Soaking Station
  const handlePlayStation = async (station: SoakingStation) => {
    setActiveStationId(station.id);
    setIsSearchingYoutube(true);
    setHasSearched(true);
    setYoutubeQuery(station.query);

    try {
      const res = await fetch(`/api/youtube/search?q=${encodeURIComponent(station.query)}`);
      const data = await res.json();
      const results: YouTubeSearchResult[] = data.results || [];
      setYoutubeResults(results);

      if (results.length > 0) {
        // Play the top result immediately
        await handleAddYoutubeToPlaylist(results[0], true);
      }
    } catch {
      // Soft fail
    } finally {
      setIsSearchingYoutube(false);
    }
  };

  // Timer session controls
  const handleStartTimerSession = () => {
    const audio = getAudioEngine();
    audio.setMasterVolume(volume);
    audio.playBell(bellChoice);

    if (playlist.length > 0) {
      player.play();
    }

    setSecondsLeft(durationMinutes * 60);
    setIsTimerRunning(true);
    setShowReflectionPrompt(false);

    if (withReading) {
      const passage = DAILY_VERSES[selectedPassageIdx % DAILY_VERSES.length];
      setTimeout(() => {
        void tts.speakParagraphs({
          title: `Quiet Time Reflection — ${passage.reference}`,
          subtitle: passage.theme,
          sourceKind: 'bible',
          sourceId: passage.osisId,
          chapterIndex: passage.chapter,
          paragraphs: [
            `${passage.reference}. ${passage.text.KJV}`,
            `Meditate on this truth: ${passage.text.WEB}`,
          ],
        });
      }, 1800);
    }
  };

  const handleFinishTimerSession = async (actualSec: number) => {
    setIsTimerRunning(false);
    const audio = getAudioEngine();
    audio.playBell(bellChoice);
    player.pause();
    tts.stop();

    const activeTrack = playlist[currentTrackIdx];
    const record: MeditationSession = {
      id: `med-${Date.now()}`,
      startedAt: Date.now() - actualSec * 1000,
      plannedSeconds: durationMinutes * 60,
      actualSeconds: actualSec,
      soundscapeId: activeTrack ? `Worship: ${activeTrack.title}` : 'Secret Place Word Soak',
      withReading,
      updatedAt: Date.now(),
      dirty: 1,
    };
    await db.meditationSessions.put(record);
    setSessions((prev) => [record, ...prev.slice(0, 4)]);
    setShowReflectionPrompt(true);
  };

  const handleSaveReflection = async () => {
    if (!reflectionText.trim()) return;
    const passage = DAILY_VERSES[selectedPassageIdx % DAILY_VERSES.length];
    await db.notes.put({
      id: `note-${Date.now()}`,
      title: `Secret Place Reflection — ${passage.reference}`,
      body: reflectionText.trim(),
      anchors: [{ type: 'bible', start: passage.osisId }],
      tags: ['prayer', 'secret-place', 'reflection'],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      dirty: 1,
    });
    setReflectionText('');
    setShowReflectionPrompt(false);
  };

  const currentTrack = playlist[currentTrackIdx];
  const parsedTrackDuration = parseDurationText(currentTrack?.durationText);
  const effectiveDuration =
    parsedTrackDuration > 60
      ? (duration > 60 ? duration : parsedTrackDuration)
      : (duration > 0 ? duration : parsedTrackDuration);
  const isLongWorshipTrack = effectiveDuration >= 3600;

  const formatSeconds = (sec: number, forceHours = isLongWorshipTrack) => {
    return formatSecondsToDisplay(sec, forceHours);
  };
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Editorial Header Banner */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-2.5 shadow-xs">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)]">
          <Headphones className="w-4 h-4" />
          <span>The Secret Place · Sacred Worship & Soaking Sanctuary</span>
        </div>
        <h1 className="font-serif font-bold text-2xl sm:text-3xl text-[var(--text-primary)] tracking-tight">
          Sanctuary Soaking & Sacred Worship
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed">
          Stream reverent Christian soaking worship, curate your personal prayer playlist, or enter quiet communion with God in stillness and prayer.
        </p>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-xs font-bold">
        <button
          onClick={() => setActiveTab('streamer')}
          className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all ${
            activeTab === 'streamer'
              ? 'btn-sanctuary text-white shadow-xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Radio className="w-4 h-4 text-[var(--accent-gold)]" />
          <span>Worship Streams & Stations</span>
        </button>

        <button
          onClick={() => setActiveTab('playlist')}
          className={`flex-1 min-w-[130px] py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all ${
            activeTab === 'playlist'
              ? 'btn-sanctuary text-white shadow-xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <ListMusic className="w-4 h-4 text-[var(--accent-primary)]" />
          <span>My Playlist ({playlist.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('timer')}
          className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all ${
            activeTab === 'timer'
              ? 'btn-sanctuary text-white shadow-xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Bell className="w-4 h-4 text-[var(--accent-gold)]" />
          <span>Secret Place Prayer Timer</span>
        </button>
      </div>

      {/* 1. WORSHIP STREAMS & STATIONS TAB */}
      {activeTab === 'streamer' && (
        <div className="space-y-6 animate-in fade-in">
          {/* Top Grid: Now Playing Hero + Quick Stations */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Now Playing Hero Player Card (Classical Acoustic Console) */}
            <div className="lg:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 flex flex-col justify-between space-y-6 shadow-xs">
              {/* Clean, Uncluttered Artwork Frame (No Play/Pause Button Overlaid) */}
              <div className="relative w-full aspect-square rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-linear-to-br from-[var(--bg-secondary)] to-[var(--bg-primary)] flex flex-col items-center justify-center shadow-inner group">
                {currentTrack?.sourceType === 'youtube' ? (
                  <div className="relative w-full h-full flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={
                        currentTrack.thumbnailUrl ||
                        `/api/youtube/thumbnail?id=${currentTrack.youtubeId}`
                      }
                      alt={currentTrack.title}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_THUMBNAIL;
                      }}
                      className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-black/30 pointer-events-none" />

                    {/* Reverent Status Ribbon (Quietly At Bottom of Artwork) */}
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 z-10 pointer-events-none">
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-black/85 backdrop-blur-md text-[10px] font-bold text-amber-300 border border-white/10 shadow-md">
                        {isPlaying ? (
                          <>
                            <div className="flex items-end gap-0.5 h-3">
                              <span className="w-0.5 bg-amber-400 rounded-xs anim-eq-bar-1" />
                              <span className="w-0.5 bg-amber-300 rounded-xs anim-eq-bar-2" />
                              <span className="w-0.5 bg-amber-400 rounded-xs anim-eq-bar-3" />
                            </div>
                            <span className="truncate">Soaking in His Presence</span>
                          </>
                        ) : (
                          <span>Secret Place · Stillness</span>
                        )}
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-black/85 text-white border border-white/10">
                        {currentTrack.durationText || (duration > 0 ? formatSeconds(duration) : 'Live')}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="text-center p-6 space-y-4">
                    <div
                      className={`w-28 h-28 rounded-full border-2 border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] mx-auto flex items-center justify-center shadow-md ${
                        isPlaying ? 'anim-vinyl-spin' : ''
                      }`}
                    >
                      <Disc3 className="w-14 h-14 text-[var(--accent-gold)]" />
                    </div>
                    <div>
                      <h3 className="font-serif font-bold text-base text-[var(--text-primary)] line-clamp-1">
                        {currentTrack?.title || 'Sanctuary Worship Ready'}
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        {currentTrack?.channelTitle || 'Select a soaking stream to begin'}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Title & Metadata */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-gold)]">
                    Now Playing
                  </span>
                  {currentTrack && (
                    <span className="text-[11px] font-mono text-[var(--text-muted)]">
                      Track {currentTrackIdx + 1} of {playlist.length}
                    </span>
                  )}
                </div>
                <h2 className="font-serif font-bold text-base sm:text-lg text-[var(--text-primary)] line-clamp-2">
                  {currentTrack ? currentTrack.title : 'No Worship Track Playing'}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {currentTrack?.channelTitle || 'Select from curated stations below or search sacred hymns'}
                </p>
              </div>

              {/* Universal Scrubber & Duration */}
              {currentTrack && (
                <div className="space-y-1.5">
                  <input
                    type="range"
                    min={0}
                    max={effectiveDuration > 0 ? effectiveDuration : 100}
                    value={effectiveDuration > 0 ? Math.min(currentTime, effectiveDuration) : 0}
                    onChange={handleSeek}
                    disabled={effectiveDuration <= 0}
                    className="w-full accent-[var(--accent-primary)] cursor-pointer disabled:opacity-40"
                  />
                  <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
                    <span>{formatSeconds(currentTime)}</span>
                    <span>
                      {effectiveDuration > 0
                        ? formatSeconds(effectiveDuration)
                        : (currentTrack.durationText || 'Live Soaking')}
                    </span>
                  </div>
                </div>
              )}

              {/* Physical Transport Console (Clean, Centered, Decoupled From Artwork) */}
              <div className="flex items-center justify-center gap-4 sm:gap-6 pt-1">
                <button
                  type="button"
                  onClick={() => player.setShuffle(!isShuffle)}
                  className={`p-2.5 rounded-xl border transition-all ${
                    isShuffle
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                  title={isShuffle ? 'Shuffle is ON' : 'Shuffle is OFF'}
                >
                  <Shuffle className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handlePrevTrack}
                  disabled={playlist.length === 0}
                  className="p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] transition-colors disabled:opacity-40 tactile-press"
                  title="Previous Track"
                >
                  <SkipBack className="w-5 h-5" />
                </button>

                {/* Central Primary Amber Transport Console Button */}
                <button
                  type="button"
                  onClick={togglePlayPause}
                  disabled={playlist.length === 0}
                  className="w-16 h-16 rounded-2xl btn-sanctuary-gold text-white flex items-center justify-center shadow-md disabled:opacity-40 active:scale-95 transition-all tactile-press"
                  title={isPlaying ? 'Pause Worship' : 'Play Worship'}
                >
                  {isPlaying ? (
                    <Pause className="w-7 h-7" />
                  ) : (
                    <Play className="w-7 h-7 ms-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleNextTrack}
                  disabled={playlist.length === 0}
                  className="p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] transition-colors disabled:opacity-40 tactile-press"
                  title="Next Track"
                >
                  <SkipForward className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    player.setRepeatMode(
                      repeatMode === 'all' ? 'one' : repeatMode === 'one' ? 'off' : 'all'
                    )
                  }
                  className={`p-2.5 rounded-xl border transition-all ${
                    repeatMode !== 'off'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                  title={`Repeat Mode: ${repeatMode}`}
                >
                  <Repeat className="w-4 h-4" />
                </button>
              </div>

              {/* Volume Slider & Sleep Timer */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)] text-xs font-bold text-[var(--text-muted)]">
                <div className="flex items-center gap-2.5 flex-1 min-w-0">
                  {volume === 0 ? (
                    <VolumeX className="w-4 h-4 text-rose-500 shrink-0" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                  )}
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={volume}
                    onChange={(e) => player.setVolume(parseFloat(e.target.value))}
                    className="w-full accent-[var(--accent-primary)] cursor-pointer"
                  />
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Clock className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                  <select
                    value={player.sleepTimerMinutes || ''}
                    onChange={(e) => {
                      const val = e.target.value ? Number(e.target.value) : null;
                      player.setSleepTimer(val);
                    }}
                    aria-label="Sleep timer duration"
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2 py-1 text-[11px] font-bold"
                  >
                    <option value="">Timer: Off</option>
                    <option value="15">Sleep: 15m</option>
                    <option value="30">Sleep: 30m</option>
                    <option value="45">Sleep: 45m</option>
                    <option value="60">Sleep: 60m</option>
                    <option value="90">Sleep: 90m</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Right: Curated Sacred Worship Stations */}
            <div className="lg:col-span-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 flex flex-col justify-between space-y-5 shadow-xs">
              <div className="border-b border-[var(--border-subtle)] pb-3">
                <h2 className="font-serif font-bold text-lg sm:text-xl text-[var(--text-primary)] flex items-center gap-2">
                  <Radio className="w-5 h-5 text-[var(--accent-gold)]" />
                  <span>Curated Sacred Soaking Stations</span>
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Pre-curated Christian worship streams designed for prayer, Scripture meditation, and stillness before God.
                </p>
              </div>

              {/* Station Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 flex-1">
                {CURATED_SOAKING_STATIONS.map((st) => {
                  const isActive = activeStationId === st.id;
                  return (
                    <div
                      key={st.id}
                      className={`p-4 rounded-xl border transition-all flex flex-col justify-between space-y-3 group ${
                        isActive
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent-primary)]/40 shadow-xs'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)]/60'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-gold)]">
                            {st.tag}
                          </span>
                          {isActive && isPlaying && (
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                          )}
                        </div>
                        <h3 className="font-serif font-bold text-sm text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                          {st.title}
                        </h3>
                        <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                          {st.subtitle}
                        </p>
                        <p className="text-[10px] text-[var(--text-muted)] italic pt-1">
                          {st.scriptureAnchor}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handlePlayStation(st)}
                        disabled={isSearchingYoutube && isActive}
                        className="w-full py-2 px-3 rounded-lg btn-sanctuary text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-transform active:scale-98"
                      >
                        {isSearchingYoutube && isActive ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Loading Stream...</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" />
                            <span>Listen to Station</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Bottom Quick Search Prompt */}
              <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  <span>Streams continuously in background across all pages</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('worship-search-input');
                    el?.focus();
                  }}
                  className="font-bold text-[var(--accent-primary)] hover:underline"
                >
                  Search Custom Worship ↓
                </button>
              </div>
            </div>
          </div>

          {/* YouTube Christian Worship & Music Search Bar */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-5 shadow-xs">
            <div className="border-b border-[var(--border-subtle)] pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-serif font-bold text-lg text-[var(--text-primary)] flex items-center gap-2">
                  <Youtube className="w-5 h-5 text-red-500" />
                  <span>Search Christian Worship & Soaking Music</span>
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Search any Christian artist, praise song, spontaneous worship, or soaking album to add to your queue.
                </p>
              </div>
            </div>

            {/* Search Input with Auto-complete */}
            <div ref={searchContainerRef} className="relative z-30">
              <form onSubmit={(e) => void handleSearchYoutube(e)} className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="worship-search-input"
                    type="text"
                    value={youtubeQuery}
                    onChange={(e) => {
                      setYoutubeQuery(e.target.value);
                      setActiveSuggestionIdx(-1);
                    }}
                    onFocus={() => {
                      if (youtubeSuggestions.length > 0) setShowSuggestions(true);
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder="Type song name, artist (e.g. DappyTKeys, Bethel, Hillsong Instrumental), or prayer topic..."
                    className="w-full pl-10 pr-10 py-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-sm font-medium focus:outline-none focus:border-[var(--accent-primary)] placeholder:text-[var(--text-muted)] shadow-xs"
                  />
                  {youtubeQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setYoutubeQuery('');
                        setYoutubeSuggestions([]);
                        setShowSuggestions(false);
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      title="Clear search"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={isSearchingYoutube || !youtubeQuery.trim()}
                  className="px-5 py-3 rounded-xl btn-sanctuary text-white font-bold text-xs flex items-center gap-2 shrink-0 disabled:opacity-50 shadow-xs"
                >
                  {isSearchingYoutube ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Searching...</span>
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4" />
                      <span>Search</span>
                    </>
                  )}
                </button>
              </form>

              {/* Auto-Complete Dropdown */}
              {showSuggestions && youtubeSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-lg overflow-hidden z-40 max-h-60 overflow-y-auto">
                  {youtubeSuggestions.map((item, idx) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => void handleSearchYoutube(undefined, item)}
                      className={`w-full px-4 py-2.5 text-start text-xs font-medium flex items-center gap-2 transition-colors ${
                        idx === activeSuggestionIdx
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-bold'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Search className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                      <span className="truncate">{item}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Search Results Display */}
            <div className="space-y-3 pt-2">
              {isSearchingYoutube ? (
                <div className="p-12 text-center text-[var(--text-muted)] space-y-3">
                  <Loader2 className="w-8 h-8 animate-spin mx-auto text-[var(--accent-primary)]" />
                  <p className="text-xs font-bold">Searching YouTube for sacred worship & soaking tracks...</p>
                </div>
              ) : hasSearched && youtubeResults.length === 0 ? (
                <div className="p-8 text-center rounded-2xl border border-dashed border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <p className="text-xs font-bold">No results found for your search query.</p>
                  <p className="text-[11px] mt-1">Try another worship keyword or click one of the curated stations above.</p>
                </div>
              ) : (
                youtubeResults.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {youtubeResults.map((video) => {
                      const isAdded = !!addedVideoIds[video.id];
                      return (
                        <div
                          key={video.id}
                          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] overflow-hidden flex flex-col justify-between hover:border-[var(--accent-primary)]/50 transition-all shadow-xs"
                        >
                          <div className="relative aspect-video w-full bg-black overflow-hidden group">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={
                                video.thumbnail ||
                                `/api/youtube/thumbnail?id=${video.id}`
                              }
                              alt={video.title}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = FALLBACK_THUMBNAIL;
                              }}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-black/80 text-white">
                              {video.duration}
                            </span>
                          </div>

                          <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                            <div className="space-y-1">
                              <h4 className="font-bold text-xs text-[var(--text-primary)] line-clamp-2 leading-relaxed">
                                {video.title}
                              </h4>
                              <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
                                <span>{video.channel}</span>
                              </p>
                            </div>

                            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border-subtle)]">
                              <button
                                type="button"
                                onClick={() => void handleAddYoutubeToPlaylist(video, true)}
                                className="py-2 px-3 rounded-xl btn-sanctuary text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs"
                              >
                                <Play className="w-3.5 h-3.5" />
                                <span>Play Now</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => void handleAddYoutubeToPlaylist(video, false)}
                                className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                                  isAdded
                                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                    : 'border-[var(--border-subtle)] bg-[var(--bg-primary)] hover:border-[var(--accent-primary)]'
                                }`}
                              >
                                {isAdded ? (
                                  <>
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Added</span>
                                  </>
                                ) : (
                                  <>
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Add Track</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. MY WORSHIP PLAYLIST & OFFLINE AUDIO TAB */}
      {activeTab === 'playlist' && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-6 shadow-xs animate-in fade-in">
          {/* Header & Upload Bar */}
          <div className="border-b border-[var(--border-subtle)] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-serif font-bold text-xl text-[var(--text-primary)] flex items-center gap-2">
                <ListMusic className="w-5 h-5 text-[var(--accent-primary)]" />
                <span>My Sanctuary Worship Playlist</span>
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Manage your personalized worship queue. Order tracks, listen offline, or upload your own sacred audio files.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {/* Local File Upload Button */}
              <label className="cursor-pointer px-4 py-2 rounded-xl btn-sanctuary-gold text-white font-bold text-xs flex items-center gap-2 shadow-xs transition-transform active:scale-95">
                <Upload className="w-4 h-4" />
                <span>Upload Audio</span>
                <input
                  type="file"
                  multiple
                  accept="audio/*"
                  onChange={(e) => void handleUploadMusicFiles(e)}
                  className="hidden"
                />
              </label>

              {playlist.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearPlaylist}
                  className="px-3.5 py-2 rounded-xl border border-rose-500/20 text-rose-500 font-bold text-xs hover:bg-rose-500/10 transition-colors"
                  title="Clear entire playlist"
                >
                  Clear All
                </button>
              )}
            </div>
          </div>

          {uploadStatus && (
            <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-2">
              <Check className="w-4 h-4" />
              <span>{uploadStatus}</span>
            </div>
          )}

          {/* Playlist Items */}
          <div className="space-y-2.5">
            {playlist.length === 0 ? (
              <div className="p-12 text-center rounded-2xl border border-dashed border-[var(--border-subtle)] text-[var(--text-muted)] space-y-3">
                <Music className="w-10 h-10 mx-auto text-[var(--accent-primary)] opacity-40" />
                <p className="text-sm font-bold text-[var(--text-primary)]">Your Sanctuary Playlist is Empty</p>
                <p className="text-xs max-w-md mx-auto">
                  Click on any curated station or search YouTube to add soaking worship to your personal queue, or upload your own audio files.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('streamer')}
                  className="px-4 py-2 rounded-xl btn-sanctuary text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>Browse Soaking Stations</span>
                </button>
              </div>
            ) : (
              playlist.map((track, idx) => {
                const isActive = idx === currentTrackIdx;
                return (
                  <div
                    key={track.id}
                    className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                      isActive
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent-primary)]/40 shadow-xs'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Track Number Badge */}
                      <span className="w-7 h-7 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-muted)] flex items-center justify-center text-xs font-mono font-bold shrink-0">
                        {idx + 1}
                      </span>

                      {/* Source Indicator & Title */}
                      <div className="min-w-0">
                        <p className="font-bold text-xs text-[var(--text-primary)] truncate">
                          {track.title}
                        </p>
                        <div className="flex items-center gap-2 text-[10px] text-[var(--text-muted)] mt-0.5">
                          {track.sourceType === 'youtube' ? (
                            <span className="text-red-500 font-semibold flex items-center gap-1">
                              <Youtube className="w-2.5 h-2.5" />
                              <span>{track.channelTitle || 'YouTube Worship'}</span>
                            </span>
                          ) : (
                            <span className="text-emerald-500 font-semibold flex items-center gap-1">
                              <Music className="w-2.5 h-2.5" />
                              <span>Local Audio File (100% Offline)</span>
                            </span>
                          )}
                          {track.durationText && <span>· {track.durationText}</span>}
                        </div>
                      </div>
                    </div>

                    {/* Order & Action Buttons */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => void handleMoveTrackUp(idx)}
                        className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30"
                        title="Move Up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        disabled={idx === playlist.length - 1}
                        onClick={() => void handleMoveTrackDown(idx)}
                        className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30"
                        title="Move Down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (isActive) {
                            togglePlayPause();
                          } else {
                            player.playTrack(idx);
                          }
                        }}
                        className={`p-1.5 rounded-lg border transition-all ${
                          isActive && isPlaying
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-primary)]'
                        }`}
                        title={isActive && isPlaying ? 'Pause' : 'Play Track'}
                      >
                        {isActive && isPlaying ? (
                          <Pause className="w-3.5 h-3.5" />
                        ) : (
                          <Play className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleDeleteTrack(track.id)}
                        className="p-1.5 rounded-lg border border-rose-500/20 text-rose-500/80 hover:bg-rose-500/10 hover:text-rose-600 transition-colors"
                        title="Remove from playlist"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* 3. SECRET PLACE PRAYER & WORD SOAK TIMER TAB */}
      {activeTab === 'timer' && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-6 shadow-xs animate-in fade-in max-w-2xl mx-auto">
          <div className="text-center space-y-1">
            <h2 className="font-serif font-bold text-xl sm:text-2xl text-[var(--text-primary)]">
              Secret Place Quiet Time & Word Soak
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Set apart sacred, uninterrupted time to wait on God, listen to the Holy Spirit, and meditate upon His Word.
            </p>
          </div>

          {/* Duration Presets */}
          <div className="space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] text-center block">
              Set Holy Time Duration
            </span>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {TIMER_PRESETS_MIN.map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => {
                    setDurationMinutes(min);
                    if (!isTimerRunning) setSecondsLeft(min * 60);
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    durationMinutes === min
                      ? 'btn-sanctuary text-white shadow-xs'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {min} Mins
                </button>
              ))}
            </div>
          </div>

          {/* Circular Countdown Display with Sacred Organic Breathing Halo */}
          <div className="relative flex items-center justify-center py-3">
            {isTimerRunning && (
              <div className="absolute w-56 h-56 sm:w-64 sm:h-64 rounded-full border border-[var(--accent-gold)]/30 bg-[var(--accent-gold)]/10 anim-sanctuary-breathe pointer-events-none" />
            )}
            <div className={`w-48 h-48 sm:w-56 sm:h-56 rounded-full border-4 border-[var(--accent-gold)]/40 bg-[var(--bg-secondary)] mx-auto flex flex-col items-center justify-center shadow-lg relative z-10 transition-transform ${isTimerRunning ? 'anim-sanctuary-breathe' : ''}`}>
              <span className="font-serif text-4xl sm:text-5xl font-bold tracking-tight text-[var(--text-primary)]">
                {mm}:{ss}
              </span>
              <span className="text-xs font-semibold text-[var(--accent-gold)] mt-1.5 flex items-center gap-1.5">
                {isTimerRunning ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 anim-sanctuary-breathe" />
                    <span>Resting in God’s Presence</span>
                  </>
                ) : (
                  <span>Ready to Begin</span>
                )}
              </span>
            </div>
          </div>

          {/* Sacred Bell Harmonics Picker */}
          <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] text-center block">
              Prayer Bell Harmonic
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {BELL_PRESETS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setBellChoice(b.id);
                    getAudioEngine().playBell(b.id);
                  }}
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    bellChoice === b.id
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] font-bold'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs'
                  }`}
                >
                  <p className="text-xs font-bold">{b.name}</p>
                  <p className="text-[9px] opacity-75">{b.description}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Scripture Anchor Toggle */}
          <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[var(--accent-gold)]" />
              <span>Begin session with spoken Scripture reading</span>
            </div>
            <input
              type="checkbox"
              checked={withReading}
              onChange={(e) => setWithReading(e.target.checked)}
              className="accent-[var(--accent-primary)] w-4 h-4 rounded cursor-pointer"
            />
          </div>

          {/* Start / Finish Controls */}
          <div className="flex items-center justify-center gap-3 pt-2">
            {!isTimerRunning ? (
              <button
                type="button"
                onClick={handleStartTimerSession}
                className="px-7 py-3 rounded-xl btn-sanctuary-gold text-white font-bold text-sm flex items-center gap-2 shadow-xs transition-transform active:scale-95"
              >
                <Play className="w-4 h-4" />
                <span>Begin Secret Place Session</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleFinishTimerSession(durationMinutes * 60 - secondsLeft)}
                className="px-7 py-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-500 font-bold text-sm flex items-center gap-2"
              >
                <Square className="w-4 h-4" />
                <span>Conclude Session</span>
              </button>
            )}
          </div>

          {/* Reflection Prompt after session */}
          {showReflectionPrompt && (
            <div className="p-5 rounded-2xl border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] space-y-3 animate-in fade-in">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--accent-primary)]">
                <MessageSquarePlus className="w-4 h-4" />
                <span>What is the Holy Spirit speaking to your heart right now?</span>
              </div>
              <textarea
                value={reflectionText}
                onChange={(e) => setReflectionText(e.target.value)}
                placeholder="Write down any impressions, peace, scriptures, or instructions received during this sacred soak..."
                rows={3}
                className="w-full p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-xs focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveReflection}
                className="px-4 py-2 rounded-xl btn-sanctuary-gold text-white text-xs font-bold shadow-xs"
              >
                Save to My Notes
              </button>
            </div>
          )}

          {/* Recent History */}
          {sessions.length > 0 && (
            <div className="space-y-2 pt-4 border-t border-[var(--border-subtle)]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Recent Secret Place Sessions
              </span>
              <div className="space-y-2">
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    className="p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-bold text-[var(--text-primary)]">
                        {s.soundscapeId || 'Quiet Time Soak'}
                      </p>
                      <p className="text-[10px] text-[var(--text-muted)]">
                        {new Date(s.startedAt).toLocaleDateString()} at{' '}
                        {new Date(s.startedAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-[var(--accent-primary)]">
                      {Math.round(s.actualSeconds / 60)} mins
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
