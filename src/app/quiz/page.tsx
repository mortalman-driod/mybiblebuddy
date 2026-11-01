'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Award,
  Palette,
  BookOpen,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Sun,
  Clock,
  ChevronRight,
  Filter,
  Volume2,
  Share2,
  Calendar,
  HelpCircle,
  Trophy,
  ArrowRight,
  Loader2,
  Lightbulb,
} from 'lucide-react';
import {
  BIBLE_QUIZ_QUESTIONS,
  QUIZ_CATEGORIES,
  getDailyQuizQuestions,
  getRandomQuiz,
  calculateQuizRank,
  type QuizQuestion,
  type QuizCategory,
  type QuizDifficulty,
  type QuizRank,
} from '@/data/bible-quiz-data';
import { ScriptureCardModal } from '@/components/scripture-card-modal';
import { playChime } from '@/lib/sound-feedback';

interface UserQuizStats {
  totalQuizzesTaken: number;
  totalQuestionsAnswered: number;
  totalCorrect: number;
  dailyStreak: number;
  lastDailyCompletedDate: string;
}

const STATS_STORAGE_KEY = 'my_bible_buddy_quiz_stats_v1';

function loadStoredStats(): UserQuizStats {
  if (typeof window === 'undefined') {
    return {
      totalQuizzesTaken: 0,
      totalQuestionsAnswered: 0,
      totalCorrect: 0,
      dailyStreak: 0,
      lastDailyCompletedDate: '',
    };
  }
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return {
    totalQuizzesTaken: 0,
    totalQuestionsAnswered: 0,
    totalCorrect: 0,
    dailyStreak: 0,
    lastDailyCompletedDate: '',
  };
}

function saveStoredStats(stats: UserQuizStats): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // ignore
  }
}

