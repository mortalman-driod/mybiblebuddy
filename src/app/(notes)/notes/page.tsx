'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Plus,
  Download,
  Upload,
  Search,
  Trash2,
  BookOpen,
  Mic,
  Volume2,
  StopCircle,
  RefreshCw,
  Loader2,
  Globe,
  Tag,
  CheckCircle2,
} from 'lucide-react';
import { db, type Note } from '@/db/schema';
import { formatOsisReference } from '@/modules/bible/osis';
import { VoiceNoteRecorderModal } from '@/components/voice-note-recorder-modal';
import { VoiceNotePlayer } from '@/components/voice-note-player';
import { useSpeechRecognition, transcribeAudioWithAi } from '@/lib/use-speech-recognition';
import { playChime, primeSpeechAndAudio } from '@/lib/sound-feedback';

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

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [tagFilter, setTagFilter] = useState<string>('ALL');

  const [activeNote, setActiveNote] = useState<Note | null>(null);
  const [titleDraft, setTitleDraft] = useState('');
  const [bodyDraft, setBodyDraft] = useState('');
  const [tagsDraft, setTagsDraft] = useState('faith, study');
  const [editorDialect, setEditorDialect] = useState<string>('en-NG');

  const [isVoiceRecorderOpen, setIsVoiceRecorderOpen] = useState(false);
  const [isTranscribingEditorAudio, setIsTranscribingEditorAudio] = useState(false);
  const [editorTranscriptionNotice, setEditorTranscriptionNotice] = useState<string | null>(null);

  // In-editor real-time voice dictation
  const editorDictation = useSpeechRecognition({
    lang: editorDialect,
    continuous: true,
    interimResults: true,
    onResult: (text, isFinal) => {
      if (isFinal) {
        setBodyDraft((prev) => {
          const sep = prev && !prev.endsWith('\n') ? '\n' : '';
          return `${prev}${sep}${text}`;
        });
      }
    },
  });

  const loadNotes = async () => {
    const list = await db.notes.orderBy('updatedAt').reverse().toArray();
    setNotes(list.filter((n) => !n.deletedAt));
  };

  useEffect(() => {
    void loadNotes();
  }, []);

  // Debounced 500ms autosave when editing an active note
  useEffect(() => {
    if (!activeNote) return;
    const timer = setTimeout(() => {
      void (async () => {
        const updated: Note = {
          ...activeNote,
          title: titleDraft.trim() || 'Untitled Study Note',
          body: bodyDraft,
          tags: tagsDraft
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
          updatedAt: Date.now(),
          dirty: 1,
        };
        await db.notes.put(updated);
        await loadNotes();
      })();
    }, 500);

    return () => clearTimeout(timer);
  }, [titleDraft, bodyDraft, tagsDraft, activeNote]);

  const handleCreateNewNote = async () => {
    const now = Date.now();
    const fresh: Note = {
      id: `note-${now}`,
      title: 'New Spiritual Study Note',
      body: 'Write your thoughts, revelations, and Scripture cross-references here...',
      anchors: [],
      tags: ['study'],
      createdAt: now,
      updatedAt: now,
      dirty: 1,
    };
    await db.notes.put(fresh);
    await loadNotes();
    selectNoteForEdit(fresh);
  };

  const selectNoteForEdit = (n: Note) => {
    if (editorDictation.isListening) {
      editorDictation.stopListening();
    }
    setActiveNote(n);
    setTitleDraft(n.title ?? '');
    setBodyDraft(n.body);
    setTagsDraft(n.tags.join(', '));
    setEditorTranscriptionNotice(null);
  };

  const handleSoftDelete = async (id: string) => {
    await db.notes.update(id, { deletedAt: Date.now(), dirty: 1 });
    if (activeNote?.id === id) setActiveNote(null);
    await loadNotes();
  };

  const toggleEditorTag = (tag: string) => {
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

  const handleTranscribeActiveAudio = async () => {
    if (!activeNote?.audioDataUrl || isTranscribingEditorAudio) return;
    setIsTranscribingEditorAudio(true);
    setEditorTranscriptionNotice('Transcribing audio with Google AI speech model...');
    try {
      const res = await transcribeAudioWithAi(activeNote.audioDataUrl, {
        mimeType: 'audio/webm',
        language: editorDialect,
      });

      if (res.success && res.transcript) {
        setBodyDraft(res.transcript);
        if (res.titleSuggestion && (!titleDraft || titleDraft === 'Spiritual Voice Note' || titleDraft === 'Untitled Study Note')) {
          setTitleDraft(res.titleSuggestion);
        }
        setEditorTranscriptionNotice('Transcription successfully refreshed with Google AI.');
      } else {
        setEditorTranscriptionNotice(res.error || 'Could not transcribe audio. You can type notes manually.');
      }
    } catch {
      setEditorTranscriptionNotice('Transcription error occurred. Please check your connection.');
    } finally {
      setIsTranscribingEditorAudio(false);
    }
  };

  const handleExportMarkdown = () => {
    const md = notes
      .map(
        (n) =>
          `# ${n.title || 'Note'}\n*Tags: ${n.tags.join(', ')}*${n.isVoiceNote ? ' *(Voice Note)*' : ''}\n\n${n.body}\n\n---`
      )
      .join('\n\n');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'my-bible-buddy-study-notes.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(notes, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'my-bible-buddy-study-notes.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as Note[];
      if (Array.isArray(parsed)) {
        await db.notes.bulkPut(parsed);
        await loadNotes();
      }
    } catch {
      // Ignore malformed JSON
    }
  };

  const allTags = Array.from(new Set(notes.flatMap((n) => n.tags)));
  const voiceNotesCount = notes.filter((n) => n.isVoiceNote || Boolean(n.audioDataUrl)).length;

  const filteredNotes = notes.filter((n) => {
    if (tagFilter === 'VOICE') return n.isVoiceNote || Boolean(n.audioDataUrl);
    if (tagFilter !== 'ALL' && !n.tags.includes(tagFilter)) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (n.title ?? '').toLowerCase().includes(q) ||
      n.body.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)]">
            <FileText className="w-4 h-4" />
            <span>Spiritual Study Notes & Voice Sanctuary</span>
          </div>
          <h1 className="font-serif font-bold text-2xl sm:text-3xl mt-1 text-[var(--text-primary)]">
            Study Notes & Spoken Revelations ({notes.length})
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Capture voice notes with Google AI speech-to-text, dictate study revelations, and anchor notes to Holy Scripture.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Record Voice Note Button */}
          <button
            onClick={() => {
              primeSpeechAndAudio();
              setIsVoiceRecorderOpen(true);
            }}
            className="touch-target px-4 py-2.5 rounded-xl btn-sanctuary-gold text-white text-xs font-bold flex items-center gap-2 shadow-sm active:scale-95 transition-all"
          >
            <Mic className="w-4 h-4" />
            <span>Record Voice Note</span>
          </button>

          {/* New Written Note Button */}
          <button
            onClick={() => void handleCreateNewNote()}
            className="touch-target px-4 py-2.5 rounded-xl btn-sanctuary text-white text-xs font-bold flex items-center gap-1.5 shadow-sm active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>New Note</span>
          </button>

          <button
            onClick={handleExportMarkdown}
            className="touch-target px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-semibold flex items-center gap-1.5 hover:border-[var(--accent-gold)] active:scale-95 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export .MD</span>
          </button>

          <button
            onClick={handleExportJson}
            className="touch-target px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-semibold flex items-center gap-1.5 hover:border-[var(--accent-gold)] active:scale-95 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export .JSON</span>
          </button>

          <label className="touch-target px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer hover:border-[var(--accent-gold)] active:scale-95 transition-all">
            <Upload className="w-3.5 h-3.5" />
            <span>Import</span>
            <input
              type="file"
              accept=".json"
              onChange={handleImportJson}
              className="hidden"
            />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Notes List */}
        <div className="lg:col-span-5 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--accent-gold)] absolute start-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes, prayers, voice memos..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] ps-10 pe-3 py-2.5 text-xs font-medium focus:outline-none focus:border-[var(--accent-gold)]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setTagFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                tagFilter === 'ALL'
                  ? 'btn-sanctuary text-white shadow-xs'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              All ({notes.length})
            </button>
            <button
              onClick={() => setTagFilter('VOICE')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                tagFilter === 'VOICE'
                  ? 'btn-sanctuary-gold text-white shadow-xs'
                  : 'border border-amber-600/30 bg-amber-500/10 text-amber-900 dark:text-amber-200'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Voice Notes ({voiceNotesCount})</span>
            </button>
            {allTags.map((t) => (
              <button
                key={t}
                onClick={() => setTagFilter(t)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  tagFilter === t
                    ? 'btn-sanctuary text-white shadow-xs'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                #{t}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredNotes.map((n) => (
              <div
                key={n.id}
                onClick={() => selectNoteForEdit(n)}
                className={`p-4 rounded-xl border cursor-pointer transition-all space-y-2.5 ${
                  activeNote?.id === n.id
                    ? 'border-[var(--accent-gold)] bg-[var(--bg-elevated)] shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)]/85 hover:border-[var(--accent-gold)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {n.isVoiceNote || n.audioDataUrl ? (
                      <span className="p-1.5 rounded-lg bg-[var(--accent-gold)]/15 text-[var(--accent-gold)] shrink-0">
                        <Mic className="w-3.5 h-3.5" />
                      </span>
                    ) : (
                      <span className="p-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-primary)] shrink-0">
                        <FileText className="w-3.5 h-3.5" />
                      </span>
                    )}
                    <h3 className="font-serif font-bold text-sm truncate text-[var(--text-primary)]">
                      {n.title || 'Untitled Note'}
                    </h3>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleSoftDelete(n.id);
                    }}
                    aria-label="Delete note"
                    className="p-1 text-[var(--text-muted)] hover:text-rose-500 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed font-reading-serif">
                  {n.body}
                </p>

                {/* Voice Note Compact Player in card */}
                {n.audioDataUrl && (
                  <div onClick={(e) => e.stopPropagation()}>
                    <VoiceNotePlayer
                      audioUrl={n.audioDataUrl}
                      durationSeconds={n.audioDurationSeconds}
                      compact
                    />
                  </div>
                )}

                {n.anchors.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {n.anchors.map((a, idx) =>
                      a.type === 'bible' ? (
                        <Link
                          key={idx}
                          href={`/bible?book=${a.start.split('.')[0]}&chapter=${a.start.split('.')[1]}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-primary)] text-[10px] font-bold"
                        >
                          <BookOpen className="w-3 h-3" />
                          <span>{formatOsisReference(a.start)}</span>
                        </Link>
                      ) : (
                        <Link
                          key={idx}
                          href={`/read/${a.bookId}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-primary)] text-[10px] font-bold"
                        >
                          <BookOpen className="w-3 h-3" />
                          <span className="truncate max-w-[140px]">{a.bookTitle || 'Book Passage'}</span>
                        </Link>
                      )
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right Note Editor */}
        <div className="lg:col-span-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-4 shadow-sm">
          {activeNote ? (
            <>
              <div className="flex flex-wrap items-center justify-between text-xs text-[var(--text-muted)] gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>Autosaving to local sanctuary</span>
                </div>
                <span>
                  Updated {new Date(activeNote.updatedAt).toLocaleTimeString()}
                </span>
              </div>

              {/* Title Input */}
              <input
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                placeholder="Note Title"
                className="w-full font-serif font-bold text-xl sm:text-2xl border-b border-[var(--border-subtle)] bg-transparent pb-2 focus:outline-none focus:border-[var(--accent-gold)] text-[var(--text-primary)]"
              />

              {/* Embedded Voice Note Audio Player if present */}
              {activeNote.audioDataUrl && (
                <div className="space-y-2">
                  <VoiceNotePlayer
                    audioUrl={activeNote.audioDataUrl}
                    durationSeconds={activeNote.audioDurationSeconds}
                    title={titleDraft || 'Recorded Voice Revelation'}
                  />

                  {/* AI Re-transcribe action bar */}
                  <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <Mic className="w-3.5 h-3.5 text-[var(--accent-gold)] shrink-0" />
                      <span className="text-[11px] text-[var(--text-secondary)] truncate">
                        {editorTranscriptionNotice || 'Spoken audio attached to this study note.'}
                      </span>
                    </div>

                    <button
                      onClick={() => void handleTranscribeActiveAudio()}
                      disabled={isTranscribingEditorAudio}
                      className="px-3 py-1 rounded-lg btn-sanctuary-gold text-white text-[11px] font-bold flex items-center gap-1.5 shrink-0 shadow-xs active:scale-95 transition-all"
                      title="Transcribe recorded audio with Google AI"
                    >
                      {isTranscribingEditorAudio ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3 h-3" />
                      )}
                      <span>{isTranscribingEditorAudio ? 'Transcribing...' : 'Transcribe with AI'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Live Voice Dictation Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
                <div className="flex items-center gap-2 text-xs">
                  <Mic className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                  <span className="font-bold">Live Dictation:</span>
                  {editorDictation.isListening ? (
                    <span className="text-[11px] text-rose-500 font-bold inline-flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                      <span>Listening... speak into your microphone</span>
                    </span>
                  ) : (
                    <div className="flex items-center gap-1">
                      {DIALECT_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          onClick={() => setEditorDialect(opt.id)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-all ${
                            editorDialect === opt.id
                              ? 'btn-sanctuary-gold text-white'
                              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {opt.label.split(' ')[0]}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {!editorDictation.isListening ? (
                  <button
                    onClick={() => {
                      primeSpeechAndAudio();
                      playChime('start');
                      void editorDictation.startListening(editorDialect);
                    }}
                    className="px-3.5 py-1.5 rounded-lg btn-sanctuary-gold text-white text-xs font-bold flex items-center gap-1.5 shadow-xs active:scale-95 transition-all"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>Dictate Voice</span>
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      playChime('sent');
                      editorDictation.stopListening();
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs active:scale-95 transition-all"
                  >
                    <StopCircle className="w-3.5 h-3.5" />
                    <span>Stop Dictation</span>
                  </button>
                )}
              </div>

              {/* Spiritual Tags Input & Quick Chips */}
              <div className="space-y-1.5">
                <input
                  type="text"
                  value={tagsDraft}
                  onChange={(e) => setTagsDraft(e.target.value)}
                  placeholder="Tags (comma-separated, e.g. faith, revelation, study)"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2 text-xs font-medium focus:outline-none focus:border-[var(--accent-gold)]"
                />
                <div className="flex flex-wrap gap-1">
                  {SUGGESTED_SPIRITUAL_TAGS.map((tag) => {
                    const active = tagsDraft.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleEditorTag(tag)}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-all ${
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

              {/* Note Body Textarea */}
              <textarea
                value={bodyDraft}
                onChange={(e) => setBodyDraft(e.target.value)}
                rows={12}
                placeholder="Write your study notes, insights, or dictated revelations here..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 text-sm font-reading-serif leading-relaxed focus:outline-none focus:border-[var(--accent-gold)] text-[var(--text-primary)]"
              />
            </>
          ) : (
            <div className="h-72 flex flex-col items-center justify-center text-center text-xs text-[var(--text-muted)] space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[var(--accent-gold)]/15 text-[var(--accent-gold)] flex items-center justify-center">
                <Mic className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="font-serif font-bold text-base text-[var(--text-primary)]">
                  Voice Note & Study Sanctuary
                </p>
                <p className="max-w-xs text-[var(--text-secondary)]">
                  Select any note on the left or tap <strong>Record Voice Note</strong> to record spoken prayers and revelations with Google AI transcription.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Standalone Voice Note Recorder Modal */}
      <VoiceNoteRecorderModal
        isOpen={isVoiceRecorderOpen}
        onClose={() => setIsVoiceRecorderOpen(false)}
        onSaved={(newNote) => {
          void loadNotes();
          selectNoteForEdit(newNote);
        }}
      />
    </div>
  );
}
