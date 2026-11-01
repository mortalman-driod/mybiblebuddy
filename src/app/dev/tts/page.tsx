'use client';

import React, { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  Square,
  SkipBack,
  SkipForward,
  Activity,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { getTtsEngine } from '@/engines/tts/web-speech-engine';
import { chunkTextForTts } from '@/engines/tts/chunker';
import type { TtsChunk, TtsPlaybackState, TtsVoiceInfo } from '@/engines/tts/types';

const SAMPLE_TEXT = `After you have made Jesus the Lord of your life, you are not faced with the problem of getting over in the spirit. The Bible says we are in the spirit, so let's walk in the spirit.

For the word of God is quick, and powerful, and sharper than any two-edged sword, piercing even to the dividing asunder of the soul and spirit, and of the joints and marrow (Hebrews 4:12). Only the Word can put the spirit, soul, and body of a man in proper order.

Now faith is the substance of things hoped for, the evidence of things not seen (Hebrews 11:1). Dr. John G. Lake and Mr. Smith Wigglesworth demonstrated that through faith and patience we inherit the promises!`;

export default function DevTtsPage() {
  const [text, setText] = useState(SAMPLE_TEXT);
  const [voices, setVoices] = useState<TtsVoiceInfo[]>([]);
  const [selectedVoice, setSelectedVoice] = useState('');
  const [rate, setRate] = useState(1.0);
  const [pitch, setPitch] = useState(1.0);
  const [state, setState] = useState<TtsPlaybackState>('idle');
  const [chunks, setChunks] = useState<TtsChunk[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);

  const appendLog = (msg: string) => {
    const ts = new Date().toLocaleTimeString();
    setLogs((prev) => [`[${ts}] ${msg}`, ...prev.slice(0, 79)]);
  };

  useEffect(() => {
    const engine = getTtsEngine();
    void engine.getVoices().then((v) => {
      setVoices(v);
      if (v.length > 0) setSelectedVoice(v[0].voiceURI);
      appendLog(`Loaded ${v.length} device voices (${v.filter((x) => x.localService).length} local).`);
    });

    const unsub = engine.subscribe({
      onStateChange: (s) => {
        setState(s);
        appendLog(`State -> ${s}`);
      },
      onChunkStart: (idx, ch) => {
        setActiveIdx(idx);
        appendLog(`ChunkStart [${idx + 1}] (${ch.text.length} chars): "${ch.text.slice(0, 48)}..."`);
      },
      onChunkEnd: (idx) => {
        appendLog(`ChunkEnd [${idx + 1}]`);
      },
      onBoundary: (idx, charIdx) => {
        if (charIdx === 0) {
          appendLog(`Boundary firing confirmed on chunk ${idx + 1}`);
        }
      },
      onError: (err) => {
        appendLog(`ERROR: ${err}`);
      },
      onEnd: () => {
        appendLog(`Session completed cleanly.`);
      },
    });

    return () => unsub();
  }, []);

  const handlePlay = (inputToSpeak: string, label = 'Manual Test') => {
    const built = chunkTextForTts(inputToSpeak, 220, 'en');
    setChunks(built);
    appendLog(`Starting ${label}: ${built.length} chunks (<= 220 chars each)`);
    void getTtsEngine().speak(built, {
      voiceURI: selectedVoice || undefined,
      rate,
      pitch,
    });
  };

  const handleSoakTest = () => {
    const repeated = Array.from({ length: 18 }, (_, i) => `Section ${i + 1}. ${SAMPLE_TEXT}`).join(
      '\n\n'
    );
    handlePlay(repeated, '10-Minute Soak Test');
  };

  const currentVoiceObj = voices.find((v) => v.voiceURI === selectedVoice);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
          <Activity className="w-4 h-4" />
          <span>Phase 1 Engineering Lab · WebSpeechEngine Diagnostics</span>
        </div>
        <h1 className="font-serif font-bold text-2xl">
          Real-Device TTS Soak Test & Chunking Inspector
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Verifies <code>Intl.Segmenter</code> 220-character sentence chunking,
          local voice prioritization, cancel-based pause/resume, Screen Wake
          Lock, and stall watchdog recovery.
        </p>
      </div>

      {/* First-Run Honest Platform Notice */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--accent-soft)] p-4 text-xs flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[var(--accent-primary)] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold">How Reading Aloud Works on Mobile Phones:</p>
          <p>
            Selah uses your device’s built-in voices and requests a Screen Wake
            Lock while speaking. If you lock your phone screen or switch apps,
            mobile browsers may pause speech—Selah automatically saves your
            exact sentence and shows a one-tap <strong>Resume</strong> button
            when you return.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
          <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Test Passage Input
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={7}
              className="mt-2 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3 text-sm font-reading-serif"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block text-xs font-semibold sm:col-span-2">
              Device Voice ({voices.length} found)
              <select
                value={selectedVoice}
                onChange={(e) => {
                  setSelectedVoice(e.target.value);
                  getTtsEngine().setVoice(e.target.value);
                }}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
              >
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.localService ? '★ [Local] ' : '[Network] '}
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-2">
              <label className="block text-xs font-semibold">
                Speed: {rate.toFixed(2)}x
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.05}
                  value={rate}
                  onChange={(e) => {
                    const r = parseFloat(e.target.value);
                    setRate(r);
                    getTtsEngine().setRate(r);
                  }}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </label>
              <label className="block text-xs font-semibold">
                Pitch: {pitch.toFixed(2)}
                <input
                  type="range"
                  min={0.5}
                  max={1.5}
                  step={0.05}
                  value={pitch}
                  onChange={(e) => {
                    const p = parseFloat(e.target.value);
                    setPitch(p);
                    getTtsEngine().setPitch(p);
                  }}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </label>
            </div>
          </div>

          {currentVoiceObj && !currentVoiceObj.localService && (
            <div className="rounded-lg bg-amber-500/15 border border-amber-600/30 p-2.5 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Online/network voice selected. Selah chunks sentences to &le;220
                chars to prevent network voice cutoffs, though a{' '}
                <strong>★ [Local]</strong> voice is recommended for offline use.
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              onClick={() => handlePlay(text)}
              className="touch-target px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Play className="w-4 h-4" />
              Speak Passage
            </button>
            <button
              onClick={() => getTtsEngine().pause()}
              disabled={state !== 'speaking'}
              className="touch-target px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40"
            >
              <Pause className="w-4 h-4" />
              Pause
            </button>
            <button
              onClick={() => getTtsEngine().resume()}
              disabled={state !== 'paused'}
              className="touch-target px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40"
            >
              <Play className="w-4 h-4" />
              Resume
            </button>
            <button
              onClick={() => getTtsEngine().previousChunk()}
              className="touch-target p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]"
              aria-label="Previous chunk"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              onClick={() => getTtsEngine().nextChunk()}
              className="touch-target p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]"
              aria-label="Next chunk"
            >
              <SkipForward className="w-4 h-4" />
            </button>
            <button
              onClick={() => getTtsEngine().cancel()}
              className="touch-target px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-semibold flex items-center gap-1.5"
            >
              <Square className="w-4 h-4" />
              Stop
            </button>
            <button
              onClick={handleSoakTest}
              className="touch-target ms-auto px-4 py-2 rounded-xl border border-[var(--accent-primary)] text-[var(--accent-primary)] text-xs font-bold"
            >
              Run 10-Min Soak Test
            </button>
          </div>

          {chunks.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-[var(--border-subtle)]">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Segmented Chunks ({chunks.length}) — Tap any chunk to jump
              </p>
              <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                {chunks.map((c) => (
                  <button
                    key={c.index}
                    onClick={() => getTtsEngine().jumpToChunk(c.index)}
                    className={`w-full text-start p-2.5 rounded-lg text-xs transition-colors ${
                      c.index === activeIdx
                        ? 'bg-[var(--highlight-gold)] font-semibold border border-[var(--accent-primary)]'
                        : 'bg-[var(--bg-primary)] hover:bg-[var(--bg-secondary)]'
                    }`}
                  >
                    <span className="font-mono text-[10px] text-[var(--text-muted)] me-2">
                      #{c.index + 1} ({c.text.length}c)
                    </span>
                    {c.text}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Live Telemetry Event Log */}
        <div className="lg:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-5 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-serif font-bold text-base">
              Live Telemetry Event Log
            </h2>
            <button
              onClick={() => setLogs([])}
              className="text-xs underline text-[var(--text-muted)]"
            >
              Clear Log
            </button>
          </div>
          <div className="flex-1 min-h-[320px] max-h-[460px] overflow-y-auto rounded-xl bg-black/90 text-emerald-300 font-mono text-[11px] p-3 space-y-1">
            {logs.length === 0 ? (
              <p className="text-zinc-400">Waiting for TTS events...</p>
            ) : (
              logs.map((line, i) => <div key={i}>{line}</div>)
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