export default function BibleQuizPage() {
  const [activeTab, setActiveTab] = useState<'daily' | 'categories' | 'ai' | 'stats'>('daily');

  // Quiz Game State
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [isQuizComplete, setIsQuizComplete] = useState(false);
  const [userAnswers, setUserAnswers] = useState<
    Array<{ question: QuizQuestion; selectedIndex: number; isCorrect: boolean }>
  >([]);

  // Category Mode Filters
  const [selectedCategory, setSelectedCategory] = useState<QuizCategory | 'All'>('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState<QuizDifficulty | 'All'>('All');
  const [questionCount, setQuestionCount] = useState<number>(5);

  // AI Generator Mode State
  const [aiTopic, setAiTopic] = useState('');
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Stats State
  const [stats, setStats] = useState<UserQuizStats>(loadStoredStats());

  // Flashcard Modal State
  const [flashcardData, setFlashcardData] = useState<{
    isOpen: boolean;
    verseText: string;
    reference: string;
    templateId?: string;
  }>({
    isOpen: false,
    verseText: '',
    reference: '',
  });

  const todayDateStr = useMemo(() => {
    return new Date().toISOString().split('T')[0];
  }, []);

  const isTodayCompleted = stats.lastDailyCompletedDate === todayDateStr;

  // Initialize Daily Quiz
  useEffect(() => {
    const dailyQs = getDailyQuizQuestions(todayDateStr);
    setQuizQuestions(dailyQs);
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setScore(0);
    setIsQuizComplete(false);
    setUserAnswers([]);
  }, [todayDateStr]);

  // Handle Starting a Category Quiz
  const handleStartCategoryQuiz = () => {
    const qs = getRandomQuiz(selectedCategory, selectedDifficulty, questionCount);
    setQuizQuestions(qs);
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setScore(0);
    setIsQuizComplete(false);
    setUserAnswers([]);
  };

  // Handle Starting Daily Challenge
  const handleStartDailyQuiz = () => {
    const dailyQs = getDailyQuizQuestions(todayDateStr);
    setQuizQuestions(dailyQs);
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setScore(0);
    setIsQuizComplete(false);
    setUserAnswers([]);
  };

  // Handle Answering a Question
  const handleSelectOption = (index: number) => {
    if (isAnswered) return;

    setSelectedOption(index);
    setIsAnswered(true);

    const currentQ = quizQuestions[currentIndex];
    const isCorrect = index === currentQ.correctAnswerIndex;

    if (isCorrect) {
      setScore((prev) => prev + 1);
      playChime('reply');
    } else {
      playChime('error');
    }

    setUserAnswers((prev) => [
      ...prev,
      {
        question: currentQ,
        selectedIndex: index,
        isCorrect,
      },
    ]);
  };

  // Handle Next Question or Finish
  const handleNextQuestion = () => {
    if (currentIndex + 1 < quizQuestions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
    } else {
      // Quiz finished
      setIsQuizComplete(true);
      playChime('sent');

      // Update statistics
      const finalScore = score + (selectedOption === quizQuestions[currentIndex]?.correctAnswerIndex ? 0 : 0);
      const isDaily = activeTab === 'daily';

      setStats((prev) => {
        let newStreak = prev.dailyStreak;
        if (isDaily && prev.lastDailyCompletedDate !== todayDateStr) {
          const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
          newStreak = prev.lastDailyCompletedDate === yesterday ? prev.dailyStreak + 1 : 1;
        }

        const updated: UserQuizStats = {
          totalQuizzesTaken: prev.totalQuizzesTaken + 1,
          totalQuestionsAnswered: prev.totalQuestionsAnswered + quizQuestions.length,
          totalCorrect: prev.totalCorrect + finalScore,
          dailyStreak: newStreak,
          lastDailyCompletedDate: isDaily ? todayDateStr : prev.lastDailyCompletedDate,
        };
        saveStoredStats(updated);
        return updated;
      });
    }
  };

  // AI Quiz Generator using Gemini 3.8 Flash
  const handleGenerateAiQuiz = async () => {
    const topic = aiTopic.trim();
    if (!topic || isGeneratingAi) return;

    setIsGeneratingAi(true);
    setAiError(null);

    try {
      const prompt = `You are a biblical scholar and educator. Generate exactly 5 challenging and faithful Bible multiple-choice questions on the topic: "${topic}".
Output ONLY a raw valid JSON array of objects without backticks or markdown, matching this exact schema:
[
  {
    "id": "ai-1",
    "category": "Gospels & Life of Jesus",
    "difficulty": "intermediate",
    "question": "What did Jesus say...?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswerIndex": 0,
    "explanation": "Biblical historical explanation...",
    "scriptureReference": "Book Chapter:Verse"
  }
]`;

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });

      if (!res.ok) throw new Error('Failed to generate quiz');

      const data = await res.json();
      const rawText = data.reply || data.text || '';
      const cleanJson = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
      const jsonMatch = cleanJson.match(/\[\s*\{[\s\S]*\}\s*\]/);
      const jsonToParse = jsonMatch ? jsonMatch[0] : cleanJson;

      const parsed: QuizQuestion[] = JSON.parse(jsonToParse);
      if (Array.isArray(parsed) && parsed.length > 0) {
        setQuizQuestions(parsed);
        setCurrentIndex(0);
        setSelectedOption(null);
        setIsAnswered(false);
        setScore(0);
        setIsQuizComplete(false);
        setUserAnswers([]);
      } else {
        throw new Error('Invalid format returned');
      }
    } catch (e) {
      console.error(e);
      setAiError('Could not generate AI quiz. Using offline questions for this topic instead.');
      const fallback = getRandomQuiz('All', 'All', 5);
      setQuizQuestions(fallback);
      setCurrentIndex(0);
      setSelectedOption(null);
      setIsAnswered(false);
      setScore(0);
      setIsQuizComplete(false);
      setUserAnswers([]);
    } finally {
      setIsGeneratingAi(false);
    }
  };

  // Open Scripture Flashcard Modal from Quiz Question
  const handleOpenFlashcard = (q: QuizQuestion) => {
    setFlashcardData({
      isOpen: true,
      verseText: `${q.question}\n\nAnswer: ${q.options[q.correctAnswerIndex]} — ${q.explanation}`,
      reference: q.scriptureReference,
      templateId: 'cobalt-quiz-11', // Bible Quiz template!
    });
  };

  // Current Question
  const currentQ = quizQuestions[currentIndex];
  const progressPercent = quizQuestions.length > 0 ? Math.round(((currentIndex + (isAnswered ? 1 : 0)) / quizQuestions.length) * 100) : 0;
  const finalRank: QuizRank = useMemo(() => {
    return calculateQuizRank(score, quizQuestions.length || 1);
  }, [score, quizQuestions.length]);

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Top Banner */}
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 sm:p-7 space-y-3 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                <Trophy className="w-4 h-4" />
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                Scripture Knowledge & Mastery
              </span>
              {stats.dailyStreak > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-500 border border-amber-500/30">
                  <Sun className="w-3.5 h-3.5" />
                  <span>{stats.dailyStreak} Days Active</span>
                </span>
              )}
            </div>
            <h1 className="font-serif font-bold text-2xl sm:text-3xl text-[var(--text-primary)]">
              Holy Bible Quiz Challenge
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              Daily Scripture challenges, book mastery, deep theological explanations, and flashcards.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/bible"
              className="touch-target px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all"
            >
              <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>Read Scripture</span>
            </Link>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 pt-2 overflow-x-auto scrollbar-none border-t border-[var(--border-subtle)]/50">
          {[
            { id: 'daily' as const, label: '📅 Daily Challenge', badge: isTodayCompleted ? 'Completed' : '5 Today' },
            { id: 'categories' as const, label: '📚 Category Mastery' },
            { id: 'ai' as const, label: 'Custom Study Quiz', badge: 'Study' },
            { id: 'stats' as const, label: '🏆 My Stats & Badges' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                if (tab.id === 'daily') handleStartDailyQuiz();
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                activeTab === tab.id
                  ? 'btn-sanctuary text-white shadow-xs'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/50'
              }`}
            >
              <span>{tab.label}</span>
              {tab.badge && (
                <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-white/20 text-current">
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: CATEGORY SELECTION CONTROLS (Shown when in 'categories' tab and not in mid-quiz) */}
      {activeTab === 'categories' && isQuizComplete && (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 space-y-4 shadow-sm animate-in fade-in">
          <h3 className="font-serif font-bold text-base text-[var(--text-primary)] flex items-center gap-2">
            <Filter className="w-4 h-4 text-[var(--accent-primary)]" />
            <span>Customize Your Quiz</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                Category
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value as QuizCategory | 'All')}
                className="w-full p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-bold text-[var(--text-primary)]"
              >
                <option value="All">All Categories (60+ Questions)</option>
                {QUIZ_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                Difficulty
              </label>
              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value as QuizDifficulty | 'All')}
                className="w-full p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-bold text-[var(--text-primary)]"
              >
                <option value="All">All Levels</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced / Scholar</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                Question Count
              </label>
              <select
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="w-full p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-bold text-[var(--text-primary)]"
              >
                <option value={5}>5 Questions</option>
                <option value={10}>10 Questions</option>
                <option value={15}>15 Questions</option>
              </select>
            </div>
          </div>

          <button
            onClick={handleStartCategoryQuiz}
            className="w-full py-3 rounded-xl btn-sanctuary-gold text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs active:scale-95 transition-all"
          >
            <span>Start Category Quiz</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TAB 2: CUSTOM STUDY GENERATOR */}
      {activeTab === 'ai' && (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 space-y-4 shadow-sm animate-in fade-in">
          <div className="space-y-1">
            <h3 className="font-serif font-bold text-lg text-[var(--text-primary)] flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-[var(--accent-primary)]" />
              <span>Custom Scripture Study Quiz</span>
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Enter any biblical person, chapter, or doctrine to generate thoughtful reflection and study questions.
            </p>
          </div>

          <div className="space-y-3">
            <input
              type="text"
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              placeholder="e.g. Parables of Jesus, Book of Revelation, The Journey of Abraham, Elijah & Mount Carmel..."
              className="w-full p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-semibold text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              disabled={isGeneratingAi}
            />

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase">Try Topics:</span>
              {['The Beatitudes', 'Miracles of Elijah', 'Life of Apostle Paul', 'King David & Psalms'].map((t) => (
                <button
                  key={t}
                  onClick={() => setAiTopic(t)}
                  className="px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-[11px] text-[var(--text-secondary)]"
                >
                  {t}
                </button>
              ))}
            </div>

            {aiError && (
              <p className="text-xs text-rose-400 font-semibold">{aiError}</p>
            )}

            <button
              onClick={handleGenerateAiQuiz}
              disabled={!aiTopic.trim() || isGeneratingAi}
              className="w-full py-3 rounded-xl btn-sanctuary-gold text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs active:scale-95 transition-all disabled:opacity-50"
            >
              {isGeneratingAi ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Gemini is composing your biblical quiz...</span>
                </>
              ) : (
                <>
                  <BookOpen className="w-4 h-4" />
                  <span>Generate 5 Custom Questions</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: USER STATS & BADGES */}
      {activeTab === 'stats' && (
        <div className="space-y-4 animate-in fade-in">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-1 text-center">
              <p className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Quizzes Completed</p>
              <p className="text-2xl font-bold font-serif text-[var(--text-primary)]">{stats.totalQuizzesTaken}</p>
            </div>

            <div className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-1 text-center">
              <p className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Questions Answered</p>
              <p className="text-2xl font-bold font-serif text-[var(--text-primary)]">{stats.totalQuestionsAnswered}</p>
            </div>

            <div className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-1 text-center">
              <p className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Accuracy Rate</p>
              <p className="text-2xl font-bold font-serif text-emerald-400">
                {stats.totalQuestionsAnswered > 0
                  ? `${Math.round((stats.totalCorrect / stats.totalQuestionsAnswered) * 100)}%`
                  : '0%'}
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-1 text-center">
              <p className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Days Active</p>
              <p className="text-2xl font-bold font-serif text-amber-500 flex items-center justify-center gap-1.5">
                <Sun className="w-5 h-5" />
                <span>{stats.dailyStreak}</span>
              </p>
            </div>
          </div>

          {/* Badges Earned */}
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 space-y-3">
            <h3 className="font-serif font-bold text-base text-[var(--text-primary)]">
              Biblical Mastery Badges
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { title: 'First Steps in Faith', desc: 'Complete your first Bible quiz', unlocked: stats.totalQuizzesTaken >= 1 },
                { title: 'Word Disciple', desc: 'Answer 25 questions correctly', unlocked: stats.totalCorrect >= 25 },
                { title: 'Generals of Wisdom', desc: 'Maintain a 3-day daily streak', unlocked: stats.dailyStreak >= 3 },
              ].map((badge) => (
                <div
                  key={badge.title}
                  className={`p-3.5 rounded-xl border transition-all ${
                    badge.unlocked
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] opacity-50 bg-[var(--bg-secondary)]'
                  }`}
                >
                  <p className="text-xs font-bold">{badge.title}</p>
                  <p className="text-[10px] text-[var(--text-muted)]">{badge.desc}</p>
                  <span className="mt-2 inline-block text-[9px] font-bold uppercase">
                    {badge.unlocked ? '✅ Unlocked' : '🔒 Locked'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* QUIZ ARENA: QUESTION CARD & ANSWERS (Active when not complete) */}
      {!isQuizComplete && currentQ && (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 sm:p-7 shadow-xl space-y-6 animate-in zoom-in-98">
          {/* Progress Header */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)]">
              <span className="flex items-center gap-1.5 text-[var(--accent-primary)]">
                <span className="px-2 py-0.5 rounded-md bg-[var(--accent-soft)]">
                  {currentQ.category}
                </span>
                <span className="capitalize text-[10px] text-[var(--text-secondary)]">
                  · {currentQ.difficulty}
                </span>
              </span>
              <span>
                Question {currentIndex + 1} of {quizQuestions.length}
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-2 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-hover)] transition-all duration-300 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Question Prompt */}
          <div className="space-y-2">
            <h2 className="font-serif font-bold text-lg sm:text-2xl text-[var(--text-primary)] leading-snug">
              {currentQ.question}
            </h2>
          </div>

          {/* Options Grid */}
          <div className="grid grid-cols-1 gap-2.5">
            {currentQ.options.map((option, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrectAnswer = idx === currentQ.correctAnswerIndex;

              let btnStyle = 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-[var(--text-primary)]';

              if (isAnswered) {
                if (isCorrectAnswer) {
                  btnStyle = 'border-emerald-500 bg-emerald-500/15 text-emerald-400 font-bold ring-2 ring-emerald-500/30';
                } else if (isSelected) {
                  btnStyle = 'border-rose-500 bg-rose-500/15 text-rose-400 font-bold';
                } else {
                  btnStyle = 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] opacity-50';
                }
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleSelectOption(idx)}
                  disabled={isAnswered}
                  className={`p-3.5 sm:p-4 rounded-2xl border text-start transition-all flex items-center justify-between gap-3 text-sm ${btnStyle}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-lg bg-black/20 flex items-center justify-center font-bold text-xs shrink-0">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span>{option}</span>
                  </div>

                  {isAnswered && isCorrectAnswer && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  )}
                  {isAnswered && isSelected && !isCorrectAnswer && (
                    <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Revelation & Explanation Box (Reveals once answered) */}
          {isAnswered && (
            <div className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] space-y-3 animate-in fade-in">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--accent-primary)] flex items-center gap-1.5">
                  <Lightbulb className="w-4 h-4" />
                  <span>Biblical Revelation:</span>
                </span>
                <span className="text-[11px] font-bold text-[var(--text-muted)]">
                  {currentQ.scriptureReference}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed font-serif">
                {currentQ.explanation}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]/40">
                <div className="flex items-center gap-2">
                  <Link
                    href={`/bible?search=${encodeURIComponent(currentQ.scriptureReference)}`}
                    className="text-[11px] font-bold text-[var(--accent-primary)] hover:underline flex items-center gap-1"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Read in Holy Bible</span>
                  </Link>

                  <button
                    onClick={() => handleOpenFlashcard(currentQ)}
                    className="text-[11px] font-bold text-[var(--accent-primary)] hover:underline flex items-center gap-1"
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>Create Scripture Card</span>
                  </button>
                </div>

                <button
                  onClick={handleNextQuestion}
                  className="px-4 py-2 rounded-xl btn-sanctuary-gold text-white text-xs font-bold flex items-center gap-1.5 shadow-xs active:scale-95 transition-all"
                >
                  <span>{currentIndex + 1 < quizQuestions.length ? 'Next Question' : 'View Results'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* QUIZ RESULTS SCORECARD (Shown when quiz is complete) */}
      {isQuizComplete && (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 sm:p-8 shadow-2xl space-y-6 text-center animate-in zoom-in-95">
          <div className="space-y-2">
            <span className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[var(--border-subtle)] shadow-inner mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </span>
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--accent-primary)]">
              {finalRank.badge}
            </p>
            <h2 className="font-serif font-bold text-2xl sm:text-3xl text-[var(--text-primary)]">
              {finalRank.title}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-md mx-auto">
              {finalRank.message}
            </p>
          </div>

          {/* Score Counter */}
          <div className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] max-w-xs mx-auto space-y-1">
            <p className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Your Score</p>
            <p className="text-3xl font-bold font-serif text-[var(--accent-primary)]">
              {score} / {quizQuestions.length}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              {Math.round((score / quizQuestions.length) * 100)}% Accuracy
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              onClick={() => {
                if (activeTab === 'daily') handleStartDailyQuiz();
                else handleStartCategoryQuiz();
              }}
              className="touch-target px-5 py-2.5 rounded-xl btn-sanctuary-gold text-white font-bold text-xs flex items-center gap-1.5 shadow-xs active:scale-95 transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Take Another Quiz</span>
            </button>

            <Link
              href="/bible"
              className="touch-target px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] font-bold text-xs text-[var(--text-primary)] flex items-center gap-1.5 shadow-sm"
            >
              <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>Read Scripture</span>
            </Link>

            <Link
              href="/chat"
              className="touch-target px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] font-bold text-xs text-[var(--text-primary)] flex items-center gap-1.5 shadow-sm"
            >
              <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>Reflect with Scripture Companion</span>
            </Link>
          </div>

          {/* Question Review Breakdown */}
          {userAnswers.length > 0 && (
            <div className="text-start space-y-3 pt-6 border-t border-[var(--border-subtle)]">
              <h3 className="font-serif font-bold text-sm text-[var(--text-primary)]">
                Review Your Answers:
              </h3>
              <div className="space-y-2.5">
                {userAnswers.map((ua, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                      ua.isCorrect
                        ? 'border-emerald-500/30 bg-emerald-500/5'
                        : 'border-rose-500/30 bg-rose-500/5'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span className="text-[var(--text-primary)]">
                        {idx + 1}. {ua.question.question}
                      </span>
                      <span className={ua.isCorrect ? 'text-emerald-400' : 'text-rose-400'}>
                        {ua.isCorrect ? 'Correct (+1)' : 'Incorrect (0)'}
                      </span>
                    </div>

                    <p className="text-[11px] text-[var(--text-secondary)]">
                      <span className="font-semibold">Correct Answer:</span> {ua.question.options[ua.question.correctAnswerIndex]}
                    </p>

                    <p className="text-[11px] text-[var(--text-muted)] italic">
                      {ua.question.explanation} ({ua.question.scriptureReference})
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Shareable Scripture Art Flashcard Modal */}
      {flashcardData.isOpen && (
        <ScriptureCardModal
          isOpen={flashcardData.isOpen}
          onClose={() => setFlashcardData((prev) => ({ ...prev, isOpen: false }))}
          verseText={flashcardData.verseText}
          reference={flashcardData.reference}
          translation="KJV"
          initialTemplateId={flashcardData.templateId}
        />
      )}
    </div>
  );
}
