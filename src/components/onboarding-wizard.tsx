'use client';

import React, { useState } from 'react';
import {
  UserCheck,
  HeartHandshake,
  MessageCircleHeart,
  CalendarCheck2,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Sun,
  Bell,
  BookOpen,
  Sparkles,
  Heart,
  Flame,
  Compass,
  Shield,
  ShieldCheck,
  Sprout,
  Check,
} from 'lucide-react';
import {
  db,
  type AgeGradeCode,
  type AiInteractionStyle,
  type BookCategory,
  type GoogleUserProfile,
  type TranslationCode,
  type UserOnboardingProfile,
} from '@/db/schema';
import {
  getLocalRegisteredUsers,
  persistActiveSession,
  saveLocalRegisteredUser,
} from '@/components/auth-screen';
import { BIBLE_TRANSLATIONS } from '@/modules/bible/bible-data';
import { PrivacyPolicyModal } from '@/components/privacy-policy-modal';

export const AGE_GRADE_OPTIONS: Array<{
  code: AgeGradeCode;
  label: string;
  desc: string;
}> = [
  {
    code: 'youth-13-19',
    label: 'Youth & Teen (13–19)',
    desc: 'Discovering identity in Christ, purity in modern culture, academic excellence & bold faith.',
  },
  {
    code: 'young-adult-20-29',
    label: 'Young Adult (20–29)',
    desc: 'Navigating calling, career, relationships, prayer fire & hearing God’s voice with clarity.',
  },
  {
    code: 'adult-30-49',
    label: 'Adult & Family Builder (30–49)',
    desc: 'Walking in wisdom, family priesthood, financial stewardship, peace & unshakable faith.',
  },
  {
    code: 'seasoned-50-plus',
    label: 'Seasoned Believer & Mentor (50+)',
    desc: 'Deepening intimacy with the Father, divine health, spiritual legacy & mentoring others.',
  },
];

export const SPIRITUAL_SEASON_OPTIONS: Array<{
  id: string;
  title: string;
  desc: string;
  badge: string;
  icon: typeof Flame;
}> = [
  {
    id: 'hunger-revival',
    title: 'Hunger for Revival & Intimacy',
    desc: 'Secret place fire & hearing God clearly',
    badge: 'Fire & Prayer',
    icon: Flame,
  },
  {
    id: 'guidance-crossroads',
    title: 'Divine Guidance & Crossroads',
    desc: 'Career, marriage, calling clarity',
    badge: 'Wisdom & Light',
    icon: Compass,
  },
  {
    id: 'restoration-healing',
    title: 'Restoration & Divine Healing',
    desc: 'Overcoming weariness, heartbreak, sickness',
    badge: 'Rest & Healing',
    icon: Heart,
  },
  {
    id: 'freedom-purity',
    title: 'Freedom & Breaking Habits',
    desc: 'Overcoming recurring mental battles & addiction',
    badge: 'Victory & Liberty',
    icon: Shield,
  },
  {
    id: 'bold-faith',
    title: 'Bold Faith & Mountain Moving',
    desc: 'Supernatural breakthrough & bold confessions',
    badge: 'Faith & Power',
    icon: Sparkles,
  },
];

export const COMPANION_DEMEANOR_OPTIONS: Array<{
  id: 'loving-confidant' | 'discipleship-mentor' | 'deep-teacher';
  title: string;
  badge: string;
  desc: string;
  styleCode: AiInteractionStyle;
}> = [
  {
    id: 'loving-confidant',
    title: 'Loving Confidant',
    badge: 'Warm & Friendly',
    desc: 'Like an empathetic, loving friend and prayer partner. Listens deeply and responds with warmth and emotional tenderness.',
    styleCode: 'warm-friend',
  },
  {
    id: 'discipleship-mentor',
    title: 'Discipleship Mentor',
    badge: 'Growth & Accountability',
    desc: 'Like a mature pastor or spiritual parent. Provides gentle accountability, practical action points, and faith encouragement.',
    styleCode: 'practical-coach',
  },
  {
    id: 'deep-teacher',
    title: 'Deep Scripture Teacher',
    badge: 'Theological Exegesis',
    desc: 'Rich verse-by-verse scriptural depth, original Greek/Hebrew nuances, and cross-references to the 159 Christian classics.',
    styleCode: 'word-teacher',
  },
];

