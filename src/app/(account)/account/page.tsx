'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  User,
  CheckCircle2,
  Sun,
  BookOpen,
  Library,
  Bookmark,
  Clock,
  Shield,
  Save,
  LogOut,
  RefreshCw,
  Sliders,
  Heart,
  ChevronRight,
  Layers,
  FileText,
  Settings as SettingsIcon,
  Sparkles,
  MessageCircleHeart,
  Flame,
  Compass,
  Mail,
  Camera,
} from 'lucide-react';
import { EmailLoggerModal } from '@/components/email-logger-modal';
import {
  db,
  getOrCreateSettings,
  type GoogleUserProfile,
  type UserOnboardingProfile,
  type TranslationCode,
  type AgeGradeCode,
} from '@/db/schema';
import {
  AUTH_STORAGE_KEY,
  persistActiveSession,
  clearActiveSession,
} from '@/components/auth-screen';
import { BIBLE_TRANSLATIONS } from '@/modules/bible/bible-data';
import { BibleBuddyLogo } from '@/components/bible-buddy-logo';
import { supabase } from '@/lib/supabase';
import {
  SpiritualAvatarSeal,
  SPIRITUAL_AVATARS,
  type SpiritualAvatarId,
} from '@/components/spiritual-avatar-seal';

const AVATAR_OPTIONS = SPIRITUAL_AVATARS;

const AGE_GRADES = [
  { id: 'young-adult', label: 'Young Adult (18–29)' },
  { id: 'mid-adult', label: 'Mid-Adult & Family (30–49)' },
  { id: 'senior', label: 'Mature Saint & Senior (50+)' },
  { id: 'youth', label: 'Youth & Teen (13–17)' },
];

const SPIRITUAL_FOCUS_OPTIONS = [
  { id: 'holy-spirit', label: 'Walking with the Holy Spirit' },
  { id: 'faith', label: 'Unshakable Faith & Victory' },
  { id: 'hearing-voice', label: 'Hearing God’s Voice & Direction' },
  { id: 'healing', label: 'Divine Healing & Health' },
  { id: 'peace', label: 'Peace & Mastering Emotions' },
  { id: 'freedom', label: 'Freedom from Habits & Deliverance' },
  { id: 'leadership', label: 'Ministry Leadership & Calling' },
];

const MENTORING_STYLES = [
  {
    id: 'warm-pastoral',
    label: 'Warm & Encouraging',
    desc: 'Gentle, comforting guidance that lifts your spirit and nurtures faith.',
  },
  {
    id: 'theological',
    label: 'Deep Theological Exegesis',
    desc: 'Rich verse-by-verse scriptural depth, original Greek/Hebrew context, and doctrine.',
  },
  {
    id: 'bold-faith',
    label: 'Bold Faith & Confessions',
    desc: 'Faith-building declarations inspired by Smith Wigglesworth and the Generals of Faith.',
  },
  {
    id: 'practical-daily',
    label: 'Practical Daily Application',
    desc: 'Actionable steps and real-world wisdom you can live out today.',
  },
];

