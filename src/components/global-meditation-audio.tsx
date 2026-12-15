'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  X,
  Disc3,
  Tv,
  ChevronDown,
  Music,
  Timer,
  Moon,
} from 'lucide-react';
import { useMeditationPlayer } from '@/lib/use-meditation-player';
import { useTts } from '@/lib/use-tts';
import { formatSecondsToDisplay, parseDurationText } from '@/lib/duration-parser';

export function GlobalMeditationAudio() {
  const pathname = usePathname();
  const tts = useTts();
  const player = useMeditationPlayer();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ytIframeRef = useRef<HTMLIFrameElement | null>(null);
  const [activeYtId, setActiveYtId] = useState<string | null>(null);
  const [showSleepMenu, setShowSleepMenu] = useState(false);
  const [sleepRemainingSecs, setSleepRemainingSecs] = useState<number | null>(null);
  const isPlayingRef = useRef(player.isPlaying);
  isPlayingRef.current = player.isPlaying;
  const userPausedAtRef = useRef(0);

  // Load saved playlist on initial mount
  useEffect(() => {
    void player.loadSavedPlaylist();
  }, []);

  const currentTrack = player.playlist[player.currentTrackIdx];

  // Sync track duration from durationText metadata as immediate fallback
  useEffect(() => {
    if (currentTrack?.durationText) {
      const parsed = parseDurationText(currentTrack.durationText);
      if (parsed > 0) {
        player.setDuration(parsed);
      }
    }
  }, [currentTrack?.id, currentTrack?.durationText]);

  // Helper to safely send command to persistent YouTube iframe
  const postToYoutube = (func: string, args: (string | number | boolean)[] = []) => {
    try {
      if (ytIframeRef.current?.contentWindow) {
        ytIframeRef.current.contentWindow.postMessage(
          JSON.stringify({
            event: 'command',
            func,
            args,
          }),
          '*'
        );
      }
    } catch {
      // Ignore cross-origin postMessage errors
    }
  };

  // Sleep Timer Countdown & Gentle Fade-Out Effect
  useEffect(() => {
    if (!player.sleepTimerExpiresAt) {
      setSleepRemainingSecs(null);
      return;
    }

    const interval = setInterval(() => {
      const remainingMs = (player.sleepTimerExpiresAt || 0) - Date.now();
      const secs = Math.ceil(remainingMs / 1000);
      if (secs <= 0) {
        player.pause();
        player.setSleepTimer(null);
        setSleepRemainingSecs(null);
        postToYoutube('setVolume', [Math.round(player.volume * 100)]);
        if (audioRef.current) audioRef.current.volume = player.volume;
      } else {
        setSleepRemainingSecs(secs);
        if (secs <= 30) {
          const fadeRatio = Math.max(0, secs / 30);
          const fadedVol = player.volume * fadeRatio;
          postToYoutube('setVolume', [Math.round(fadedVol * 100)]);
          if (audioRef.current) audioRef.current.volume = fadedVol;
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [player.sleepTimerExpiresAt, player.volume]);

  // Synchronize Audio Source & YouTube Stream
  useEffect(() => {
    const audioEl = audioRef.current;
    if (!audioEl) return;

    if (!currentTrack) {
      audioEl.removeAttribute('src');
      postToYoutube('stopVideo');
      setActiveYtId(null);
      player.setCurrentTime(0);
      player.setDuration(0);
      return;
    }

    if (currentTrack.sourceType === 'youtube') {
      // Keep mobile audio session alive via silent audio loop so Lock Screen & MediaSession stay active
      if (typeof window !== 'undefined' && !audioEl.src.includes('/audio/silence.wav')) {
        audioEl.src = '/audio/silence.wav';
        audioEl.loop = true;
        audioEl.volume = 0.01;
      }
      if (player.isPlaying) {
        void audioEl.play().catch(() => {});
      } else {
        audioEl.pause();
      }

      if (currentTrack.durationText) {
        const parsed = parseDurationText(currentTrack.durationText);
        if (parsed > 0) player.setDuration(parsed);
      }

      if (currentTrack.youtubeId && currentTrack.youtubeId !== activeYtId) {
        setActiveYtId(currentTrack.youtubeId);
      } else if (currentTrack.youtubeId) {
        // Same track, ensure volume and play state
        const isSpeaking = tts.state === 'speaking';
        const effectiveVol = isSpeaking
          ? Math.max(0.05, player.volume * 0.25)
          : player.volume;
        postToYoutube('setVolume', [Math.round(effectiveVol * 100)]);
        if (player.isPlaying) {
          postToYoutube('playVideo');
        }
      }
      return;
    }

    // Local or Preset native audio file (Plays 100% in mobile background & lock screen)
    postToYoutube('pauseVideo');
    setActiveYtId(null);

    const presetPath =
      currentTrack.audioUrl ||
      (currentTrack.sourceType === 'preset' ? currentTrack.fileName : null) ||
      (currentTrack.fileName?.startsWith('/audio/') ? currentTrack.fileName : null);

    if (currentTrack.audioData) {
      if (player.activeObjectUrl) {
        URL.revokeObjectURL(player.activeObjectUrl);
      }
      const blob = new Blob([currentTrack.audioData], {
        type: currentTrack.mimeType || 'audio/mpeg',
      });
      const url = URL.createObjectURL(blob);
      player.setActiveObjectUrl(url);
      audioEl.src = url;
      audioEl.loop = player.repeatMode === 'one';

      const isSpeaking = tts.state === 'speaking';
      audioEl.volume = isSpeaking
        ? Math.max(0.05, player.volume * 0.25)
        : player.volume;

      if (player.isPlaying) {
        void audioEl.play().catch(() => player.setIsPlaying(false));
      }
    } else if (presetPath) {
      if (player.activeObjectUrl) {
        URL.revokeObjectURL(player.activeObjectUrl);
        player.setActiveObjectUrl(null);
      }
      audioEl.src = presetPath;
      audioEl.loop = player.playlist.length === 1 || player.repeatMode === 'one';

      const isSpeaking = tts.state === 'speaking';
      audioEl.volume = isSpeaking
        ? Math.max(0.05, player.volume * 0.25)
        : player.volume;

      if (player.isPlaying) {
        void audioEl.play().catch(() => player.setIsPlaying(false));
      }
    }
  }, [player.currentTrackIdx, player.playlist]);

  // Handle Play/Pause toggles across both Local Audio and YouTube Streams
  useEffect(() => {
    if (!currentTrack) {
      const bridge = (window as unknown as {
        MyBibleBuddyNative?: { setBackgroundMediaState?: (active: boolean, title: string, artist: string) => void };
      }).MyBibleBuddyNative;
      bridge?.setBackgroundMediaState?.(false, '', '');
      return;
    }

    const bridge = (window as unknown as {
      MyBibleBuddyNative?: { setBackgroundMediaState?: (active: boolean, title: string, artist: string) => void };
    }).MyBibleBuddyNative;
    bridge?.setBackgroundMediaState?.(
      player.isPlaying,
      currentTrack.title || 'Sanctuary Worship & Meditation',
      currentTrack.channelTitle || 'My Bible Buddy Sanctuary'
    );

    if (currentTrack.sourceType === 'youtube') {
      const audioEl = audioRef.current;
      if (player.isPlaying) {
        if (audioEl && audioEl.paused) {
          void audioEl.play().catch(() => {});
        }
        postToYoutube('playVideo');
      } else {
        userPausedAtRef.current = Date.now();
        if (audioEl && !audioEl.paused) {
          audioEl.pause();
        }
        postToYoutube('pauseVideo');
      }
      return;
    }

    const audioEl = audioRef.current;
    if (!audioEl) return;

    if (player.isPlaying) {
      if (audioEl.paused) {
        void audioEl.play().catch(() => player.setIsPlaying(false));
      }
    } else {
      userPausedAtRef.current = Date.now();
      if (!audioEl.paused) {
        audioEl.pause();
      }
    }
  }, [player.isPlaying, currentTrack]);

  // Handle Seek requests from UI
  useEffect(() => {
    if (player.seekRequested !== null) {
      if (currentTrack?.sourceType === 'youtube') {
        postToYoutube('seekTo', [player.seekRequested, true]);
      } else if (audioRef.current) {
        audioRef.current.currentTime = player.seekRequested;
      }
      player.clearSeekRequest();
    }
  }, [player.seekRequested, currentTrack?.sourceType]);

  // Auto-duck meditation music (both local and YouTube) when TTS speaks Scripture
  useEffect(() => {
    const isSpeaking = tts.state === 'speaking';
    const effectiveVolume = isSpeaking
      ? Math.max(0.05, player.volume * 0.25)
      : player.volume;

    if (audioRef.current) {
      audioRef.current.volume = effectiveVolume;
    }

    postToYoutube('setVolume', [Math.round(effectiveVolume * 100)]);
  }, [tts.state, player.volume]);

  // Listen to YouTube API events (state changes, time updates, track end)
  useEffect(() => {
    const handleWindowMessage = (e: MessageEvent) => {
      try {
        let data = e.data;
        if (typeof data === 'string') {
          try {
            data = JSON.parse(data);
          } catch {
            return;
          }
        }
        if (!data) return;

        if (data.event === 'onReady' || data.event === 'initialDelivery') {
          // Send listening handshake so YouTube postMessage infoDelivery events begin streaming
          try {
            ytIframeRef.current?.contentWindow?.postMessage(
              JSON.stringify({ event: 'listening', id: 'sanctuary-youtube-player' }),
              '*'
            );
          } catch {}

          const isSpeaking = tts.state === 'speaking';
          const vol = isSpeaking
            ? Math.max(0.05, player.volume * 0.25)
            : player.volume;
          postToYoutube('setVolume', [Math.round(vol * 100)]);
          if (player.isPlaying) {
            postToYoutube('playVideo');
          }
        } else if (data.event === 'onStateChange') {
          // 0 = ended, 1 = playing, 2 = paused
          if (data.info === 0) {
            if (player.repeatMode === 'one') {
              postToYoutube('seekTo', [0, true]);
              postToYoutube('playVideo');
            } else {
              void player.nextTrack();
            }
          } else if (data.info === 1) {
            if (!player.isPlaying) player.setIsPlaying(true);
          } else if (data.info === 2) {
            const recentlyPausedByUser = Date.now() - userPausedAtRef.current < 1500;
            const inApk = Boolean((window as unknown as { MyBibleBuddyNative?: { isAndroidApk?: () => boolean } }).MyBibleBuddyNative?.isAndroidApk?.());
            if ((document.visibilityState === 'hidden' || inApk) && isPlayingRef.current && !recentlyPausedByUser) {
              // Brave background-play safeguard: keep YouTube playing when app goes to background or screen locks
              postToYoutube('playVideo');
            } else if (player.isPlaying) {
              player.setIsPlaying(false);
            }
          }
        } else if (data.event === 'infoDelivery' && data.info) {
          if (typeof data.info.currentTime === 'number') {
            player.setCurrentTime(data.info.currentTime);
          }
          if (
            typeof data.info.duration === 'number' &&
            data.info.duration > 0
          ) {
            const metaDur = parseDurationText(currentTrack?.durationText);
            // If we have known video metadata (e.g. 2 hours), do not allow brief ad/bumper durations (< 60s) to override it
            if (metaDur > 60 && data.info.duration < 60) {
              // Ignore temporary ad duration
            } else {
              player.setDuration(data.info.duration);
            }
          }
          if (data.info.playerState === 0) {
            if (player.repeatMode === 'one') {
              postToYoutube('seekTo', [0, true]);
              postToYoutube('playVideo');
            } else {
              void player.nextTrack();
            }
          }
        }
      } catch {
        // Not a JSON message or not from YouTube
      }
    };

    window.addEventListener('message', handleWindowMessage);
    return () => window.removeEventListener('message', handleWindowMessage);
  }, [player.repeatMode, player.currentTrackIdx, player.playlist.length, player.isPlaying]);

  // Periodically query YouTube player and smoothly tick time while playing
  useEffect(() => {
    if (!player.isPlaying || currentTrack?.sourceType !== 'youtube') return;

    // Send listening handshake immediately
    try {
      ytIframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: 'listening', id: 'sanctuary-youtube-player' }),
        '*'
      );
    } catch {}

    const interval = setInterval(() => {
      // Re-assert listening handshake to keep YouTube event pump alive
      try {
        ytIframeRef.current?.contentWindow?.postMessage(
          JSON.stringify({ event: 'listening', id: 'sanctuary-youtube-player' }),
          '*'
        );
      } catch {}

      // Keep timer advancing smoothly every second up to total duration
      const totalDur =
        player.duration > 0
          ? player.duration
          : parseDurationText(currentTrack?.durationText);
      if (totalDur > 0) {
        player.setCurrentTime(Math.min((player.currentTime || 0) + 1, totalDur));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [player.isPlaying, currentTrack?.sourceType, currentTrack?.durationText, player.duration, player.currentTime]);

  // Auto-resume YouTube stream when unlocking phone screen or switching back to app
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (player.isPlaying && currentTrack?.sourceType === 'youtube') {
          postToYoutube('playVideo');
          const audioEl = audioRef.current;
          if (audioEl && audioEl.paused) {
            void audioEl.play().catch(() => {});
          }
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [player.isPlaying, currentTrack?.sourceType]);

  // Handle MediaSession lockscreen controls
  useEffect(() => {
    if (
      typeof navigator === 'undefined' ||
      !('mediaSession' in navigator) ||
      !currentTrack
    ) {
      return;
    }

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title || 'Sanctuary Worship & Meditation',
        artist: currentTrack.channelTitle || 'My Bible Buddy Sanctuary',
        album: 'Peaceful Scripture Meditation',
        artwork: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      });

      navigator.mediaSession.setActionHandler('play', () => player.play());
      navigator.mediaSession.setActionHandler('pause', () => {
        userPausedAtRef.current = Date.now();
        player.pause();
      });
      navigator.mediaSession.setActionHandler('nexttrack', () =>
        player.nextTrack()
      );
      navigator.mediaSession.setActionHandler('previoustrack', () =>
        player.prevTrack()
      );
    } catch {
      // Ignore mediaSession errors on unsupported platforms
    }

    (window as unknown as { __mbbAppMediaCommand?: (cmd: string) => void }).__mbbAppMediaCommand = (cmd: string) => {
      if (cmd === 'pause') {
        userPausedAtRef.current = Date.now();
        player.pause();
      } else if (cmd === 'play') {
        player.play();
      } else if (cmd === 'next') {
        void player.nextTrack();
      } else if (cmd === 'stop') {
        userPausedAtRef.current = Date.now();
        player.pause();
      }
    };
  }, [currentTrack]);

  const handleTimeUpdate = () => {
    const audioEl = audioRef.current;
    if (!audioEl) return;

    // When playing YouTube or when silence loop is loaded, HTML5 audioEl only plays silence.wav
    // for mobile background keepalive. NEVER allow silence.wav (duration ~2s) to overwrite playback time or duration!
    if (audioEl.src.includes('silence.wav') || currentTrack?.sourceType === 'youtube') {
      return;
    }

    player.setCurrentTime(audioEl.currentTime);
    if (audioEl.duration && !isNaN(audioEl.duration) && audioEl.duration > 0) {
      player.setDuration(audioEl.duration);
    }
  };

  const handleTrackEnded = () => {
    // If playing YouTube, silence.wav ended and loops; do NOT trigger next track on YouTube
    if (currentTrack?.sourceType === 'youtube') return;

    if (player.repeatMode === 'one') {
      const audioEl = audioRef.current;
      if (audioEl) {
        audioEl.currentTime = 0;
        void audioEl.play();
      }
    } else {
      void player.nextTrack();
    }
  };

  const formatTime = (secs: number) => {
    const isLongTrack = (player.duration || 0) >= 3600;
    return formatSecondsToDisplay(secs, isLongTrack);
  };

  const isMeditatePage = pathname.startsWith('/meditate');
  const hasActiveMusic = !!currentTrack && !player.isDismissed;
  const isDucked = tts.state === 'speaking';
  const isYoutube = currentTrack?.sourceType === 'youtube' && !!currentTrack.youtubeId;

  const ytOrigin =
    typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <>
      {/* Persistent global HTML5 audio element for local uploads and background wake-lock */}
      <audio
        ref={audioRef}
        playsInline
        preload="auto"
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleTrackEnded}
        onError={() => player.setIsPlaying(false)}
      />

      {/* Persistent Global YouTube Video & Audio Host */}
      {isYoutube && (
        <div
          role="region"
          aria-label="Sanctuary YouTube Worship Stream"
          className={
            player.isVideoVisible
              ? 'fixed z-50 bottom-24 md:bottom-20 right-4 w-[calc(100vw-32px)] sm:w-84 max-w-sm aspect-video rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-black shadow-2xl transition-all duration-300 ring-1 ring-white/10'
              : 'fixed -bottom-[9999px] -right-[9999px] w-[320px] h-[180px] pointer-events-none overflow-hidden'
          }
          aria-hidden={!player.isVideoVisible}
        >
          {player.isVideoVisible && (
            <div className="absolute top-0 inset-x-0 z-10 px-3 py-1.5 flex items-center justify-between bg-linear-to-b from-black/80 to-transparent text-white text-xs">
              <span className="font-bold truncate text-[11px] flex items-center gap-1.5 text-amber-300">
                <Music className="w-3 h-3" />
                <span>Sanctuary Worship</span>
              </span>
              <button
                type="button"
                onClick={() => player.setIsVideoVisible(false)}
                className="p-1 rounded-md hover:bg-white/20 text-white/90 hover:text-white"
                title="Minimize video (Music continues playing in background)"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          )}

          <iframe
            id="sanctuary-youtube-player"
            ref={ytIframeRef}
            key={currentTrack.youtubeId}
            src={`https://www.youtube.com/embed/${currentTrack.youtubeId}?autoplay=1&enablejsapi=1&playsinline=1&rel=0${
              ytOrigin ? `&origin=${encodeURIComponent(ytOrigin)}` : ''
            }`}
            title={currentTrack.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="w-full h-full border-0"
            onLoad={() => {
              // Establish YouTube API listening bridge
              try {
                ytIframeRef.current?.contentWindow?.postMessage(
                  JSON.stringify({ event: 'listening', id: 'sanctuary-youtube-player' }),
                  '*'
                );
              } catch {}

              // Send initial volume ducking and play state when frame finishes loading
              const isSpeaking = tts.state === 'speaking';
              const vol = isSpeaking
                ? Math.max(0.05, player.volume * 0.25)
                : player.volume;
              postToYoutube('setVolume', [Math.round(vol * 100)]);
              if (player.isPlaying) {
                postToYoutube('playVideo');
              }
            }}
          />
        </div>
      )}

      {/* Floating Background Music Pill across the App (suppressed when TTS voice reader is active so the Unified Dual Audio Dock in app-shell takes over) */}
      {hasActiveMusic && !isMeditatePage && tts.state === 'idle' && (
        <div
          role="region"
          aria-label="Background Meditation Music"
          className={`fixed z-40 transition-all duration-300 ${
            tts.state !== 'idle'
              ? 'bottom-32 md:bottom-20 right-4 left-4 sm:left-auto sm:w-[400px] sm:max-w-[calc(100vw-2rem)]'
              : 'bottom-20 md:bottom-4 right-4 left-4 sm:left-auto sm:w-[400px] sm:max-w-[calc(100vw-2rem)]'
          }`}
        >
          <div className="flex items-center gap-2 p-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/95 backdrop-blur-xl shadow-2xl ring-1 ring-white/10 overflow-hidden">
            <Link
              href="/meditate"
              className="touch-target relative w-9 h-9 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] flex items-center justify-center shrink-0 group transition-all"
              title="Open Sanctuary Meditation"
            >
              <Disc3
                className={`w-5 h-5 text-[var(--accent-gold)] ${
                  player.isPlaying ? 'animate-spin' : ''
                }`}
                style={{ animationDuration: '4s' }}
              />
              {isDucked && (
                <span
                  className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-[var(--bg-elevated)]"
                  title="Audio softly ducked while Scripture is being read"
                />
              )}
            </Link>

            <div className="flex-1 min-w-0 overflow-hidden">
              <div className="flex items-center gap-1 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-gold)] truncate">
                  {isDucked ? '🕊️ Soaking' : '🎵 Sanctuary'}
                </span>
                {isYoutube && (
                  <span className="shrink-0 text-[9px] px-1 py-0.2 rounded bg-red-500/20 text-red-400 font-bold">
                    YT
                  </span>
                )}
                <span className="shrink-0 text-[10px] text-[var(--text-muted)] tabular-nums">
                  {formatTime(player.currentTime)} / {formatTime(player.duration)}
                </span>
              </div>
              <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                {currentTrack.title}
              </p>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              {/* Optional Video Toggle button for YouTube streams */}
              {isYoutube && (
                <button
                  type="button"
                  onClick={() => player.toggleVideoVisible()}
                  className={`touch-target p-1.5 rounded-lg border transition-all ${
                    player.isVideoVisible
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] hover:bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                  }`}
                  title={player.isVideoVisible ? 'Hide Video Window' : 'Watch Video (PiP)'}
                >
                  <Tv className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => player.prevTrack()}
                className="touch-target p-1.5 rounded-lg hover:bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
                title="Previous Track"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (isYoutube && !player.isPlaying) {
                    player.setIsVideoVisible(true);
                    postToYoutube('playVideo');
                  }
                  player.togglePlay();
                }}
                className="touch-target w-8 h-8 rounded-full btn-sanctuary-gold text-white flex items-center justify-center font-bold text-xs shadow-xs"
                title={player.isPlaying ? 'Pause Music' : 'Play Music'}
              >
                {player.isPlaying ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5 ms-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => player.nextTrack()}
                className="touch-target p-1.5 rounded-lg hover:bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
                title="Next Track"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>

              {/* Bedtime Sleep Timer Button & Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowSleepMenu((s) => !s)}
                  className={`touch-target p-1.5 rounded-lg border transition-all flex items-center gap-1 ${
                    player.sleepTimerExpiresAt
                      ? 'border-amber-500/50 bg-amber-500/20 text-amber-500 font-bold'
                      : 'border-[var(--border-subtle)] hover:bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                  }`}
                  title={
                    sleepRemainingSecs
                      ? `Bedtime Timer active (${Math.ceil(sleepRemainingSecs / 60)}m left)`
                      : 'Set Bedtime Sleep Timer'
                  }
                >
                  <Moon className="w-3.5 h-3.5" />
                  {sleepRemainingSecs && (
                    <span className="text-[10px] tabular-nums font-mono">
                      {Math.ceil(sleepRemainingSecs / 60)}m
                    </span>
                  )}
                </button>

                {showSleepMenu && (
                  <div
                    className="absolute bottom-full right-0 mb-2 w-48 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 shadow-2xl space-y-1 text-xs z-50 animate-in fade-in zoom-in-95"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="px-2 py-1 border-b border-[var(--border-subtle)]/60 flex items-center justify-between">
                      <span className="font-bold text-[11px] text-[var(--accent-gold)] flex items-center gap-1">
                        <Moon className="w-3 h-3" />
                        <span>Bedtime Sleep Timer</span>
                      </span>
                    </div>

                    {[
                      { label: 'Off', val: null },
                      { label: '15 Minutes', val: 15 },
                      { label: '30 Minutes', val: 30 },
                      { label: '45 Minutes', val: 45 },
                      { label: '1 Hour', val: 60 },
                      { label: '2 Hours', val: 120 },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => {
                          player.setSleepTimer(opt.val);
                          setShowSleepMenu(false);
                        }}
                        className={`w-full text-start px-2.5 py-1.5 rounded-xl font-medium transition-colors flex items-center justify-between ${
                          player.sleepTimerMinutes === opt.val
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-bold'
                            : 'hover:bg-[var(--bg-secondary)] text-[var(--text-primary)]'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {player.sleepTimerMinutes === opt.val && <span>✓</span>}
                      </button>
                    ))}

                    <p className="text-[9px] text-[var(--text-muted)] px-2 pt-1 leading-tight">
                      Fades volume down over last 30s.
                    </p>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => player.stop()}
                className="touch-target p-1.5 rounded-lg hover:bg-rose-500/20 text-[var(--text-muted)] hover:text-rose-400"
                title="Stop & Close Player"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
