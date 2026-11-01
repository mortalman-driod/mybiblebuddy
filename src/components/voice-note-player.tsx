'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, RotateCcw, Volume2, Mic, Download } from 'lucide-react';

interface VoiceNotePlayerProps {
  audioUrl: string;
  durationSeconds?: number;
  title?: string;
  compact?: boolean;
}

export function VoiceNotePlayer({
  audioUrl,
  durationSeconds = 0,
  title,
  compact = false,
}: VoiceNotePlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(durationSeconds);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onLoadedMetadata = () => {
      if (audio.duration && !isNaN(audio.duration) && isFinite(audio.duration)) {
        setTotalDuration(Math.round(audio.duration));
      }
    };
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
    };
  }, []);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.playbackRate = playbackRate;
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  const restart = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    setCurrentTime(0);
    audio.playbackRate = playbackRate;
    if (!isPlaying) {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const nextTime = Number(e.target.value);
    audio.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const cycleSpeed = () => {
    const audio = audioRef.current;
    const rates = [1, 1.25, 1.5, 2];
    const nextIdx = (rates.indexOf(playbackRate) + 1) % rates.length;
    const nextRate = rates[nextIdx];
    setPlaybackRate(nextRate);
    if (audio) {
      audio.playbackRate = nextRate;
    }
  };

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!audioUrl) return;
    const a = document.createElement('a');
    a.href = audioUrl;
    a.download = `${title || 'spiritual-voice-note'}.webm`;
    a.click();
  };

  const formatSecs = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const progressPercent = totalDuration > 0 ? (currentTime / totalDuration) * 100 : 0;

  if (compact) {
    return (
      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs shadow-xs">
        <audio ref={audioRef} src={audioUrl} preload="metadata" />
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={togglePlay}
            className="w-7 h-7 rounded-lg btn-sanctuary-gold text-white flex items-center justify-center shrink-0 shadow-xs active:scale-95 transition-all"
            title={isPlaying ? 'Pause voice memo' : 'Listen to voice memo'}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ms-0.5" />}
          </button>
          <div className="flex items-center gap-1.5 min-w-0">
            <Mic className="w-3.5 h-3.5 text-[var(--accent-gold)] shrink-0" />
            <span className="font-mono text-[11px] text-[var(--text-secondary)] font-medium">
              {formatSecs(currentTime)} / {formatSecs(totalDuration || durationSeconds)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={cycleSpeed}
            className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            title="Playback Speed"
          >
            {playbackRate}x
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3 shadow-sm">
      <audio ref={audioRef} src={audioUrl} preload="metadata" />

      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-xl bg-[var(--accent-gold)]/15 text-[var(--accent-gold)] flex items-center justify-center shrink-0">
            <Volume2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="font-serif font-bold text-xs sm:text-sm truncate block text-[var(--text-primary)]">
              {title || 'Recorded Voice Revelation'}
            </span>
            <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold">
              Spoken Audio Memo
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={cycleSpeed}
            className="px-2 py-1 rounded-lg text-[10px] font-mono font-bold border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            title="Adjust playback speed"
          >
            {playbackRate}x
          </button>
          <button
            onClick={handleDownload}
            className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            title="Download audio recording"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-xs text-[var(--accent-gold)] font-bold ms-1">
            {formatSecs(currentTime)} / {formatSecs(totalDuration || durationSeconds)}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={togglePlay}
          className="w-9 h-9 rounded-xl btn-sanctuary-gold text-white flex items-center justify-center shrink-0 shadow-xs active:scale-95 transition-all"
          title={isPlaying ? 'Pause' : 'Play audio memo'}
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ms-0.5" />}
        </button>

        <button
          onClick={restart}
          className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-gold)] text-[var(--text-muted)] hover:text-[var(--text-primary)] shrink-0 active:scale-95 transition-all"
          title="Restart audio from beginning"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <div className="flex-1 relative flex items-center">
          <input
            type="range"
            min={0}
            max={totalDuration || durationSeconds || 1}
            step={0.1}
            value={currentTime}
            onChange={handleSeek}
            aria-label="Audio scrubber"
            className="w-full h-2 bg-[var(--bg-secondary)] rounded-lg appearance-none cursor-pointer accent-[var(--accent-gold)]"
          />
          <div
            className="absolute left-0 top-0 bottom-0 pointer-events-none rounded-lg bg-[var(--accent-gold)] opacity-35"
            style={{ width: `${Math.min(100, progressPercent)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
