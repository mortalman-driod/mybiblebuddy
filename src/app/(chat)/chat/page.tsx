'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Send,
  Volume2,
  BookOpen,
  Palette,
  Trash2,
  Loader2,
  History,
  Plus,
  X,
  Clock,
  ArrowRight,
  Copy,
  Check,
  Mic,
  StopCircle,
  Sparkles,
} from 'lucide-react';
import { ScriptureCardModal } from '@/components/scripture-card-modal';
import { db, type Book, type ChatMessage } from '@/db/schema';
import {
  ensureSeedLibraryIndexed,
} from '@/modules/library/catalog-159';
import {
  generatePersonalAiResponse,
  gatherUserReadingContext,
  type UserReadingContext,
} from '@/modules/ai-chat/selah-ai-engine';
import { useTts } from '@/lib/use-tts';
import { useSpeechRecognition } from '@/lib/use-speech-recognition';
import { playChime, primeSpeechAndAudio } from '@/lib/sound-feedback';
import { ScriptureCounselLogo } from '@/components/scripture-counsel-logo';

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

const CHAT_SESSIONS_KEY = 'my_bible_buddy_chat_sessions_v2';

function loadStoredSessions(): ChatSession[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CHAT_SESSIONS_KEY);
    return raw ? (JSON.parse(raw) as ChatSession[]) : [];
  } catch {
    return [];
  }
}

function persistStoredSessions(sessions: ChatSession[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CHAT_SESSIONS_KEY, JSON.stringify(sessions));
  } catch (e) {
    console.error('Failed to save chat sessions:', e);
  }
}

function buildPreviousConversationsSummary(
  allSessions: ChatSession[],
  currentSessionId: string | null
): string {
  const previous = allSessions.filter(
    (s) => s.id !== currentSessionId && s.messages.length > 1
  );
  if (previous.length === 0) return '';

  return previous
    .slice(0, 5)
    .map((s) => {
      const userQuestions = s.messages
        .filter((m) => m.role === 'user')
        .map((m) => `"${m.content.slice(0, 120)}"`)
        .join(', ');
      const assistantHighlights = s.messages
        .filter((m) => m.role === 'assistant')
        .map((m) => m.content.slice(0, 150))
        .slice(0, 2)
        .join(' ');
      return `[Conversation "${s.title}" (${new Date(s.updatedAt).toLocaleDateString()})]:
- Topics and questions user discussed: ${userQuestions || 'General fellowship'}
- Key comfort and counsel shared: ${assistantHighlights || 'Encouragement'}`;
    })
    .join('\n\n');
}

/**
 * Parses markdown links [label](url) and renders inline interactive links/pills
 * for books and scriptures directly in the chat message flow.
 */