export default function PersonalizeAccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<GoogleUserProfile | null>(null);
  const [nameDraft, setNameDraft] = useState('');
  const [preferredName, setPreferredName] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('bible');
  const [ageGrade, setAgeGrade] = useState<AgeGradeCode>('young-adult');
  const [dailyGoalMins, setDailyGoalMins] = useState(15);
  const [preferredTranslation, setPreferredTranslation] = useState<TranslationCode>('KJV');
  const [mentoringStyle, setMentoringStyle] = useState('warm-pastoral');
  const [spiritualSeason, setSpiritualSeason] = useState('hunger-revival');
  const [companionDemeanor, setCompanionDemeanor] = useState<
    'loving-confidant' | 'discipleship-mentor' | 'deep-teacher'
  >('loving-confidant');
  const [lifeBurdensText, setLifeBurdensText] = useState('');
  const [followUpEnabled, setFollowUpEnabled] = useState(true);
  const [spiritualFocus, setSpiritualFocus] = useState<string[]>([
    'Walking with the Holy Spirit',
    'Unshakable Faith & Victory',
  ]);

  // Statistics
  const [stats, setStats] = useState({
    streak: 1,
    longestStreak: 1,
    chaptersRead: 1,
    notesCount: 0,
    booksOpened: 0,
  });

  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [isEmailLoggerOpen, setIsEmailLoggerOpen] = useState(false);

  useEffect(() => {
    void (async () => {
      // 1. Load active user
      let activeUser: GoogleUserProfile | null = null;
      if (typeof window !== 'undefined') {
        try {
          const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
          if (raw) activeUser = JSON.parse(raw) as GoogleUserProfile;
        } catch {
          // Ignore
        }
      }

      const s = await getOrCreateSettings();
      if (!activeUser && s.googleUser) {
        activeUser = s.googleUser;
      }

      if (activeUser) {
        setUser(activeUser);
        setNameDraft(activeUser.name || '');
        if (activeUser.picture && activeUser.picture.startsWith('emoji:')) {
          setSelectedAvatar(activeUser.picture.replace('emoji:', ''));
        }

        const ob = activeUser.onboarding || s.onboardingProfile;
        if (ob) {
          if (ob.preferredName) setPreferredName(ob.preferredName);
          if (ob.spiritualSeason) setSpiritualSeason(ob.spiritualSeason);
          if (ob.companionDemeanor) setCompanionDemeanor(ob.companionDemeanor);
          if (Array.isArray(ob.lifeBurdens)) {
            setLifeBurdensText(ob.lifeBurdens.join('\n'));
          } else if (ob.spiritualDemandsText) {
            setLifeBurdensText(ob.spiritualDemandsText);
          }
          if (typeof ob.followUpEnabled === 'boolean') {
            setFollowUpEnabled(ob.followUpEnabled);
          }
          if (ob.ageGrade) setAgeGrade(ob.ageGrade);
          const goal = ob.dailyGoalMinutes ?? ob.dailyHabitGoalMinutes;
          if (goal) setDailyGoalMins(goal);
          if (ob.preferredTranslation) {
            setPreferredTranslation(ob.preferredTranslation as TranslationCode);
          }
          if (ob.mentoringStyle) setMentoringStyle(ob.mentoringStyle);
          if (Array.isArray(ob.spiritualFocus) && ob.spiritualFocus.length > 0) {
            setSpiritualFocus(ob.spiritualFocus);
          }
        }
      }

      // 2. Load spiritual growth stats & active chapter count
      const [notesTotal, progressList, settingsRec, allReadCount] = await Promise.all([
        db.notes.filter((n) => !n.deletedAt).count().catch(() => 0),
        db.progress.toArray().catch(() => []),
        getOrCreateSettings(),
        db.bibleChaptersRead.count().catch(() => 0),
      ]);

      const habit = settingsRec.bibleHabit || {
        currentStreak: 1,
        longestStreak: 1,
        totalChaptersRead: allReadCount || 1,
      };

      setStats({
        streak: habit.currentStreak || 1,
        longestStreak: habit.longestStreak || 1,
        chaptersRead: Math.max(allReadCount, habit.totalChaptersRead || 0),
        notesCount: notesTotal,
        booksOpened: progressList.filter((p) => p.kind === 'book').length,
      });
    })();
  }, []);

  const handleToggleFocus = (label: string) => {
    setSpiritualFocus((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
    );
  };

  const handleSaveAll = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!user) return;

    const trimmedName = nameDraft.trim() || user.name;
    const selectedAgeMeta = AGE_GRADES.find((a) => a.id === ageGrade) ?? AGE_GRADES[0];

    const burdensList = lifeBurdensText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const updatedOnboarding: UserOnboardingProfile = {
      preferredName: preferredName.trim() || trimmedName,
      spiritualSeason,
      spiritualSeasonLabel:
        spiritualSeason === 'hunger-revival'
          ? 'Hunger for Revival & Deeper Intimacy'
          : spiritualSeason === 'guidance-crossroads'
            ? 'Divine Guidance & Life Crossroads'
            : spiritualSeason === 'restoration-healing'
              ? 'Restoration, Peace & Divine Healing'
              : spiritualSeason === 'freedom-purity'
                ? 'Freedom, Purity & Breaking Habits'
                : 'Bold Faith, Breakthrough & Victory',
      companionDemeanor,
      lifeBurdens: burdensList,
      spiritualDemandsText: lifeBurdensText,
      followUpEnabled,
      ageGrade,
      ageGradeLabel: selectedAgeMeta.label,
      purpose: spiritualFocus[0] || 'Spiritual Growth',
      purposeLabel: spiritualFocus.slice(0, 3).join(', '),
      dailyGoalMinutes: dailyGoalMins,
      dailyHabitGoalMinutes: dailyGoalMins,
      preferredTranslation,
      mentoringStyle,
      spiritualFocus,
    };

    const updatedUser: GoogleUserProfile = {
      ...user,
      name: trimmedName,
      picture: `emoji:${selectedAvatar}`,
      onboarding: updatedOnboarding,
    };

    setUser(updatedUser);
    persistActiveSession(updatedUser);

    await db.settings.update('default', {
      googleUser: updatedUser,
      onboardingProfile: updatedOnboarding,
      defaultTranslation: preferredTranslation,
      updatedAt: Date.now(),
      dirty: 1,
    });

    // Synchronize profile and onboarding preferences to Supabase
    try {
      await fetch('/api/auth/sync-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: user.id,
          name: trimmedName,
          email: user.email,
          avatar: `emoji:${selectedAvatar}`,
          ageGrade,
          dailyGoalMins,
          preferredTranslation,
          spiritualFocus,
          mentoringStyle,
        }),
      });
    } catch (e) {
      console.warn('Supabase profile sync warning:', e);
    }

    setSaveFeedback('Your personalized profile and preferences were saved successfully!');
    setTimeout(() => setSaveFeedback(null), 4000);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSelectedAvatar(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSignOut = async () => {
    if (typeof window !== 'undefined' && window.confirm('Sign out of My Bible Buddy?')) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Ignore
      }
      clearActiveSession();
      router.replace('/login');
    }
  };

  if (!user) {
    return (
      <div className="p-12 text-center space-y-4 max-w-lg mx-auto">
        <BibleBuddyLogo className="w-12 h-12 mx-auto opacity-80" />
        <h2 className="font-serif font-bold text-xl">Accessing Personalize Account...</h2>
        <p className="text-xs text-[var(--text-muted)]">
          Please wait while your personal spiritual preferences load.
        </p>
      </div>
    );
  }

  const currentAvatarMeta =
    AVATAR_OPTIONS.find((a) => a.id === selectedAvatar) ?? AVATAR_OPTIONS[0];

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in pb-16">
      {/* Header Banner */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl overflow-hidden flex items-center justify-center shrink-0 shadow-sm border border-amber-500/30">
              <SpiritualAvatarSeal id={selectedAvatar} name={nameDraft || user?.name || 'Beloved'} className="w-full h-full" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-serif font-bold text-2xl sm:text-3xl text-[var(--text-primary)]">
                  Personalize Account
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Verified
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Customize your identity, spiritual demands, daily reading targets, and scripture companion.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsEmailLoggerOpen(true)}
              className="touch-target px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-amber-500 text-xs font-bold flex items-center gap-1.5 transition-colors"
              title="View Outgoing Email Logger"
            >
              <Mail className="w-4 h-4 text-amber-500" />
              <span>Email Logs</span>
            </button>
            <Link
              href="/settings"
              className="touch-target px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-bold flex items-center gap-1.5 hover:border-[var(--accent-primary)] transition-colors"
            >
              <SettingsIcon className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>App Settings</span>
            </Link>
            <button
              onClick={handleSignOut}
              className="touch-target px-3.5 py-2 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-1.5 hover:bg-rose-500/20 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {saveFeedback && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>{saveFeedback}</span>
          </div>
        )}
      </div>

      {/* Grid: Personal Details & Avatar Picker */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Left Column: Personal Identity & Avatar */}
        <section className="md:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)]">
            <User className="w-4 h-4" />
            <span>Personal Identity</span>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Profile Photo & Spiritual Seal
                </label>
                <label className="text-[11px] font-bold text-amber-500 hover:text-amber-400 cursor-pointer flex items-center gap-1">
                  <Camera className="w-3.5 h-3.5" />
                  <span>Upload Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {selectedAvatar.startsWith('data:image/') && (
                <div className="mb-3 p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={selectedAvatar}
                      alt="Personal Photo"
                      className="w-10 h-10 rounded-full object-cover border border-amber-400"
                    />
                    <div className="text-xs">
                      <span className="font-bold text-[var(--text-primary)] block">Personal Photo Active</span>
                      <span className="text-[10px] text-[var(--text-secondary)]">Uploaded from your device</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedAvatar('monogram-gold')}
                    className="text-xs font-semibold text-rose-400 hover:text-rose-300"
                  >
                    Remove
                  </button>
                </div>
              )}

              <div className="space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-gold)] block">
                  Classical Monograms (Initial &ldquo;{(nameDraft || user?.name || 'B').trim()[0]?.toUpperCase()}&rdquo;)
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {SPIRITUAL_AVATARS.filter((a) => a.category === 'monogram').map((av) => {
                    const active = selectedAvatar === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => setSelectedAvatar(av.id)}
                        className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-all text-center ${
                          active
                            ? 'border-amber-500 bg-amber-500/15 ring-2 ring-amber-500/30 shadow-xs scale-102'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-amber-500/50'
                        }`}
                        title={av.meaning}
                      >
                        <SpiritualAvatarSeal id={av.id} name={nameDraft || user?.name || 'B'} className="w-8 h-8" />
                        <span className="text-[10px] font-bold text-[var(--text-primary)] truncate max-w-full">
                          {av.name.replace(' Monogram', '')}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block pt-1">
                  Historic Christian Heraldic Seals
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {SPIRITUAL_AVATARS.filter((a) => a.category === 'seal').map((av) => {
                    const active = selectedAvatar === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => setSelectedAvatar(av.id)}
                        className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-all text-center ${
                          active
                            ? 'border-amber-500 bg-amber-500/15 ring-2 ring-amber-500/30 shadow-xs scale-102'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-amber-500/50'
                        }`}
                        title={`${av.name} (${av.scripture})`}
                      >
                        <SpiritualAvatarSeal id={av.id} className="w-8 h-8" />
                        <span className="text-[10px] font-bold text-[var(--text-primary)] truncate max-w-full">
                          {av.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder="Enter your name"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-xs font-bold text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5 flex items-center justify-between">
                <span>Preferred Name / Spiritual Salutation</span>
                <span className="text-[10px] text-amber-500 font-semibold">Used by Scripture Companion</span>
              </label>
              <input
                type="text"
                value={preferredName}
                onChange={(e) => setPreferredName(e.target.value)}
                placeholder="e.g. Brother David, Sister Ruth, Pastor Ezekiel"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-xs font-bold text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
              <p className="text-[10px] text-[var(--text-muted)] mt-1">
                How you wish your AI companion to address you in fellowship.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                Email Address
              </label>
              <input
                type="text"
                disabled
                value={user.email}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-xs font-mono text-[var(--text-muted)] cursor-not-allowed opacity-80"
              />
              <p className="text-[10px] text-[var(--text-muted)] mt-1">
                Authenticated via {user.authProvider === 'email' ? 'Email & Password' : 'Google Identity'}.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                Age Grade & Life Stage
              </label>
              <select
                value={ageGrade}
                onChange={(e) => setAgeGrade(e.target.value as AgeGradeCode)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-xs font-bold text-[var(--text-primary)]"
              >
                {AGE_GRADES.map((ag) => (
                  <option key={ag.id} value={ag.id}>
                    {ag.label}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-[var(--text-muted)] mt-1">
                Shapes book recommendations and the tone of Scripture Companion.
              </p>
            </div>
          </div>
        </section>

        {/* Right Column: Spiritual Demands & Study Preferences */}
        <section className="md:col-span-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            <Heart className="w-4 h-4" />
            <span>Spiritual Demands & Focus Areas</span>
          </div>

          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Select the spiritual areas you are currently seeking God for. These are used to recommend tailored books from the library and customize your daily meditation scriptures.
          </p>

          <div className="flex flex-wrap gap-2">
            {SPIRITUAL_FOCUS_OPTIONS.map((f) => {
              const active = spiritualFocus.includes(f.label);
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => handleToggleFocus(f.label)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    active
                      ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]'
                  }`}
                >
                  <span>{f.label}</span>
                  {active && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[var(--border-subtle)] space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                  Daily Habit Target
                </label>
                <select
                  value={dailyGoalMins}
                  onChange={(e) => setDailyGoalMins(Number(e.target.value))}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-xs font-bold text-[var(--text-primary)]"
                >
                  <option value={5}>5 Minutes / Day (Quick Starter)</option>
                  <option value={15}>15 Minutes / Day (Steady Walk)</option>
                  <option value={30}>30 Minutes / Day (Deep Communion)</option>
                  <option value={60}>60 Minutes / Day (Intensive Study)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                  Preferred Translation
                </label>
                <select
                  value={preferredTranslation}
                  onChange={(e) => setPreferredTranslation(e.target.value as TranslationCode)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-xs font-bold text-[var(--text-primary)]"
                >
                  {BIBLE_TRANSLATIONS.map((t) => (
                    <option key={t.code} value={t.code}>
                      {t.code} — {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                Study & Mentoring Style
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {MENTORING_STYLES.map((ms) => {
                  const active = mentoringStyle === ms.id;
                  return (
                    <button
                      key={ms.id}
                      type="button"
                      onClick={() => setMentoringStyle(ms.id)}
                      className={`p-3 rounded-xl border text-start transition-all ${
                        active
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--border-primary)]'
                      }`}
                    >
                      <p className="text-xs font-bold text-[var(--text-primary)] flex items-center justify-between">
                        <span>{ms.label}</span>
                        {active && <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />}
                      </p>
                      <p className="text-[10px] text-[var(--text-secondary)] mt-1 leading-snug">
                        {ms.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Permanent Spiritual Covenant Foundation (Locked AI Training Data) */}
      <section className="rounded-2xl border-2 border-amber-500/40 bg-gradient-to-b from-[#1c1610] via-[var(--bg-elevated)] to-[var(--bg-elevated)] p-6 space-y-5 shadow-xs relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-amber-500/20">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif font-bold text-sm sm:text-base text-[var(--text-primary)]">
                  Spiritual Covenant Foundation
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1 font-mono">
                  <span>🔒 Dedicated · Permanent AI Training Data</span>
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                Established at sign-up dedication. To preserve authentic pastoral continuity, this covenant profile permanently trains Selah and is not editable.
              </p>
            </div>
          </div>
        </div>

        {/* Covenant Attributes Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-gold)]">
              Companion Demeanor
            </span>
            <p className="font-serif font-bold text-sm text-[var(--text-primary)]">
              {companionDemeanor === 'loving-confidant'
                ? 'Loving Confidant (Warm & Empathetic)'
                : companionDemeanor === 'discipleship-mentor'
                ? 'Discipleship Mentor (Growth & Accountability)'
                : 'Deep Scripture Teacher (Theological Exegesis)'}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
              {companionDemeanor === 'loving-confidant'
                ? 'Listens deeply and responds with tender, pastoral warmth and emotional care.'
                : companionDemeanor === 'discipleship-mentor'
                ? 'Provides gentle accountability, practical action points, and faith encouragement.'
                : 'Verse-by-verse scriptural depth, original Greek/Hebrew nuances, and classics references.'}
            </p>
          </div>

          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-gold)]">
              Current Spiritual Season
            </span>
            <p className="font-serif font-bold text-sm text-[var(--text-primary)]">
              {spiritualSeason === 'hunger-revival'
                ? 'Hunger for Revival & Deeper Intimacy'
                : spiritualSeason === 'guidance-crossroads'
                ? 'Divine Guidance & Life Crossroads'
                : spiritualSeason === 'restoration-healing'
                ? 'Restoration, Peace & Divine Healing'
                : spiritualSeason === 'freedom-purity'
                ? 'Freedom & Breaking Habits'
                : 'Bold Faith & Mountain Moving'}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
              Atmosphere guiding every scripture fellowship and prayer promise from Selah.
            </p>
          </div>
        </div>

        {/* Confidential Heart Demands Box */}
        <div className="p-4 rounded-xl border border-amber-500/20 bg-black/20 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400/90 flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 text-amber-400" />
              <span>Confidential Heart Demands & Prayer Points</span>
            </span>
            <span className="text-[10px] font-mono text-[var(--text-muted)]">Covenant Vault</span>
          </div>
          <p className="text-xs font-serif italic text-[var(--text-secondary)] leading-relaxed bg-[var(--bg-secondary)]/40 p-3 rounded-lg border border-[var(--border-subtle)]">
            {lifeBurdensText ? `“${lifeBurdensText}”` : '“Seeking intimacy with the Father, walking in daily obedience, and hearing God clearly through the Scriptures.”'}
          </p>
          <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] pt-1">
            <span className="flex items-center gap-1.5 text-emerald-500 font-semibold text-[11px]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Empathetic Conversational Memory Active</span>
            </span>
            <span className="text-[10px] italic">Protected by pastoral confidentiality</span>
          </div>
        </div>
      </section>

      {/* Spiritual Growth & Habit Statistics */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)]">
          <Sun className="w-4 h-4 text-amber-500" />
          <span>Your Spiritual Walk & Reading Stats</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
          <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-1">
            <span className="text-[10px] uppercase font-bold text-[var(--text-muted)]">Days in Word</span>
            <p className="font-serif font-bold text-2xl text-amber-500 flex items-center gap-1.5">
              <Sun className="w-5 h-5" />
              <span>{stats.streak} {stats.streak === 1 ? 'Day' : 'Days'}</span>
            </p>
          </div>

          <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-1">
            <span className="text-[10px] uppercase font-bold text-[var(--text-muted)]">Consecutive Days</span>
            <p className="font-serif font-bold text-2xl text-[var(--text-primary)]">
              {stats.longestStreak} {stats.longestStreak === 1 ? 'Day' : 'Days'}
            </p>
          </div>

          <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-1">
            <span className="text-[10px] uppercase font-bold text-[var(--text-muted)]">Chapters Read</span>
            <p className="font-serif font-bold text-2xl text-emerald-500 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4" />
              <span>{stats.chaptersRead}</span>
            </p>
          </div>

          <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-1">
            <span className="text-[10px] uppercase font-bold text-[var(--text-muted)]">Notes & Revelations</span>
            <p className="font-serif font-bold text-2xl text-[var(--accent-primary)] flex items-center gap-1.5">
              <FileText className="w-4 h-4" />
              <span>{stats.notesCount}</span>
            </p>
          </div>

          <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-1 col-span-2 sm:col-span-1">
            <span className="text-[10px] uppercase font-bold text-[var(--text-muted)]">Books Explored</span>
            <p className="font-serif font-bold text-2xl text-[var(--accent-hover)] flex items-center gap-1.5">
              <Library className="w-4 h-4" />
              <span>{stats.booksOpened} / 159</span>
            </p>
          </div>
        </div>
      </section>

      {/* Save Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Link
          href="/"
          className="touch-target px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-bold"
        >
          ← Return to Sanctuary Home
        </Link>

        <button
          onClick={() => void handleSaveAll()}
          className="touch-target px-6 py-2.5 rounded-xl btn-sanctuary-gold text-white text-xs font-bold flex items-center gap-2 shadow-xs active:scale-95 transition-all"
        >
          <Save className="w-4 h-4" />
          <span>Save Profile & Personal Preferences</span>
        </button>
      </div>

      {/* Outgoing Email Notification & Logger Modal */}
      <EmailLoggerModal
        isOpen={isEmailLoggerOpen}
        onClose={() => setIsEmailLoggerOpen(false)}
        userEmail={user?.email || 'believer@example.com'}
        userName={preferredName || user?.name || 'Beloved of God'}
      />
    </div>
  );
}