export const SPIRITUAL_PURPOSE_OPTIONS: Array<{
  category: BookCategory;
  title: string;
  subtitle: string;
}> = [
  {
    category: 'holy-spirit',
    title: 'Intimacy with the Holy Spirit',
    subtitle: 'Fellowship, anointing, and daily sensitivity to the Spirit',
  },
  {
    category: 'faith',
    title: 'Mountain-Moving Faith & Victory',
    subtitle: 'Standing on God’s promises until breakthroughs manifest',
  },
  {
    category: 'hearing-from-god',
    title: 'Hearing from God & His Will',
    subtitle: 'Clear direction for career, family, and life decisions',
  },
  {
    category: 'healing',
    title: 'Divine Healing & Health',
    subtitle: 'Scriptural foundations for healing in spirit, soul & body',
  },
  {
    category: 'character-emotions',
    title: 'Mastering Emotions & Peace of Mind',
    subtitle: 'Overcoming anxiety, anger, fear, and negative thoughts',
  },
  {
    category: 'addiction',
    title: 'Freedom & Breaking Unwanted Habits',
    subtitle: 'Walking in self-control, deliverance, and liberty in Christ',
  },
  {
    category: 'discipleship',
    title: 'Spiritual Growth & Discipleship',
    subtitle: 'Building Christlike character, humility, and daily consistency',
  },
  {
    category: 'bible-commentary',
    title: 'Deep Bible Study & Revelation',
    subtitle: 'Understanding Scripture chapters, covenants, and characters',
  },
  {
    category: 'evangelism',
    title: 'Soul Winning & Kingdom Impact',
    subtitle: 'Sharing the Gospel with compassion, power, and boldness',
  },
  {
    category: 'gods-generals',
    title: 'Revival History & God’s Generals',
    subtitle: 'Learning from great faith pioneers and revivalists',
  },
];

interface OnboardingWizardProps {
  user: GoogleUserProfile;
  onComplete: (profile: UserOnboardingProfile) => void;
}