function FormattedChatMessage({ content }: { content: string }) {
  const paragraphs = content.split(/\n\s*\n/);

  return (
    <div className="space-y-3 font-reading-serif text-sm sm:text-base leading-relaxed text-[var(--text-primary)]">
      {paragraphs.map((para, pIdx) => {
        const parts: React.ReactNode[] = [];
        const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
        let lastIndex = 0;
        let match: RegExpExecArray | null;

        while ((match = linkRegex.exec(para)) !== null) {
          if (match.index > lastIndex) {
            parts.push(para.slice(lastIndex, match.index));
          }
          const label = match[1];
          const href = match[2];

          if (href.startsWith('/read/')) {
            parts.push(
              <Link
                key={`link-${pIdx}-${match.index}`}
                href={href}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 mx-1 rounded-lg text-xs font-bold font-sans bg-[var(--accent-gold)]/15 hover:bg-[var(--accent-gold)]/25 text-[var(--accent-gold)] transition-colors align-middle border border-[var(--accent-gold)]/30"
              >
                <span>📖</span>
                <span className="underline decoration-dotted underline-offset-2">{label}</span>
              </Link>
            );
          } else if (href.startsWith('/bible')) {
            parts.push(
              <Link
                key={`link-${pIdx}-${match.index}`}
                href={href}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 mx-1 rounded-lg text-xs font-bold font-sans bg-[var(--accent-primary)]/15 hover:bg-[var(--accent-primary)]/25 text-[var(--accent-primary)] transition-colors align-middle border border-[var(--accent-primary)]/30"
              >
                <span>✝️</span>
                <span className="underline decoration-dotted underline-offset-2">{label}</span>
              </Link>
            );
          } else {
            parts.push(
              <a
                key={`link-${pIdx}-${match.index}`}
                href={href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[var(--accent-gold)] underline hover:opacity-80 font-sans text-xs font-bold mx-1"
              >
                <span>🔗</span>
                <span>{label}</span>
              </a>
            );
          }
          lastIndex = linkRegex.lastIndex;
        }

        if (lastIndex < para.length) {
          parts.push(para.slice(lastIndex));
        }

        return (
          <p key={pIdx} className="whitespace-pre-wrap">
            {parts}
          </p>
        );
      })}
    </div>
  );
}

export default function PersonalAiChatPage() {
  const tts = useTts();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [showResumePrompt, setShowResumePrompt] = useState(false);
  const [resumePromptSession, setResumePromptSession] = useState<ChatSession | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [books, setBooks] = useState<Book[]>([]);
  const [selectedBookId, setSelectedBookId] = useState<string>('');
  const [selectedChapterIdx, setSelectedChapterIdx] = useState<number>(0);
  const [readingCtx, setReadingCtx] = useState<UserReadingContext>({});
  const [copiedItemId, setCopiedItemId] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Live microphone speech-to-text dictation for chat input
  const speech = useSpeechRecognition({
    lang: 'en-NG',
    continuous: true,
    interimResults: true,
    onResult: (text, isFinal) => {
      if (isFinal) {
        setInput((prev) => {
          const sep = prev && !prev.endsWith(' ') ? ' ' : '';
          return `${prev}${sep}${text}`.trim();
        });
      }
    },
  });

  // Scripture Art & Flashcard Generator Modal State
  const [flashcardModal, setFlashcardModal] = useState<{
    isOpen: boolean;
    verseText: string;
    reference: string;
    translation: string;
    initialTemplateId?: string;
  }>({
    isOpen: false,
    verseText: '',
    reference: '',
    translation: 'NLT',
  });

  const parseScriptureFromMessage = (
    text: string
  ): { verse: string; reference: string } => {
    const refMatch = text.match(/\b([1-3]?\s?[A-Za-z]+)\s+(\d+):(\d+(?:-\d+)?)\b/);
    const quoteMatch = text.match(/["“]([^"”]{8,450})["”]/);

    if (quoteMatch) {
      return {
        verse: quoteMatch[1],
        reference: refMatch ? refMatch[0] : 'Scripture Reflection',
      };
    }
    if (refMatch) {
      return {
        verse: text.slice(0, 240).trim(),
        reference: refMatch[0],
      };
    }
    return {
      verse: text.slice(0, 220).trim(),
      reference: readingCtx.activeBookTitle
        ? `${readingCtx.activeBookTitle}`
        : 'Bible Buddy Reflection',
    };
  };

  const buildWelcomeMessage = (ctx: UserReadingContext): ChatMessage => {
    const firstName = ctx.userName?.split(' ')[0] || 'my friend';
    return {
      id: `welcome-${Date.now()}`,
      role: 'assistant',
      content: ctx.activeBookTitle
        ? `Hey ${firstName}! It is so wonderful to chat with you today. I see you have [${ctx.activeBookTitle} by ${ctx.activeBookAuthor || 'one of our classic authors'}](/read/${ctx.activeBookId || ''}) open right now. How is your heart doing today, and what has been on your mind?`
        : `Hey ${firstName}! It is so good to be here with you today. How is your heart feeling, and how has your week been with the Lord? I'm right here with you—tell me anything on your mind, whether it's a question, a scripture, or just something you need prayer and peace for.`,
      createdAt: Date.now(),
    };
  };

  // Initialize reading context, books, and chat sessions
  useEffect(() => {
    void (async () => {
      const allBooks = await ensureSeedLibraryIndexed();

      let urlBookId: string | undefined;
      let urlChIdx: number | undefined;
      let urlPrompt: string | undefined;

      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        urlBookId = params.get('bookId') ?? undefined;
        const chStr = params.get('chapterIndex');
        urlChIdx = chStr ? parseInt(chStr, 10) : undefined;
        urlPrompt = params.get('prompt') ?? undefined;
      }

      setBooks(allBooks);
      let activeReadingBookId = urlBookId;
      if (!activeReadingBookId && typeof window !== 'undefined') {
        try {
          activeReadingBookId =
            localStorage.getItem('selah_current_reading_book') || undefined;
        } catch {}
      }
      const initialBookId = activeReadingBookId || '';
      const initialChIdx = !isNaN(urlChIdx ?? NaN) ? (urlChIdx as number) : 0;

      setSelectedBookId(initialBookId);
      setSelectedChapterIdx(initialChIdx);

      const ctx = await gatherUserReadingContext(initialBookId, initialChIdx);
      setReadingCtx(ctx);

      const loadedSessions = loadStoredSessions();
      setSessions(loadedSessions);

      // Start fresh with a peaceful, uncluttered room by default
      setCurrentSessionId(null);
      const welcome = buildWelcomeMessage(ctx);
      setMessages([welcome]);

      // If user has previous conversations in history, offer a gentle option to continue or stay fresh
      if (loadedSessions.length > 0 && loadedSessions[0].messages.length > 1) {
        setResumePromptSession(loadedSessions[0]);
        setShowResumePrompt(true);
      }

      if (urlPrompt && urlPrompt.trim()) {
        setTimeout(() => {
          void handleSend(urlPrompt?.trim());
        }, 300);
      }
    })();
  }, []);

  const handleSend = async (overrideText?: string) => {
    const textToSend = (overrideText || input).trim();
    if (!textToSend || isThinking) return;

    setShowResumePrompt(false);
    primeSpeechAndAudio();
    playChime('tap');

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: textToSend,
      createdAt: Date.now(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setIsThinking(true);

    if (speech.isListening) {
      speech.stopListening();
    }

    setTimeout(() => {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);

    let activeSessionId = currentSessionId;
    let updatedSessions = [...sessions];

    if (!activeSessionId) {
      activeSessionId = `session-${Date.now()}`;
      setCurrentSessionId(activeSessionId);
      const generatedTitle =
        textToSend.length > 45
          ? textToSend.slice(0, 42).trim() + '...'
          : textToSend;

      const newSession: ChatSession = {
        id: activeSessionId,
        title: generatedTitle,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messages: nextMessages,
      };
      updatedSessions = [newSession, ...updatedSessions];
    } else {
      updatedSessions = updatedSessions.map((s) =>
        s.id === activeSessionId
          ? { ...s, messages: nextMessages, updatedAt: Date.now() }
          : s
      );
    }

    setSessions(updatedSessions);
    persistStoredSessions(updatedSessions);

    try {
      const pastSummary = buildPreviousConversationsSummary(sessions, activeSessionId);

      const generated = await generatePersonalAiResponse(
        textToSend,
        nextMessages,
        selectedBookId || undefined,
        selectedChapterIdx,
        pastSummary
      );

      const aiMsg: ChatMessage = {
        ...generated,
        id: `ai-${Date.now()}`,
        createdAt: Date.now(),
      };

      const finalMessages = [...nextMessages, aiMsg];
      setMessages(finalMessages);

      const savedWithAi = updatedSessions.map((s) =>
        s.id === activeSessionId
          ? { ...s, messages: finalMessages, updatedAt: Date.now() }
          : s
      );
      setSessions(savedWithAi);
      persistStoredSessions(savedWithAi);

      await db.chatMessages.bulkPut([userMsg, aiMsg]).catch(() => undefined);

      setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } finally {
      setIsThinking(false);
    }
  };

  const handleStartNewChat = () => {
    setCurrentSessionId(null);
    setShowResumePrompt(false);
    const welcome = buildWelcomeMessage(readingCtx);
    setMessages([welcome]);
    setIsHistoryOpen(false);
    setInput('');
  };

  const handleResumePreviousSession = () => {
    if (resumePromptSession) {
      setCurrentSessionId(resumePromptSession.id);
      setMessages(resumePromptSession.messages);
      setShowResumePrompt(false);
      playChime('tap');
    }
  };

  const handleDismissResumePrompt = () => {
    setShowResumePrompt(false);
    playChime('tap');
  };

  const handleSelectSession = (session: ChatSession) => {
    setCurrentSessionId(session.id);
    setMessages(session.messages);
    setIsHistoryOpen(false);
  };

  const handleDeleteSession = (
    sessionIdToDelete: string,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    const filtered = sessions.filter((s) => s.id !== sessionIdToDelete);
    setSessions(filtered);
    persistStoredSessions(filtered);

    if (currentSessionId === sessionIdToDelete) {
      handleStartNewChat();
    }
  };

  const handleClearAllHistory = () => {
    setSessions([]);
    persistStoredSessions([]);
    handleStartNewChat();
  };

  const handleBookFocusChange = async (newBookId: string) => {
    setSelectedBookId(newBookId);
    setSelectedChapterIdx(0);
    const ctx = await gatherUserReadingContext(newBookId, 0);
    setReadingCtx(ctx);
  };

  const handleCopyText = (id: string, text: string) => {
    if (typeof navigator !== 'undefined') {
      void navigator.clipboard.writeText(text);
      setCopiedItemId(id);
      playChime('tap');
      setTimeout(() => setCopiedItemId(null), 2500);
    }
  };

  const handleToggleDictation = () => {
    if (speech.isListening) {
      playChime('sent');
      speech.stopListening();
    } else {
      primeSpeechAndAudio();
      playChime('start');
      void speech.startListening('en-NG');
    }
  };

  const warmStarters = [
    {
      title: 'Finding Peace',
      prompt: 'How can I quiet my anxious thoughts and feel God’s peace today?',
    },
    {
      title: 'Overcoming Struggles',
      prompt: 'I am walking through a difficult situation right now. Can we talk and pray through it?',
    },
    {
      title: 'Growing in Faith',
      prompt: 'What scriptures and classic father teachings will build strong, mountain-moving faith in my spirit?',
    },
    {
      title: 'Book Recommendations',
      prompt: 'What classic Christian books in our library would you suggest for my spiritual growth?',
    },
  ];

  const formatSessionDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const today = new Date();
    if (date.toDateString() === today.toDateString()) {
      return `Today, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="relative space-y-5 max-w-3xl mx-auto pb-8">
      {/* SIDE PANEL DRAWER: CHAT HISTORY */}
      {isHistoryOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-start animate-fade-in"
          onClick={() => setIsHistoryOpen(false)}
        >
          <div
            className="w-full max-w-xs sm:max-w-sm h-full bg-[var(--bg-elevated)] border-e border-[var(--border-subtle)] p-5 flex flex-col justify-between shadow-2xl space-y-4 anim-drawer-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4 flex-1 min-h-0 flex flex-col">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-[var(--accent-gold)]" />
                  <h2 className="font-serif font-bold text-lg text-[var(--text-primary)]">
                    Past Conversations
                  </h2>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-gold)]/15 text-[var(--accent-gold)]">
                    {sessions.length}
                  </span>
                </div>
                <button
                  onClick={() => setIsHistoryOpen(false)}
                  aria-label="Close History Panel"
                  className="touch-target p-2 rounded-xl hover:bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <button
                onClick={handleStartNewChat}
                className="touch-target w-full py-2.5 px-4 rounded-xl btn-sanctuary-gold text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs active:scale-95 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Start New Conversation</span>
              </button>

              <div className="flex-1 overflow-y-auto space-y-2 pr-1 pt-1">
                {sessions.length === 0 ? (
                  <div className="py-12 text-center space-y-2 text-[var(--text-muted)]">
                    <History className="w-8 h-8 mx-auto opacity-40" />
                    <p className="text-xs font-serif">No past chats yet.</p>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      Your shared moments with Selah will appear here.
                    </p>
                  </div>
                ) : (
                  sessions.map((sess) => {
                    const isSelected = sess.id === currentSessionId;
                    return (
                      <div
                        key={sess.id}
                        onClick={() => handleSelectSession(sess)}
                        className={`p-3.5 rounded-xl border text-start transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                          isSelected
                            ? 'border-[var(--accent-gold)] bg-[var(--accent-gold)]/10 shadow-xs'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-gold)]/50'
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <p
                            className={`text-xs font-bold truncate ${
                              isSelected
                                ? 'text-[var(--accent-gold)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {sess.title}
                          </p>
                          <div className="flex items-center gap-2 text-[10px] text-[var(--text-muted)]">
                            <Clock className="w-3 h-3 shrink-0" />
                            <span>{formatSessionDate(sess.updatedAt)}</span>
                            <span>·</span>
                            <span>{sess.messages.length} messages</span>
                          </div>
                        </div>

                        <button
                          onClick={(e) => handleDeleteSession(sess.id, e)}
                          className="p-1.5 text-[var(--text-muted)] hover:text-rose-500 rounded-lg transition-colors"
                          title="Delete session"
                          aria-label="Delete session"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {sessions.length > 0 && (
              <div className="pt-3 border-t border-[var(--border-subtle)]">
                <button
                  onClick={handleClearAllHistory}
                  className="w-full py-2 px-3 text-[11px] font-bold text-rose-500 hover:bg-rose-500/10 rounded-xl transition-colors flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All Past Chats</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TOP HEADER: Clean, warm chat sanctuary */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3">
          <ScriptureCounselLogo className="w-11 h-11 rounded-2xl shadow-sm" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-serif font-bold text-lg sm:text-xl text-[var(--text-primary)]">
                Scripture Companion
              </h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-500">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Selah Online</span>
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Your spiritual friend • Walking with you in the Word, prayer, and revelation
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* History Drawer Button */}
          <button
            onClick={() => setIsHistoryOpen(true)}
            className="touch-target px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-gold)] text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
            title="Open past conversations"
          >
            <History className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
            <span>Past Chats</span>
            {sessions.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[var(--accent-gold)]/15 text-[var(--accent-gold)] font-bold">
                {sessions.length}
              </span>
            )}
          </button>

          {/* New Conversation Button */}
          <button
            onClick={handleStartNewChat}
            className="touch-target px-3.5 py-2 rounded-xl btn-sanctuary-gold text-white text-xs font-bold flex items-center gap-1.5 shadow-xs active:scale-95 transition-all"
            title="Start fresh conversation"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat</span>
          </button>
        </div>
      </div>

      {/* QUICK PRAYER & SCRIPTURE STARTER CHIPS */}
      {messages.length <= 1 && (
        <div className="pt-1 pb-1 anim-parchment-glide">
          <div className="flex flex-wrap items-center gap-2">
            {warmStarters.map((item) => (
              <button
                key={item.title}
                onClick={() => void handleSend(item.prompt)}
                disabled={isThinking}
                className="px-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-gold)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all flex items-center gap-1.5 shadow-2xs disabled:opacity-50 tactile-press"
              >
                <Sparkles className="w-3 h-3 text-[var(--accent-gold)]" />
                <span>{item.title}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* CHAT MESSAGES THREAD */}
      <div className="space-y-4 pt-2">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1`}
            >
              {isUser ? (
                /* USER MESSAGE BUBBLE */
                <div className="max-w-xl rounded-2xl rounded-tr-sm p-4 btn-sanctuary text-white shadow-xs anim-ink-settle">
                  <p className="font-reading-serif text-sm sm:text-base leading-relaxed whitespace-pre-wrap">
                    {msg.content}
                  </p>
                  <span className="text-[10px] opacity-75 font-mono block text-right mt-1.5">
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ) : (
                /* SELAH FRIEND MESSAGE CARD */
                <div className="w-full max-w-2xl rounded-2xl rounded-tl-sm border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 sm:p-6 shadow-xs space-y-3.5 anim-ink-settle">
                  {/* Top Bar */}
                  <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]/60 text-xs">
                    <div className="flex items-center gap-2">
                      <ScriptureCounselLogo className="w-7 h-7 rounded-xl shrink-0" />
                      <div>
                        <span className="font-bold text-[var(--text-primary)]">Selah</span>
                        <span className="text-[10px] text-[var(--text-muted)] ms-2">
                          {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleCopyText(`msg-${msg.id}`, msg.content)}
                        className="p-1.5 rounded-lg hover:bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] text-xs flex items-center gap-1 transition-colors tactile-press"
                        title="Copy message"
                      >
                        {copiedItemId === `msg-${msg.id}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span className="text-[10px] font-semibold hidden sm:inline">Copy</span>
                      </button>
                    </div>
                  </div>

                  {/* Formatted Message Body with Clean Inline Links */}
                  <FormattedChatMessage content={msg.content} />

                  {/* Subtle Action Row */}
                  <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-subtle)]/60 text-xs">
                    <button
                      onClick={() => {
                        primeSpeechAndAudio();
                        void tts.speakParagraphs({
                          title: 'Selah Reflection',
                          subtitle: 'Spiritual Friend',
                          sourceKind: 'dev',
                          sourceId: msg.id,
                          chapterIndex: 0,
                          paragraphs: [msg.content],
                        });
                      }}
                      className="touch-target px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-gold)] text-xs font-semibold flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all tactile-press"
                      title="Listen aloud with pastoral voice"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                      <span>Listen</span>
                    </button>

                    <button
                      onClick={() => {
                        const parsed = parseScriptureFromMessage(msg.content);
                        setFlashcardModal({
                          isOpen: true,
                          verseText: parsed.verse,
                          reference: parsed.reference,
                          translation: 'NLT',
                        });
                      }}
                      className="touch-target px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-gold)] text-xs font-semibold flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all tactile-press"
                      title="Create Scripture Art Card"
                    >
                      <Palette className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                      <span>Scripture Card</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {isThinking && (
          <div className="flex items-center gap-3 p-4 max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-xs anim-sanctuary-breathe anim-ink-settle">
            <ScriptureCounselLogo className="w-7 h-7 rounded-xl shrink-0" />
            <div className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)] font-medium">
              <div className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-gold)] anim-sanctuary-breathe" />
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-gold)] anim-sanctuary-breathe delay-150" />
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-gold)] anim-sanctuary-breathe delay-300" />
              </div>
              <span className="font-serif italic">Selah is writing from the heart...</span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* STICKY BOTTOM INPUT BAR */}
      <div className="sticky bottom-20 md:bottom-4 z-20 pt-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 shadow-lg flex items-center gap-2"
        >
          {/* Live speech dictation toggle */}
          <button
            type="button"
            onClick={handleToggleDictation}
            className={`shrink-0 p-2.5 rounded-xl transition-all ${
              speech.isListening
                ? 'bg-rose-600 text-white animate-pulse'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]'
            }`}
            title={speech.isListening ? 'Stop recording voice' : 'Speak message into chat'}
          >
            {speech.isListening ? (
              <StopCircle className="w-4 h-4" />
            ) : (
              <Mic className="w-4 h-4" />
            )}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              speech.isListening
                ? 'Listening to your voice... speak freely...'
                : 'Talk to Selah about anything on your heart, Scripture, or life...'
            }
            className="flex-1 min-w-0 bg-transparent border-0 px-2 py-2 text-xs sm:text-sm font-reading-serif focus:outline-none text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />

          <button
            type="submit"
            disabled={!input.trim() || isThinking}
            className="shrink-0 px-4 py-2.5 rounded-xl btn-sanctuary-gold text-white font-bold text-xs flex items-center gap-1.5 shadow-xs disabled:opacity-40 active:scale-95 transition-all"
            title="Send message"
          >
            <span>Send</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>

      {/* SCRIPTURE ART & FLASHCARD MODAL */}
      <ScriptureCardModal
        isOpen={flashcardModal.isOpen}
        onClose={() => setFlashcardModal((prev) => ({ ...prev, isOpen: false }))}
        verseText={flashcardModal.verseText}
        reference={flashcardModal.reference}
        translation={flashcardModal.translation}
      />
    </div>
  );
}
