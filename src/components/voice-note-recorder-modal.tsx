'use client';

import React, { useState, useEffect } from 'react';
import {
  Mic,
  Square,
  X,
  CheckCircle2,
  Volume2,
  Trash2,
  BookOpen,
  Sparkles,
  Loader2,
  Globe,
  RefreshCw,
  Tag,
} from 'lucide-react';
import { db, type Anchor, type Note } from '@/db/schema';
import { useVoiceRecorder } from '@/lib/use-voice-recorder';
import { useSpeechRecognition, transcribeAudioWithAi } from '@/lib/use-speech-recognition';
import { VoiceNotePlayer } from '@/components/voice-note-player';
import { playChime, primeSpeechAndAudio } from '@/lib/sound-feedback';

interface VoiceNoteRecorderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: (newNote: Note) => void;
  anchor?: Anchor;
  anchorLabel?: string;
  defaultTitle?: string;
}

const DIALECT_OPTIONS = [
  { id: 'en-NG', label: 'Nigerian English' },
  { id: 'en-US', label: 'US English' },
  { id: 'en-GB', label: 'British English' },
];

const SUGGESTED_SPIRITUAL_TAGS = [
  'prayer',
  'revelation',
  'scripture',
  'thanksgiving',
  'prophetic',
  'sermon',
  'faith',
  'healing',
];