export function OnboardingWizard({ user, onComplete }: OnboardingWizardProps) {
  const existing = user.onboarding;
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);

  // Step 1: Identity, Calling & Companion Demeanor
  const [preferredName, setPreferredName] = useState(
    existing?.preferredName ?? user.name.split(' ')[0]
  );
  const [ageGrade, setAgeGrade] = useState<AgeGradeCode>(
    existing?.ageGrade ?? 'young-adult-20-29'
  );
  const [companionDemeanor, setCompanionDemeanor] = useState<
    'loving-confidant' | 'discipleship-mentor' | 'deep-teacher'
  >(existing?.companionDemeanor ?? 'loving-confidant');

  // Step 2: Spiritual Season & Heart Demands
  const [spiritualSeason, setSpiritualSeason] = useState(
    existing?.spiritualSeason ?? 'hunger-revival'
  );
  const [spiritualDemandsText, setSpiritualDemandsText] = useState(
    existing?.spiritualDemandsText ?? ''
  );

  // Step 3: Library Focus & Ongoing Follow-up Consent
  const [selectedPurposes, setSelectedPurposes] = useState<BookCategory[]>(
    existing?.spiritualPurposes ?? ['holy-spirit', 'faith', 'hearing-from-god']
  );
  const [followUpEnabled, setFollowUpEnabled] = useState(
    existing?.followUpEnabled ?? true
  );

  // Step 4: Daily Bible Habit & Translation
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState<number>(
    existing?.dailyHabitGoalMinutes ?? 20
  );
  const [preferredTime, setPreferredTime] = useState<string>(
    existing?.preferredReminderTime ?? '06:30'
  );
  const [preferredTranslation, setPreferredTranslation] =
    useState<TranslationCode>(existing?.preferredTranslation ?? 'KJV');
  const [saving, setSaving] = useState(false);

  const togglePurpose = (cat: BookCategory) => {
    setSelectedPurposes((prev) => {
      if (prev.includes(cat)) {
        return prev.length > 1 ? prev.filter((c) => c !== cat) : prev;
      }
      return [...prev, cat];
    });
  };

  const handleFinishOnboarding = async () => {
    setSaving(true);
    try {
      const ageObj =
        AGE_GRADE_OPTIONS.find((a) => a.code === ageGrade) ??
        AGE_GRADE_OPTIONS[1];

      const seasonObj =
        SPIRITUAL_SEASON_OPTIONS.find((s) => s.id === spiritualSeason) ??
        SPIRITUAL_SEASON_OPTIONS[0];

      const chosenDemeanor =
        COMPANION_DEMEANOR_OPTIONS.find((d) => d.id === companionDemeanor) ??
        COMPANION_DEMEANOR_OPTIONS[0];

      const profile: UserOnboardingProfile = {
        ageGrade,
        ageGradeLabel: ageObj.label,
        spiritualPurposes: selectedPurposes,
        spiritualDemandsText: spiritualDemandsText.trim(),
        aiInteractionStyle: chosenDemeanor.styleCode,
        dailyHabitGoalMinutes: dailyGoalMinutes,
        dailyGoalMinutes,
        preferredReminderTime: preferredTime,
        preferredTranslation,
        completedAt: Date.now(),
        // Deep Spiritual AI Calibration & Training Fields
        preferredName: preferredName.trim() || user.name.split(' ')[0],
        spiritualSeason,
        spiritualSeasonLabel: seasonObj.title,
        companionDemeanor,
        followUpEnabled,
        locked: true,
      };

      const todayStr = new Date().toISOString().slice(0, 10);
      const currentSettings = await db.settings.get('default');
      const existingHabit = currentSettings?.bibleHabit ?? {
        currentStreak: 1,
        longestStreak: 1,
        completedDates: [todayStr],
        totalChaptersRead: 1,
        lastCompletedDate: todayStr,
      };

      const updatedUser: GoogleUserProfile = {
        ...user,
        name: preferredName.trim() ? `${preferredName.trim()}` : user.name,
        onboarding: profile,
      };

      await db.settings
        .update('default', {
          hasCompletedOnboarding: true,
          onboardingProfile: profile,
          defaultTranslation: preferredTranslation,
          bibleHabit:
            existingHabit.completedDates.length === 0
              ? {
                  currentStreak: 1,
                  longestStreak: 1,
                  completedDates: [todayStr],
                  totalChaptersRead: 1,
                  lastCompletedDate: todayStr,
                }
              : existingHabit,
          googleUser: updatedUser,
          updatedAt: Date.now(),
          dirty: 1,
        })
        .catch(() => undefined);

      // Update user account in db.users & localStorage
      const localAcc = getLocalRegisteredUsers().find(
        (u) => u.email.toLowerCase() === user.email.toLowerCase()
      );
      if (localAcc) {
        const updatedAcc = {
          ...localAcc,
          name: preferredName.trim() || localAcc.name,
          onboarding: profile,
        };
        await db.users.put(updatedAcc).catch(() => undefined);
        saveLocalRegisteredUser(updatedAcc);
      }
      persistActiveSession(updatedUser);

      // Synchronize onboarding completion to Supabase
      try {
        await fetch('/api/auth/sync-profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: user.id,
            email: user.email,
            name: preferredName.trim() || user.name,
            ageGrade,
            dailyGoalMins: dailyGoalMinutes,
            preferredTranslation,
            spiritualFocus: selectedPurposes,
            mentoringStyle: chosenDemeanor.styleCode,
            hasCompletedOnboarding: true,
            spiritualSeason,
            spiritualSeasonLabel: seasonObj.title,
            spiritualDemandsText: spiritualDemandsText.trim(),
            companionDemeanor,
          }),
        });
      } catch (syncErr) {
        console.warn('Supabase onboarding sync warning:', syncErr);
      }

      // Also create/update a personalized daily Bible & Book habit alarm at their chosen time
      await db.alarms
        .put({
          id: 'alarm-onboarding-daily-habit',
          label: `Daily ${dailyGoalMinutes}-Min Bible & Book Habit`,
          timeOfDay: preferredTime,
          daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
          enabled: true,
          actionType: 'read-bible',
          soundId: 'morning-chime',
          updatedAt: Date.now(),
          dirty: 1,
        })
        .catch(() => undefined);

      onComplete(profile);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-center bg-[var(--bg-primary)] text-[var(--text-primary)] overflow-x-hidden p-4 sm:p-6">
      <div className="relative z-10 w-full max-w-3xl mx-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-6 shadow-md anim-modal-in">
        {/* Progress Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)]">
            <Sun className="w-4 h-4" />
            <span>
              Welcome, {preferredName || user.name.split(' ')[0]} · Spiritual Covenant Dedication
            </span>
          </div>
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono text-[10px]">
            🔒 Permanent AI Training Foundation (Locked after sign-up)
          </span>
        </div>

        {/* Step Progress Bar */}
        <div className="w-full h-1.5 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--accent-gold)] transition-all duration-300"
            style={{ width: `${(step / 4) * 100}%` }}
          />
        </div>

        {/* STEP 1: IDENTITY, CALLING & COMPANION DEMEANOR */}
        {step === 1 && (
          <div className="space-y-6 anim-parchment-glide">
            <div className="space-y-1">
              <h2 className="font-serif font-bold text-2xl sm:text-3xl flex items-center gap-2 text-[var(--text-primary)]">
                <UserCheck className="w-6 h-6 text-[var(--accent-gold)]" />
                <span>Your Name & Scripture Companion Demeanor</span>
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                Tell us how you would like Selah to address you, and choose the relational heart you want your companion to bring into your conversations.
              </p>
            </div>

            {/* Preferred Name Input */}
            <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-2">
              <label className="text-xs font-bold text-[var(--text-primary)] flex items-center justify-between">
                <span>How should your companion address you?</span>
                <span className="text-[10px] text-[var(--text-muted)] font-normal">
                  (e.g., Ezekiel, Brother John, Sister Grace)
                </span>
              </label>
              <input
                type="text"
                value={preferredName}
                onChange={(e) => setPreferredName(e.target.value)}
                placeholder="Your preferred name..."
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs font-bold focus:outline-none focus:border-[var(--accent-gold)] text-[var(--text-primary)] shadow-2xs"
              />
            </div>

            {/* Age Grade & Life Stage */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold text-[var(--accent-gold)] uppercase tracking-wider">
                Select Your Life Stage & Age Grade:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {AGE_GRADE_OPTIONS.map((opt) => {
                  const active = ageGrade === opt.code;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => setAgeGrade(opt.code)}
                      className={`p-3.5 rounded-xl border text-start transition-all space-y-1 ${
                        active
                          ? 'border-[var(--accent-gold)] bg-[var(--accent-soft)] shadow-2xs'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-gold)]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-[var(--text-primary)]">{opt.label}</span>
                        {active && (
                          <CheckCircle2 className="w-4 h-4 text-[var(--accent-gold)]" />
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                        {opt.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Companion Demeanor */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold text-[var(--accent-gold)] uppercase tracking-wider">
                How should your companion walk with you?
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {COMPANION_DEMEANOR_OPTIONS.map((opt) => {
                  const active = companionDemeanor === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCompanionDemeanor(opt.id)}
                      className={`p-3.5 rounded-xl border text-start transition-all space-y-1.5 flex flex-col justify-between ${
                        active
                          ? 'border-[var(--accent-gold)] bg-[var(--accent-soft)] shadow-2xs ring-1 ring-[var(--accent-gold)]/40'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-gold)]/50'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-bold text-xs text-[var(--text-primary)]">{opt.title}</span>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-500 border border-amber-500/25 shrink-0">
                            {opt.badge}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed pt-0.5">
                          {opt.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: SPIRITUAL SEASON & DIRECT AI TRAINING INTAKE */}
        {step === 2 && (
          <div className="space-y-6 anim-parchment-glide">
            <div className="space-y-1">
              <h2 className="font-serif font-bold text-2xl sm:text-3xl flex items-center gap-2 text-[var(--text-primary)]">
                <HeartHandshake className="w-6 h-6 text-[var(--accent-gold)]" />
                <span>Your Current Spiritual Season & Heart Demands</span>
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                This directly trains the AI model to understand the exact atmosphere of your life right now, so every scriptural counsel meets you right where you are.
              </p>
            </div>

            {/* Spiritual Season Options */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold text-[var(--accent-gold)] uppercase tracking-wider">
                Where is your heart before God right now?
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SPIRITUAL_SEASON_OPTIONS.map((item) => {
                  const active = spiritualSeason === item.id;
                  const IconComp = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSpiritualSeason(item.id)}
                      className={`p-3.5 rounded-xl border text-start transition-all space-y-1.5 ${
                        active
                          ? 'border-[var(--accent-gold)] bg-[var(--accent-soft)] shadow-2xs ring-1 ring-[var(--accent-gold)]/40'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-gold)]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-[var(--text-primary)] flex items-center gap-1.5">
                          <IconComp className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
                          <span>{item.title}</span>
                        </span>
                        {active && (
                          <CheckCircle2 className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                        {item.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Specific Heart Demands & Prayer Battles */}
            <div className="space-y-2 p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[var(--accent-gold)] uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Specific Heart Demands & Prayer Battles</span>
                </label>
                <span className="text-[10px] text-amber-500 font-bold px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/20">
                  AI Model Training Data (Permanent)
                </span>
              </div>
              <textarea
                value={spiritualDemandsText}
                onChange={(e) => setSpiritualDemandsText(e.target.value)}
                rows={3}
                placeholder="e.g. Seeking God for breakthrough in finances; praying for family restoration; battling recurring worry over health..."
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs font-medium focus:outline-none focus:border-[var(--accent-gold)] text-[var(--text-primary)] shadow-2xs leading-relaxed"
              />
              <p className="text-[11px] text-[var(--text-secondary)]">
                Scripture Companion uses these confidential prayer points to frame fellowship and offer specific scriptural promises. Not editable after sign-up.
              </p>
            </div>

            {/* Empathetic Check-ins & Conversational Memory */}
            <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-[var(--text-primary)] block">
                  Empathetic Check-ins & Conversational Memory
                </span>
                <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  Allows Scripture Companion to recall past conversations and warmly inquire how God is helping you with previous prayer burdens.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFollowUpEnabled(!followUpEnabled)}
                className={`touch-target px-4 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 ${
                  followUpEnabled
                    ? 'bg-emerald-500 text-white shadow-xs'
                    : 'bg-zinc-700 text-zinc-300'
                }`}
              >
                {followUpEnabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: LIBRARY STUDY FOCUS & ONGOING MEMORY CARE */}
        {step === 3 && (
          <div className="space-y-6 anim-parchment-glide">
            <div className="space-y-1">
              <h2 className="font-serif font-bold text-2xl sm:text-3xl flex items-center gap-2 text-[var(--text-primary)]">
                <MessageCircleHeart className="w-6 h-6 text-[var(--accent-gold)]" />
                <span>Study Library Focus & Ongoing Follow-up</span>
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                Choose the doctrinal and spiritual subjects you want to explore from the 157 classical treatises, and calibrate how the companion checks in on your growth.
              </p>
            </div>

            <div className="space-y-2.5">
              <label className="text-xs font-bold text-[var(--accent-gold)] uppercase tracking-wider">
                Select your primary areas of study & spiritual growth:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
                {SPIRITUAL_PURPOSE_OPTIONS.map((item) => {
                  const active = selectedPurposes.includes(item.category);
                  return (
                    <button
                      key={item.category}
                      type="button"
                      onClick={() => togglePurpose(item.category)}
                      className={`p-3 rounded-xl border text-start transition-all ${
                        active
                          ? 'border-[var(--accent-gold)] bg-[var(--accent-soft)] shadow-2xs'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-gold)]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-[var(--text-primary)]">{item.title}</span>
                        {active && (
                          <CheckCircle2 className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                        {item.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Emotional Memory & Follow-Up Check-in Toggle */}
            <div
              onClick={() => setFollowUpEnabled((f) => !f)}
              className={`p-4 rounded-xl border cursor-pointer transition-all flex items-start gap-3 ${
                followUpEnabled
                  ? 'border-[var(--accent-gold)] bg-[var(--accent-soft)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)]'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-md border flex items-center justify-center mt-0.5 shrink-0 ${
                  followUpEnabled
                    ? 'bg-[var(--accent-gold)] border-[var(--accent-gold)] text-white'
                    : 'border-[var(--border-strong)] bg-[var(--bg-elevated)]'
                }`}
              >
                {followUpEnabled && <Check className="w-3.5 h-3.5" />}
              </div>
              <div className="space-y-0.5 text-xs">
                <p className="font-bold text-[var(--text-primary)]">
                  Allow Selah to remember past conversations and follow up on your life
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  Your companion will warmly remember what you shared previously, celebrate your breakthroughs, and ask caring questions about how far you have improved.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: SACRED BIBLE RHYTHM & LIVING TRANSLATION */}
        {step === 4 && (
          <div className="space-y-6 anim-parchment-glide">
            <div className="space-y-1">
              <h2 className="font-serif font-bold text-2xl sm:text-3xl flex items-center gap-2 text-[var(--text-primary)]">
                <CalendarCheck2 className="w-6 h-6 text-[var(--accent-gold)]" />
                <span>Your Daily Bible Rhythm & Living Translation</span>
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                Anchor your walk with your primary translation for spiritual revelation and establish a steady devotional altar.
              </p>
            </div>

            {/* Daily Habit Minutes */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  mins: 15,
                  title: '15 Mins / Day',
                  desc: '1 Bible chapter + 1 short devotional seed daily',
                },
                {
                  mins: 20,
                  title: '20 Mins / Day',
                  desc: '1 Bible chapter + 1 classic book chapter daily',
                },
                {
                  mins: 40,
                  title: '40 Mins / Day',
                  desc: 'Deep Word study, book reading & secret place soaking',
                },
              ].map((goal) => {
                const active = dailyGoalMinutes === goal.mins;
                return (
                  <button
                    key={goal.mins}
                    type="button"
                    onClick={() => setDailyGoalMinutes(goal.mins)}
                    className={`p-4 rounded-xl border text-start transition-all space-y-1 ${
                      active
                        ? 'border-[var(--accent-gold)] bg-[var(--accent-soft)] shadow-2xs ring-1 ring-[var(--accent-gold)]/40'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs flex items-center gap-1.5 text-[var(--text-primary)]">
                        <Clock className="w-4 h-4 text-amber-500" />
                        {goal.title}
                      </span>
                      {active && (
                        <CheckCircle2 className="w-4 h-4 text-[var(--accent-gold)]" />
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {goal.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-2">
                <label className="text-xs font-bold flex items-center gap-1.5 text-[var(--text-primary)]">
                  <BookOpen className="w-4 h-4 text-[var(--accent-gold)]" />
                  <span>Primary Living Translation</span>
                </label>
                <select
                  value={preferredTranslation}
                  onChange={(e) =>
                    setPreferredTranslation(e.target.value as TranslationCode)
                  }
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-bold focus:outline-none focus:border-[var(--accent-gold)] text-[var(--text-primary)]"
                >
                  {BIBLE_TRANSLATIONS.map((t) => (
                    <option key={t.code} value={t.code}>
                      {t.code} — {t.name.split(' (')[0]} {t.badge ? `(${t.badge})` : ''}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-[var(--text-muted)]">
                  Selah will favor this translation when providing scripture advice.
                </p>
              </div>

              <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-2">
                <label className="text-xs font-bold flex items-center gap-1.5 text-[var(--text-primary)]">
                  <Bell className="w-4 h-4 text-[var(--accent-gold)]" />
                  <span>Daily Study Reminder Alarm</span>
                </label>
                <input
                  type="time"
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-bold focus:outline-none focus:border-[var(--accent-gold)] text-[var(--text-primary)]"
                />
                <p className="text-[10px] text-[var(--text-muted)]">
                  Gentle morning or evening chime to nurture your quiet time.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="flex items-center justify-between pt-4 border-t border-[var(--border-subtle)]">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
              className="touch-target px-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-medium flex items-center gap-1.5 hover:text-[var(--text-primary)] tactile-press transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4)}
              className="touch-target px-6 py-2.5 rounded-xl btn-sanctuary text-white text-xs font-bold flex items-center gap-2 shadow-xs tactile-press transition-transform active:scale-95"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleFinishOnboarding()}
              className="touch-target px-6 py-2.5 rounded-xl btn-sanctuary-gold text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-xs tactile-press transition-transform active:scale-95"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {saving
                  ? 'Calibrating Your Scripture Companion...'
                  : 'Complete & Enter Sanctuary'}
              </span>
            </button>
          )}
        </div>

        {/* Sacred Trust & Privacy Link */}
        <div className="text-center pt-2">
          <p className="text-[11px] text-[var(--text-muted)] flex flex-wrap items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Your spiritual data is holy and stored strictly on this device.</span>
            <button
              type="button"
              onClick={() => setIsPrivacyModalOpen(true)}
              className="font-bold text-[var(--accent-gold)] underline hover:opacity-80 transition-opacity ms-1"
            >
              Privacy Policy & Sacred Trust
            </button>
          </p>
        </div>
      </div>

      <PrivacyPolicyModal
        isOpen={isPrivacyModalOpen}
        onClose={() => setIsPrivacyModalOpen(false)}
      />
    </div>
  );
}