export function VoiceNoteRecorderModal({
  isOpen,
  onClose,
  onSaved,
  anchor,
  anchorLabel,
  defaultTitle,
}: VoiceNoteRecorderModalProps) {
  const recorder = useVoiceRecorder();
  const [selectedLang, setSelectedLang] = useState('en-NG');

  const speech = useSpeechRecognition({
    lang: selectedLang,
    continuous: true,
    interimResults: true,
  });

  const [titleDraft, setTitleDraft] = useState('');
  const [transcribedText, setTranscribedText] = useState('');
  const [recordedData, setRecordedData] = useState<{
    dataUrl: string;
    duration: number;
    mimeType?: string;
  } | null>(null);
  const [tagsDraft, setTagsDraft] = useState('voice-note, revelation');
  const [isSaving, setIsSaving] = useState(false);
  const [isTranscribingWithAi, setIsTranscribingWithAi] = useState(false);
  const [transcriptionStatus, setTranscriptionStatus] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTitleDraft(defaultTitle || (anchorLabel ? `Revelation on ${anchorLabel}` : 'Spiritual Voice Note'));
      setTranscribedText('');
      setRecordedData(null);
      setTranscriptionStatus(null);
      setIsTranscribingWithAi(false);
      speech.resetTranscript();
    } else {
      if (recorder.isRecording) recorder.cancelRecording();
      if (speech.isListening) speech.stopListening();
    }
  }, [isOpen, defaultTitle, anchorLabel]);

  // Keep transcribed text in sync with live Web Speech recognition as you speak
  useEffect(() => {
    if (speech.transcript && !isTranscribingWithAi) {
      setTranscribedText(speech.transcript);
    }
  }, [speech.transcript, isTranscribingWithAi]);

  if (!isOpen) return null;

  const handleStartRecording = async () => {
    primeSpeechAndAudio();
    playChime('start');
    setRecordedData(null);
    setTranscribedText('');
    setTranscriptionStatus(null);
    speech.resetTranscript();

    // Start audio recording
    await recorder.startRecording();
    // Start live speech recognition concurrently
    void speech.startListening(selectedLang);
  };

  const handleStopRecording = async () => {
    speech.stopListening();
    playChime('sent');
    const result = await recorder.stopRecording();
    if (result) {
      const data = {
        dataUrl: result.dataUrl,
        duration: result.durationSeconds,
        mimeType: result.blob.type || 'audio/webm',
      };
      setRecordedData(data);

      // Trigger high-accuracy Google AI Speech-to-Text
      void runAiTranscription(data.dataUrl, data.mimeType);
    }
  };

  const runAiTranscription = async (dataUrl: string, mimeType?: string) => {
    setIsTranscribingWithAi(true);
    setTranscriptionStatus('Transcribing audio with Google AI speech model...');
    try {
      const res = await transcribeAudioWithAi(dataUrl, {
        mimeType: mimeType || 'audio/webm',
        language: selectedLang,
      });

      if (res.success && res.transcript) {
        setTranscribedText(res.transcript);
        if (res.titleSuggestion && (!titleDraft || titleDraft === 'Spiritual Voice Note')) {
          setTitleDraft(res.titleSuggestion);
        }
        setTranscriptionStatus('Transcription completed by Google AI.');
      } else if (res.error) {
        setTranscriptionStatus(
          speech.transcript
            ? 'Using live voice transcription.'
            : 'Audio captured. You can add or edit notes manually.'
        );
      }
    } catch {
      setTranscriptionStatus('Audio captured. Text transcription can be typed or edited.');
    } finally {
      setIsTranscribingWithAi(false);
    }
  };

  const handleDiscard = () => {
    recorder.cancelRecording();
    speech.stopListening();
    setRecordedData(null);
    setTranscribedText('');
    setTranscriptionStatus(null);
    speech.resetTranscript();
  };

  const toggleTag = (tag: string) => {
    const current = tagsDraft
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    if (current.includes(tag)) {
      setTagsDraft(current.filter((t) => t !== tag).join(', '));
    } else {
      setTagsDraft([...current, tag].join(', '));
    }
  };

  const handleSaveNote = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const now = Date.now();
      const finalTitle = titleDraft.trim() || 'Spiritual Voice Note';
      const finalBody =
        transcribedText.trim() ||
        'Spoken audio recording saved.';

      const newNote: Note = {
        id: `note-${now}`,
        title: finalTitle,
        body: finalBody,
        anchors: anchor ? [anchor] : [],
        tags: tagsDraft
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        audioDataUrl: recordedData?.dataUrl,
        audioDurationSeconds: recordedData?.duration || recorder.recordingSeconds,
        isVoiceNote: true,
        createdAt: now,
        updatedAt: now,
        dirty: 1,
      };

      await db.notes.put(newNote);
      onSaved?.(newNote);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-5 relative shadow-2xl overflow-y-auto max-h-[92vh] anim-modal-in">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] tactile-press"
          aria-label="Close voice recorder"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-gold)] flex items-center gap-1.5">
              <Mic className="w-3.5 h-3.5" />
              <span>Voice Note Sanctuary</span>
            </span>
            {anchorLabel && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-[var(--accent-soft)] text-[var(--accent-primary)] truncate max-w-[220px]">
                <BookOpen className="w-3 h-3 shrink-0" />
                <span className="truncate">{anchorLabel}</span>
              </span>
            )}
          </div>
          <h2 className="font-serif font-bold text-xl sm:text-2xl text-[var(--text-primary)]">
            Record Spoken Revelations
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Speak prayers, insights, and study thoughts. Audio is recorded and automatically transcribed with Google AI speech models.
          </p>
        </div>

        {/* Dialect / Language Selector */}
        <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs">
          <div className="flex items-center gap-1.5 text-[var(--text-secondary)] font-medium">
            <Globe className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
            <span className="text-[11px]">Speech Dialect:</span>
          </div>
          <div className="flex items-center gap-1">
            {DIALECT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                onClick={() => setSelectedLang(opt.id)}
                disabled={recorder.isRecording}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                  selectedLang === opt.id
                    ? 'btn-sanctuary-gold text-white shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent hover:border-[var(--border-subtle)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Central Tactile Recording Button & Pulse Visualizer */}
        <div className="flex flex-col items-center justify-center py-3 space-y-3">
          <div className="relative flex items-center justify-center">
            {/* Visualizer acoustic rings */}
            {recorder.isRecording && (
              <>
                <div
                  className="absolute w-36 h-36 rounded-full bg-[var(--accent-gold)]/15 pointer-events-none"
                  style={{
                    transform: `scale(${1 + recorder.audioLevel * 0.85})`,
                    transition: 'transform 0.08s ease-out',
                  }}
                />
                <div
                  className="absolute w-30 h-30 rounded-full bg-[var(--accent-gold)]/25 blur-xs pointer-events-none"
                  style={{
                    transform: `scale(${1 + recorder.audioLevel * 0.5})`,
                  }}
                />
              </>
            )}

            {!recorder.isRecording && !recordedData ? (
              <button
                onClick={() => void handleStartRecording()}
                className="w-20 h-20 rounded-full btn-sanctuary-gold flex flex-col items-center justify-center gap-1 shadow-md active:scale-95 transition-all text-white"
                title="Tap to start recording"
              >
                <Mic className="w-8 h-8 text-white" />
              </button>
            ) : recorder.isRecording ? (
              <button
                onClick={() => void handleStopRecording()}
                className="w-20 h-20 rounded-full bg-rose-600 text-white flex flex-col items-center justify-center gap-1 shadow-md active:scale-95 transition-all"
                title="Tap to stop recording"
              >
                <Square className="w-7 h-7" />
              </button>
            ) : (
              <div className="w-20 h-20 rounded-full btn-sanctuary flex items-center justify-center shadow-md">
                <CheckCircle2 className="w-8 h-8 text-white" />
              </div>
            )}
          </div>

          {/* Status Label & Equalizer */}
          <div className="text-center space-y-1">
            {recorder.isRecording ? (
              <>
                <p className="text-xs font-bold uppercase tracking-wider text-rose-500 dark:text-rose-400 flex items-center justify-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  <span>Recording & Listening...</span>
                </p>
                {/* Organic Equalizer Bars */}
                <div className="flex items-center justify-center gap-1 my-1 h-6">
                  {[0.4, 0.7, 1.0, 0.6, 0.9, 0.5, 0.8, 0.4].map((m, idx) => (
                    <div
                      key={idx}
                      className="w-1 rounded-full bg-[var(--accent-gold)] transition-all duration-75"
                      style={{
                        height: `${Math.max(4, Math.min(24, Math.round(recorder.audioLevel * m * 28)))}px`,
                      }}
                    />
                  ))}
                </div>
                <p className="font-mono text-xl font-bold text-[var(--accent-gold)]">
                  {formatTimer(recorder.recordingSeconds)}
                </p>
              </>
            ) : recordedData ? (
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-emerald-500 dark:text-emerald-400 flex items-center justify-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Voice Note Captured ({formatTimer(recordedData.duration)})</span>
                </p>
                {transcriptionStatus && (
                  <p className="text-[11px] text-[var(--text-muted)] flex items-center justify-center gap-1">
                    {isTranscribingWithAi && <Loader2 className="w-3 h-3 animate-spin text-[var(--accent-gold)]" />}
                    <span>{transcriptionStatus}</span>
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs font-semibold text-[var(--text-muted)]">
                Tap microphone to begin speaking
              </p>
            )}
          </div>
        </div>

        {/* Audio Recording Error Notice */}
        {recorder.error && (
          <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs">
            {recorder.error}
          </div>
        )}

        {/* Recorded Audio Playback Preview */}
        {recordedData && (
          <VoiceNotePlayer
            audioUrl={recordedData.dataUrl}
            durationSeconds={recordedData.duration}
            title={titleDraft || 'Voice Recording Preview'}
          />
        )}

        {/* Live Transcribed Text / Body Editor */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-gold)] flex items-center gap-1.5">
              <Mic className="w-3 h-3" />
              <span>Spoken Transcription</span>
            </label>

            {recordedData && !recorder.isRecording && (
              <button
                onClick={() => void runAiTranscription(recordedData.dataUrl, recordedData.mimeType)}
                disabled={isTranscribingWithAi}
                className="px-2.5 py-1 rounded-lg text-[10px] font-bold border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-gold)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 transition-all"
                title="Transcribe again using Google AI"
              >
                {isTranscribingWithAi ? (
                  <Loader2 className="w-3 h-3 animate-spin text-[var(--accent-gold)]" />
                ) : (
                  <RefreshCw className="w-3 h-3 text-[var(--accent-gold)]" />
                )}
                <span>{isTranscribingWithAi ? 'Transcribing...' : 'Re-transcribe with AI'}</span>
              </button>
            )}
          </div>

          <textarea
            value={transcribedText}
            onChange={(e) => setTranscribedText(e.target.value)}
            placeholder={
              recorder.isRecording
                ? 'Speak clearly into your microphone—your words will appear here in real time and refine with AI...'
                : 'Your spoken words will appear here. You can also edit, format, or type manually.'
            }
            rows={4}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3.5 text-xs sm:text-sm font-reading-serif leading-relaxed focus:outline-none focus:border-[var(--accent-gold)]"
          />
        </div>

        {/* Note Title */}
        <div className="space-y-1">
          <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Note Title
          </label>
          <input
            type="text"
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            placeholder="e.g. Walking in Covenant Faith"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2 text-xs font-semibold focus:outline-none focus:border-[var(--accent-gold)]"
          />
        </div>

        {/* Spiritual Tags */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1">
              <Tag className="w-3 h-3" />
              <span>Spiritual Categories</span>
            </label>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_SPIRITUAL_TAGS.map((tag) => {
              const active = tagsDraft.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`px-2 py-1 rounded-md text-[10px] font-semibold transition-all ${
                    active
                      ? 'btn-sanctuary-gold text-white'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  #{tag}
                </button>
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)]">
          {recordedData ? (
            <button
              onClick={handleDiscard}
              className="px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-semibold text-rose-500 hover:bg-rose-500/10 flex items-center gap-1.5 active:scale-95 transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Record Again</span>
            </button>
          ) : (
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Cancel
            </button>
          )}

          <button
            onClick={() => void handleSaveNote()}
            disabled={(!recordedData && !transcribedText.trim()) || recorder.isRecording || isSaving}
            className="px-6 py-2.5 rounded-xl btn-sanctuary-gold text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-40 shadow-xs active:scale-95 transition-all"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isSaving ? 'Saving...' : 'Save Spoken Note'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
