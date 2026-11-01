'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Settings as SettingsIcon,
  User,
  Sun,
  Moon,
  Volume2,
  BookOpen,
  Bell,
  MessageCircleHeart,
  HardDrive,
  Download,
  Upload,
  ShieldCheck,
  CheckCircle2,
  Trash2,
  LogOut,
  ChevronRight,
  Eye,
  Type,
  Key,
  FileText,
  AlertCircle,
  Play,
  Square,
  RotateCcw,
  RefreshCw,
  Sparkles,
  Shield,
  Heart,
} from 'lucide-react';
import { replayAppOpeningAnimation } from '@/components/app-opening-animation';
import { PrivacyPolicyModal } from '@/components/privacy-policy-modal';
import {
  db,
  getOrCreateSettings,
  requestPersistentStorage,
  type Settings,
  type GoogleUserProfile,
  type TranslationCode,
  type UserOnboardingProfile,
} from '@/db/schema';
import {
  exportFullBackup,
  restoreFromBackup,
  getStorageDiagnostics,
  type SelahBackupPayload,
} from '@/db/backup';
import {
  AUTH_STORAGE_KEY,
  clearActiveSession,
  persistActiveSession,
} from '@/components/auth-screen';
import { BIBLE_TRANSLATIONS } from '@/modules/bible/bible-data';
import { useTts } from '@/lib/use-tts';
import {
  VOXCHRONOS_PERSONAS,
  VOXCHRONOS_ACCENTS,
  parseVoxChronosURI,
  buildVoxChronosURI,
  isVoxChronosVoice,
} from '@/engines/tts/voxchronos-voices';
import { getAlarmEngine } from '@/engines/alarms/alarm-engine';
import { generateAlarmIcsContent } from '@/engines/alarms/ics-generator';

type SettingsCategory =
  | 'account'
  | 'appearance'
  | 'audio'
  | 'bible'
  | 'notifications'
  | 'ai'
  | 'storage'
  | 'about';

export default function ComprehensiveSettingsPage() {
  const router = useRouter();
  const tts = useTts();

  const [activeCategory, setActiveCategory] = useState<SettingsCategory>('appearance');
  const [settings, setSettings] = useState<Settings | null>(null);
  const [user, setUser] = useState<GoogleUserProfile | null>(null);
  const [storageInfo, setStorageInfo] = useState({
    usageBytes: 0,
    quotaBytes: 0,
    persisted: false,
  });

  const [statusMsg, setStatusMsg] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  // Privacy Policy Modal
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);

  // AI Connection Test state
  const [isTestingAi, setIsTestingAi] = useState(false);

  // Notification state
  const [notifGranted, setNotifGranted] = useState(false);

  // Customizable User Personalization Details
  const [preferredNameDraft, setPreferredNameDraft] = useState('');
  const [companionDemeanorDraft, setCompanionDemeanorDraft] = useState<
    'loving-confidant' | 'discipleship-mentor' | 'deep-teacher'
  >('loving-confidant');
  const [spiritualSeasonDraft, setSpiritualSeasonDraft] = useState('hunger-revival');
  const [lifeBurdensDraft, setLifeBurdensDraft] = useState('');
  const [followUpDraft, setFollowUpDraft] = useState(true);

  useEffect(() => {
    void (async () => {
      const [s, diag] = await Promise.all([
        getOrCreateSettings(),
        getStorageDiagnostics(),
      ]);
      setSettings(s);
      setStorageInfo(diag);

      // Check active user
      if (typeof window !== 'undefined') {
        let activeUser: GoogleUserProfile | null = null;
        try {
          const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
          if (raw) {
            activeUser = JSON.parse(raw) as GoogleUserProfile;
            setUser(activeUser);
          } else if (s.googleUser) {
            activeUser = s.googleUser;
            setUser(s.googleUser);
          }
        } catch {
          // Ignore
        }

        const ob = activeUser?.onboarding || s.onboardingProfile;
        if (ob) {
          if (ob.preferredName) setPreferredNameDraft(ob.preferredName);
          if (ob.companionDemeanor) setCompanionDemeanorDraft(ob.companionDemeanor);
          if (ob.spiritualSeason) setSpiritualSeasonDraft(ob.spiritualSeason);
          if (Array.isArray(ob.lifeBurdens)) {
            setLifeBurdensDraft(ob.lifeBurdens.join('\n'));
          } else if (ob.spiritualDemandsText) {
            setLifeBurdensDraft(ob.spiritualDemandsText);
          }
          if (typeof ob.followUpEnabled === 'boolean') {
            setFollowUpDraft(ob.followUpEnabled);
          }
        }

        if ('Notification' in window) {
          setNotifGranted(Notification.permission === 'granted');
        }
      }
    })();
  }, []);

  const handleUpdateSetting = async <K extends keyof Settings>(
    key: K,
    value: Settings[K]
  ) => {
    if (!settings) return;
    const next = { ...settings, [key]: value, updatedAt: Date.now(), dirty: 1 as const };
    setSettings(next);
    await db.settings.put(next);

    if (key === 'theme' && typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', String(value));
    }

    notifySuccess('Setting updated successfully.');
  };

  const handleSavePersonalization = async () => {
    if (!user || !settings) return;

    const burdens = lifeBurdensDraft
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const updatedOnboarding: UserOnboardingProfile = {
      ...(user.onboarding || settings.onboardingProfile || {}),
      ageGrade: user.onboarding?.ageGrade || 'young-adult',
      ageGradeLabel: user.onboarding?.ageGradeLabel || 'Young Adult (18–29)',
      preferredName: preferredNameDraft.trim() || user.name,
      companionDemeanor: companionDemeanorDraft,
      spiritualSeason: spiritualSeasonDraft,
      spiritualSeasonLabel:
        spiritualSeasonDraft === 'hunger-revival'
          ? 'Hunger for Revival & Deeper Intimacy'
          : spiritualSeasonDraft === 'guidance-crossroads'
            ? 'Divine Guidance & Life Crossroads'
            : spiritualSeasonDraft === 'restoration-healing'
              ? 'Restoration, Peace & Divine Healing'
              : spiritualSeasonDraft === 'freedom-purity'
                ? 'Freedom, Purity & Breaking Habits'
                : 'Bold Faith, Breakthrough & Victory',
      lifeBurdens: burdens,
      spiritualDemandsText: lifeBurdensDraft,
      followUpEnabled: followUpDraft,
    };

    const updatedUser: GoogleUserProfile = {
      ...user,
      onboarding: updatedOnboarding,
    };

    setUser(updatedUser);
    persistActiveSession(updatedUser);

    await db.settings.update('default', {
      googleUser: updatedUser,
      onboardingProfile: updatedOnboarding,
      updatedAt: Date.now(),
      dirty: 1,
    });

    notifySuccess('Personalization details saved successfully!');
  };

  const notifySuccess = (text: string) => {
    setStatusMsg({ type: 'success', text });
    setTimeout(() => setStatusMsg(null), 3500);
  };

  const notifyError = (text: string) => {
    setStatusMsg({ type: 'error', text });
    setTimeout(() => setStatusMsg(null), 4500);
  };

  const handleTestAiConnection = async () => {
    setIsTestingAi(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'Hello! Please confirm connection.' }],
          userProfile: user?.onboarding,
        }),
      });
      if (res.ok) {
        notifySuccess('Scripture Companion connection active and ready!');
      } else {
        notifyError('Could not reach study service. Please verify network connection.');
      }
    } catch {
      notifyError('Failed to reach study service.');
    } finally {
      setIsTestingAi(false);
    }
  };

  const handleRequestNotifPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      notifyError('Notifications are not supported in this browser.');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      setNotifGranted(true);
      new Notification('My Bible Buddy Notifications Active', {
        body: 'You will receive your daily morning & evening devotional reminders!',
        icon: '/icons/icon-192.svg',
      });
      notifySuccess('Notification permission granted!');
    } else {
      setNotifGranted(false);
      notifyError('Notification permission was denied.');
    }
  };

  const handleExportBackup = async (includeBooks: boolean) => {
    try {
      const payload = await exportFullBackup(includeBooks);
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `my-bible-buddy-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notifySuccess('Full application backup exported successfully.');
    } catch {
      notifyError('Failed to generate application backup.');
    }
  };

  const handleExportNotesMarkdown = async () => {
    try {
      const notes = await db.notes.filter((n) => !n.deletedAt).toArray();
      const content = `# My Bible Buddy — Personal Study Notes & Spoken Revelations
Exported: ${new Date().toLocaleString()}
Total Notes: ${notes.length}

${notes
  .map(
    (n) => `## ${n.title}
*Date: ${new Date(n.createdAt).toLocaleDateString()}*
${n.tags && n.tags.length ? `*Tags: ${n.tags.join(', ')}*\n` : ''}
${n.body}

---`
  )
  .join('\n\n')}`;

      const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `my-bible-buddy-notes-${new Date().toISOString().slice(0, 10)}.md`;
      a.click();
      URL.revokeObjectURL(url);
      notifySuccess('Study notes exported to Markdown.');
    } catch {
      notifyError('Failed to export notes.');
    }
  };

  const handleExportIcsCalendar = async () => {
    try {
      const alarms = await db.alarms.toArray();
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://mybiblebuddy.vercel.app';
      const ics = generateAlarmIcsContent(alarms, origin);
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'my-bible-buddy-alarms.ics';
      a.click();
      URL.revokeObjectURL(url);
      notifySuccess('Study reminders exported to Phone Calendar.');
    } catch {
      notifyError('Failed to export calendar alarms.');
    }
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const payload = JSON.parse(await file.text()) as SelahBackupPayload;
      const summary = await restoreFromBackup(payload);
      notifySuccess(
        `Restored ${summary.booksRestored} books, ${summary.notesRestored} notes, and ${summary.alarmsRestored} alarms!`
      );
      const [s, diag] = await Promise.all([getOrCreateSettings(), getStorageDiagnostics()]);
      setSettings(s);
      setStorageInfo(diag);
    } catch {
      notifyError('Could not restore backup: invalid file format.');
    }
  };

  const handleClearChatHistory = () => {
    if (typeof window !== 'undefined' && window.confirm('Clear all saved chat conversations?')) {
      window.localStorage.removeItem('my_bible_buddy_chat_sessions_v2');
      notifySuccess('Chat conversations cleared.');
    }
  };

  const handleSignOut = () => {
    if (typeof window !== 'undefined' && window.confirm('Sign out of My Bible Buddy?')) {
      clearActiveSession();
      router.replace('/login');
    }
  };

  const usageMB = (storageInfo.usageBytes / (1024 * 1024)).toFixed(2);
  const quotaMB =
    storageInfo.quotaBytes > 0 ? (storageInfo.quotaBytes / (1024 * 1024)).toFixed(0) : 'Unlimited';

  const CATEGORIES = [
    { id: 'account' as const, label: 'Account & Identity', icon: User },
    { id: 'appearance' as const, label: 'Appearance & Theme', icon: Sun },
    { id: 'audio' as const, label: 'Audio & Narration (TTS)', icon: Volume2 },
    { id: 'bible' as const, label: 'Bible & Study Defaults', icon: BookOpen },
    { id: 'notifications' as const, label: 'Reminders & Notifications', icon: Bell },
    { id: 'ai' as const, label: 'Scripture Companion Preferences', icon: MessageCircleHeart },
    { id: 'storage' as const, label: 'Storage & Backup', icon: HardDrive },
    { id: 'about' as const, label: 'About & Information', icon: ShieldCheck },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in pb-16">
      {/* Header Banner */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-2 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl btn-sanctuary-gold flex items-center justify-center text-white shrink-0 shadow-xs">
              <SettingsIcon className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-serif font-bold text-2xl sm:text-3xl text-[var(--text-primary)]">
                Application Settings
              </h1>
              <p className="text-xs text-[var(--text-secondary)]">
                Manage appearance, narration voice, translation defaults, reminders, and offline storage.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPrivacyModalOpen(true)}
              className="touch-target px-3.5 py-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Privacy Policy</span>
            </button>

            <Link
              href="/account"
              className="touch-target px-4 py-2 rounded-xl btn-sanctuary-gold text-white text-xs font-bold flex items-center gap-1.5 shadow-xs"
            >
              <User className="w-3.5 h-3.5" />
              <span>Personalize Account →</span>
            </Link>
          </div>
        </div>

        {statusMsg && (
          <div
            className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 animate-in fade-in ${
              statusMsg.type === 'success'
                ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                : statusMsg.type === 'error'
                  ? 'bg-rose-500/15 border border-rose-500/30 text-rose-800 dark:text-rose-200'
                  : 'bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-200'
            }`}
          >
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}
      </div>

      {/* Main Settings Layout: Side Navigation Tabs + Content View */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Category Tab Bar */}
        <nav
          aria-label="Settings Categories"
          className="md:col-span-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 space-y-1 h-fit sticky top-6 shadow-xs"
        >
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`w-full text-start flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  active
                    ? 'btn-sanctuary text-white shadow-xs'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[var(--accent-primary)]'}`} />
                <span className="flex-1">{cat.label}</span>
                <ChevronRight className={`w-3.5 h-3.5 opacity-60 ${active ? 'translate-x-0.5' : ''}`} />
              </button>
            );
          })}
        </nav>

        {/* Category Details View */}
        <div className="md:col-span-8 space-y-6">
          {/* 1. Account & Identity */}
          {activeCategory === 'account' && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-5 shadow-xs animate-in fade-in">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
                <div>
                  <h2 className="font-serif font-bold text-xl text-[var(--text-primary)]">
                    Account & Identity
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Your personal sign-in identity and account security.
                  </p>
                </div>
                <Link
                  href="/account"
                  className="px-3 py-1.5 rounded-lg btn-sanctuary-gold text-white text-xs font-bold flex items-center gap-1 shadow-xs"
                >
                  Edit Profile
                </Link>
              </div>

              {user ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-full btn-sanctuary-gold flex items-center justify-center font-bold text-base text-white shrink-0 shadow-xs">
                      {user.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-1.5">
                        <span>{user.name}</span>
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      </p>
                      <p className="text-xs text-[var(--text-muted)] truncate">{user.email}</p>
                      <p className="text-[10px] text-[var(--text-secondary)] mt-0.5">
                        Signed in via {user.authProvider === 'email' ? 'Email & Password' : 'Google Authentication'}
                      </p>
                    </div>
                  </div>

                  {/* Permanent Spiritual Covenant Foundation (Locked AI Training Profile) */}
                  <div className="p-4 rounded-xl border-2 border-amber-500/30 bg-gradient-to-b from-[#1c1610] to-[var(--bg-secondary)] space-y-3">
                    <div className="flex flex-wrap items-center justify-between border-b border-amber-500/20 pb-2.5 gap-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5" />
                        <span>Spiritual Covenant Foundation</span>
                      </p>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono">
                        🔒 Locked · Permanent AI Training Data
                      </span>
                    </div>

                    <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                      To preserve authentic spiritual intimacy and uncompromised prayer continuity, your covenant calibration serves as the foundational training data for Scripture Companion (Selah) and remains permanent after sign-up.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      <div className="p-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-0.5">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--accent-gold)]">
                          Preferred Name / Calling
                        </span>
                        <p className="text-xs font-bold text-[var(--text-primary)]">
                          {preferredNameDraft || user.name}
                        </p>
                      </div>

                      <div className="p-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-0.5">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--accent-gold)]">
                          Companion Demeanor
                        </span>
                        <p className="text-xs font-bold text-[var(--text-primary)]">
                          {companionDemeanorDraft === 'loving-confidant'
                            ? 'Loving Confidant (Warm & Empathetic)'
                            : companionDemeanorDraft === 'discipleship-mentor'
                            ? 'Discipleship Mentor (Growth)'
                            : 'Deep Scripture Teacher (Exegesis)'}
                        </p>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-0.5">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--accent-gold)]">
                        Spiritual Season Atmosphere
                      </span>
                      <p className="text-xs font-bold text-[var(--text-primary)]">
                        {spiritualSeasonDraft === 'hunger-revival'
                          ? 'Hunger for Revival & Deeper Intimacy'
                          : spiritualSeasonDraft === 'guidance-crossroads'
                          ? 'Divine Guidance & Life Crossroads'
                          : spiritualSeasonDraft === 'restoration-healing'
                          ? 'Restoration, Peace & Divine Healing'
                          : spiritualSeasonDraft === 'freedom-purity'
                          ? 'Freedom & Breaking Habits'
                          : 'Bold Faith & Mountain Moving'}
                      </p>
                    </div>

                    <div className="p-2.5 rounded-lg border border-amber-500/20 bg-black/20 space-y-1">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-amber-400">
                        Confidential Prayer Points & Burdens
                      </span>
                      <p className="text-xs font-serif italic text-[var(--text-secondary)] leading-relaxed">
                        {lifeBurdensDraft ? `“${lifeBurdensDraft}”` : '“Seeking intimacy with the Father, walking in obedience, and hearing God clearly through the Scriptures.”'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Link
                      href="/account"
                      className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] transition-colors block text-xs"
                    >
                      <p className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                        <span>Personalize Account Tab</span>
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                        Customize age grade, spiritual focus areas, and study & mentoring style.
                      </p>
                    </Link>

                    <button
                      onClick={handleSignOut}
                      className="p-3.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-start text-xs transition-colors"
                    >
                      <p className="font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out of Account</span>
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                        Securely logs out of this device. Your offline notes are preserved.
                      </p>
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">No active user signed in.</p>
              )}
            </div>
          )}

          {/* 2. Appearance & Theme */}
          {activeCategory === 'appearance' && settings && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-5 shadow-xs animate-in fade-in">
              <div className="border-b border-[var(--border-subtle)] pb-4">
                <h2 className="font-serif font-bold text-xl text-[var(--text-primary)]">
                  Appearance & Display
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Personalize themes, reading typography, and sanctuary lighting.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                    Sanctuary Theme
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {[
                      { id: 'dark', label: 'Deep Night Sanctuary', icon: Moon, desc: 'Soft dark slate for night study' },
                      { id: 'sepia', label: 'Warm Parchment', icon: BookOpen, desc: 'Classical sepia for library comfort' },
                      { id: 'light', label: 'Daylight Clean', icon: Sun, desc: 'Crisp bright background for daylight' },
                    ].map((th) => {
                      const Icon = th.icon;
                      const active = settings.theme === th.id;
                      return (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => void handleUpdateSetting('theme', th.id as Settings['theme'])}
                          className={`p-3.5 rounded-xl border text-start transition-all ${
                            active
                              ? 'border-amber-500 bg-amber-500/15 ring-2 ring-amber-500/30'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--border-primary)]'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-xs text-[var(--text-primary)]">{th.label}</span>
                            <Icon className="w-4 h-4 text-amber-500" />
                          </div>
                          <p className="text-[10px] text-[var(--text-secondary)]">{th.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[var(--border-subtle)]">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                      Reading Font Family
                    </label>
                    <select
                      value={settings.fontFamily}
                      onChange={(e) => void handleUpdateSetting('fontFamily', e.target.value as Settings['fontFamily'])}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-xs font-bold text-[var(--text-primary)]"
                    >
                      <option value="serif">Literary Serif (Georgia / Classical Bookman)</option>
                      <option value="sans">Modern Sans-Serif (Inter / Clean)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                      Reading Font Scale
                    </label>
                    <select
                      value={settings.fontScale || 1.0}
                      onChange={(e) => void handleUpdateSetting('fontScale', parseFloat(e.target.value))}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-xs font-bold text-[var(--text-primary)]"
                    >
                      <option value={0.9}>90% (Compact)</option>
                      <option value={1.0}>100% (Standard Book Size)</option>
                      <option value={1.15}>115% (Comfortable Reading)</option>
                      <option value={1.3}>130% (Large Print)</option>
                    </select>
                  </div>
                </div>

                {/* Motion Opening Collision Animation Replay */}
                <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>Sanctuary Motion Opening Animation</span>
                    </h3>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      Experience the sacred collision motion animation where the Holy Scriptures and Holy Spirit lamp synthesize the Selah theme.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => replayAppOpeningAnimation()}
                    className="w-full p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-bold text-amber-500 dark:text-amber-300 flex items-center justify-between transition-all shadow-xs group"
                  >
                    <span className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-500 group-hover:rotate-12 transition-transform" />
                      <span>▶️ Play Sanctuary Collision Motion Animation</span>
                    </span>
                    <span className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold">Watch Full Sequence →</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 3. Audio & Narration */}
          {activeCategory === 'audio' && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-5 shadow-xs animate-in fade-in">
              <div className="border-b border-[var(--border-subtle)] pb-4">
                <h2 className="font-serif font-bold text-xl text-[var(--text-primary)]">
                  Audio & Narration (TTS)
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Choose narrator voices, playback speeds, and continuous audio reading.
                </p>
              </div>

              <div className="space-y-4">
                {/* Dedicated Mobile Male Voice Preference Toggle */}
                <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)] flex items-center gap-1.5">
                        <span>📱 Mobile Voice Gender Preference</span>
                      </h3>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        Eliminates unwanted female fallback on mobile phones (iOS Safari & Android Chrome) by strictly binding to verified masculine baritone voice models.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        tts.changeVoiceGender('male');
                        if (
                          tts.voiceURI === 'preset:hannah-teacher' ||
                          tts.voiceURI === 'preset:esther-soaking' ||
                          tts.voiceURI === 'preset:ngozi-nigerian-devotional' ||
                          tts.voiceURI.includes('af_') ||
                          tts.voiceURI.includes('bf_') ||
                          tts.voiceURI.includes('female')
                        ) {
                          tts.changeVoice('voxchronos:marcus-male-baritone:lagos-nigerian');
                        }
                        void handleUpdateSetting('voiceGender', 'male');
                      }}
                      className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                        tts.voiceGender === 'male'
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="text-base">🎙️ ♂️</span>
                      <span className="text-start">
                        <span className="block font-bold">Strict Male Only</span>
                        <span className="block text-[10px] font-normal opacity-75">Mobile Safe Baritone</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        tts.changeVoiceGender('female');
                        if (
                          tts.voiceURI === 'preset:caleb-pastor' ||
                          tts.voiceURI === 'preset:christopher-baritone' ||
                          tts.voiceURI === 'preset:emmanuel-nigerian-pastor' ||
                          tts.voiceURI.includes('am_') ||
                          tts.voiceURI.includes('bm_') ||
                          tts.voiceURI.includes('mms_') ||
                          tts.voiceURI.includes('male')
                        ) {
                          tts.changeVoice('voxchronos:elena-female-contralto:lagos-nigerian');
                        }
                        void handleUpdateSetting('voiceGender', 'female');
                      }}
                      className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                        tts.voiceGender === 'female'
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="text-base">🌸 ♀️</span>
                      <span className="text-start">
                        <span className="block font-bold">Female Voices</span>
                        <span className="block text-[10px] font-normal opacity-75">Gentle Devotional</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        tts.changeVoiceGender('system');
                        void handleUpdateSetting('voiceGender', 'system');
                      }}
                      className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                        tts.voiceGender === 'system'
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="text-base">🌐 ⚙️</span>
                      <span className="text-start">
                        <span className="block font-bold">All Voices</span>
                        <span className="block text-[10px] font-normal opacity-75">Device Neutral</span>
                      </span>
                    </button>
                  </div>
                </div>

                {/* Curated Spiritual Voices for Holy Scripture & Christian Classics */}
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)] flex items-center gap-1.5">
                        <span>🎙️ Scripture Companion & Reader Voices</span>
                      </h3>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        Reverent voices tuned for reading Holy Scripture, devotionals, and Christian classics with prayerful cadence.
                      </p>
                    </div>
                  </div>

                  {/* Filtered Voice Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {/* Sisters & Devotional Voices */}
                    {(tts.voiceGender === 'female' || tts.voiceGender === 'system') && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            tts.changeVoiceGender('female');
                            tts.changeVoice('hf:kokoro:af_heart');
                            void handleUpdateSetting('voiceGender', 'female');
                          }}
                          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-3 transition-all text-start ${
                            tts.voiceURI === 'hf:kokoro:af_heart'
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20 shadow-xs'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-xl bg-pink-500/15 flex items-center justify-center text-xl shrink-0">
                            🌸
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-xs text-[var(--text-primary)]">Sister Grace</span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-pink-500/10 text-pink-400 font-bold">🇺🇸 Soaking</span>
                            </div>
                            <span className="block text-[10px] font-normal opacity-75 truncate">Gentle Scripture Soaking & Peace</span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            tts.changeVoiceGender('female');
                            const activeAccentId = isVoxChronosVoice(tts.voiceURI)
                              ? parseVoxChronosURI(tts.voiceURI).accentId
                              : 'lagos-nigerian';
                            const target = buildVoxChronosURI('elena-female-contralto', activeAccentId);
                            tts.changeVoice(target);
                            void handleUpdateSetting('voiceGender', 'female');
                          }}
                          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-3 transition-all text-start ${
                            tts.voiceURI.includes('elena')
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20 shadow-xs'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center text-xl shrink-0">
                            🕊️
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-xs text-[var(--text-primary)]">Elena</span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 font-bold">🇳🇬 Contralto</span>
                            </div>
                            <span className="block text-[10px] font-normal opacity-75 truncate">Warm Contralto & Scripture Soaking</span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            tts.changeVoiceGender('female');
                            tts.changeVoice('hf:kokoro:af_bella');
                            void handleUpdateSetting('voiceGender', 'female');
                          }}
                          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-3 transition-all text-start ${
                            tts.voiceURI === 'hf:kokoro:af_bella'
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20 shadow-xs'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-xl bg-purple-500/15 flex items-center justify-center text-xl shrink-0">
                            🕊️
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-xs text-[var(--text-primary)]">Sister Bella</span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-purple-500/10 text-purple-400 font-bold">🇺🇸 Prayer</span>
                            </div>
                            <span className="block text-[10px] font-normal opacity-75 truncate">Peaceful Morning Prayer</span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            tts.changeVoiceGender('female');
                            tts.changeVoice('hf:kokoro:af_sarah');
                            void handleUpdateSetting('voiceGender', 'female');
                          }}
                          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-3 transition-all text-start ${
                            tts.voiceURI === 'hf:kokoro:af_sarah'
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20 shadow-xs'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center text-xl shrink-0">
                            🌿
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-xs text-[var(--text-primary)]">Sister Sarah</span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-bold">🇺🇸 Evening</span>
                            </div>
                            <span className="block text-[10px] font-normal opacity-75 truncate">Soft Contemplative Reflection</span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            tts.changeVoiceGender('female');
                            tts.changeVoice('hf:kokoro:bf_emma');
                            void handleUpdateSetting('voiceGender', 'female');
                          }}
                          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-3 transition-all text-start ${
                            tts.voiceURI === 'hf:kokoro:bf_emma'
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20 shadow-xs'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-xl bg-blue-500/15 flex items-center justify-center text-xl shrink-0">
                            ✨
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-xs text-[var(--text-primary)]">Sister Emma</span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 font-bold">🇬🇧 British</span>
                            </div>
                            <span className="block text-[10px] font-normal opacity-75 truncate">Warm British Devotional</span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            tts.changeVoiceGender('female');
                            tts.changeVoice('hf:kokoro:af_nicole');
                            void handleUpdateSetting('voiceGender', 'female');
                          }}
                          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-3 transition-all text-start ${
                            tts.voiceURI === 'hf:kokoro:af_nicole'
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20 shadow-xs'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center text-xl shrink-0">
                            🕯️
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-xs text-[var(--text-primary)]">Sister Nicole</span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 font-bold">🇺🇸 Secret Place</span>
                            </div>
                            <span className="block text-[10px] font-normal opacity-75 truncate">Whisper of Peace & Intimate Prayer</span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            tts.changeVoiceGender('female');
                            tts.changeVoice('hf:kokoro:af_sky');
                            void handleUpdateSetting('voiceGender', 'female');
                          }}
                          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-3 transition-all text-start ${
                            tts.voiceURI === 'hf:kokoro:af_sky'
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20 shadow-xs'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-xl bg-yellow-500/15 flex items-center justify-center text-xl shrink-0">
                            ☀️
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-xs text-[var(--text-primary)]">Sister Sky</span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-yellow-500/10 text-yellow-400 font-bold">🇺🇸 Morning</span>
                            </div>
                            <span className="block text-[10px] font-normal opacity-75 truncate">Bright Devotion & Morning Praise</span>
                          </div>
                        </button>
                      </>
                    )}

                    {/* Pastors & Brothers Voices */}
                    {(tts.voiceGender === 'male' || tts.voiceGender === 'system') && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            tts.changeVoiceGender('male');
                            const activeAccentId = isVoxChronosVoice(tts.voiceURI)
                              ? parseVoxChronosURI(tts.voiceURI).accentId
                              : 'lagos-nigerian';
                            const target = buildVoxChronosURI('marcus-male-baritone', activeAccentId);
                            tts.changeVoice(target);
                            void handleUpdateSetting('voiceGender', 'male');
                          }}
                          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-3 transition-all text-start ${
                            tts.voiceURI.includes('marcus')
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20 shadow-xs'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center text-xl shrink-0">
                            ✝️
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-xs text-[var(--text-primary)]">Marcus</span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 font-bold">🇳🇬 Baritone</span>
                            </div>
                            <span className="block text-[10px] font-normal opacity-75 truncate">Resonant Baritone · Holy Scripture</span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            tts.changeVoiceGender('male');
                            tts.changeVoice('preset:caleb-pastor');
                            void handleUpdateSetting('voiceGender', 'male');
                          }}
                          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-3 transition-all text-start ${
                            tts.voiceURI === 'preset:caleb-pastor'
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20 shadow-xs'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-xl bg-blue-500/15 flex items-center justify-center text-xl shrink-0">
                            🎙️
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-xs text-[var(--text-primary)]">Pastor Caleb</span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 font-bold">🇺🇸 Pastoral</span>
                            </div>
                            <span className="block text-[10px] font-normal opacity-75 truncate">Warm Pastoral Cadence & Devotion</span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            tts.changeVoiceGender('male');
                            tts.changeVoice('preset:christopher-baritone');
                            void handleUpdateSetting('voiceGender', 'male');
                          }}
                          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-3 transition-all text-start ${
                            tts.voiceURI === 'preset:christopher-baritone'
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20 shadow-xs'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-xl bg-indigo-500/15 flex items-center justify-center text-xl shrink-0">
                            ⚡
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-xs text-[var(--text-primary)]">Bro. Christopher</span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 font-bold">🇺🇸 Deep</span>
                            </div>
                            <span className="block text-[10px] font-normal opacity-75 truncate">Deep Scripture Baritone & Psalms</span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            tts.changeVoiceGender('male');
                            tts.changeVoice('hf:kokoro:am_adam');
                            void handleUpdateSetting('voiceGender', 'male');
                          }}
                          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-3 transition-all text-start ${
                            tts.voiceURI === 'hf:kokoro:am_adam'
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20 shadow-xs'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 flex items-center justify-center text-xl shrink-0">
                            📖
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-xs text-[var(--text-primary)]">Brother Adam</span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 font-bold">🇺🇸 Reverent</span>
                            </div>
                            <span className="block text-[10px] font-normal opacity-75 truncate">Warm Natural American Baritone</span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            tts.changeVoiceGender('male');
                            tts.changeVoice('hf:kokoro:am_michael');
                            void handleUpdateSetting('voiceGender', 'male');
                          }}
                          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-3 transition-all text-start ${
                            tts.voiceURI === 'hf:kokoro:am_michael'
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20 shadow-xs'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center text-xl shrink-0">
                            ✝️
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-xs text-[var(--text-primary)]">Pastor Michael</span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-bold">🇺🇸 Narrator</span>
                            </div>
                            <span className="block text-[10px] font-normal opacity-75 truncate">Reverent Scripture Narrator</span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            tts.changeVoiceGender('male');
                            tts.changeVoice('hf:kokoro:bm_george');
                            void handleUpdateSetting('voiceGender', 'male');
                          }}
                          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-3 transition-all text-start ${
                            tts.voiceURI === 'hf:kokoro:bm_george'
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20 shadow-xs'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-xl bg-violet-500/15 flex items-center justify-center text-xl shrink-0">
                            📜
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-xs text-[var(--text-primary)]">Elder George</span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-violet-500/10 text-violet-400 font-bold">🇬🇧 Cathedral</span>
                            </div>
                            <span className="block text-[10px] font-normal opacity-75 truncate">Classic British Cathedral Lector</span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            tts.changeVoiceGender('male');
                            tts.changeVoice('hf:mms:pcm');
                            void handleUpdateSetting('voiceGender', 'male');
                          }}
                          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-3 transition-all text-start ${
                            tts.voiceURI === 'hf:mms:pcm'
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20 shadow-xs'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center text-xl shrink-0">
                            🇳🇬
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-xs text-[var(--text-primary)]">Pastor Chidi</span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-bold">🇳🇬 Nigerian</span>
                            </div>
                            <span className="block text-[10px] font-normal opacity-75 truncate">Nigerian English Pastoral Cadence</span>
                          </div>
                        </button>
                      </>
                    )}
                  </div>

                  {/* Regional Cadence Modulation (for Marcus & Elena) */}
                  {isVoxChronosVoice(tts.voiceURI) && (
                    <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                          Regional Accent Cadence
                        </span>
                        <span className="text-[10px] text-[var(--accent-primary)] font-bold">
                          {parseVoxChronosURI(tts.voiceURI).accent.name}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {VOXCHRONOS_ACCENTS.map((accent) => {
                          const activePersonaId = parseVoxChronosURI(tts.voiceURI).personaId;
                          const targetURI = buildVoxChronosURI(activePersonaId, accent.id);
                          const isSelected = parseVoxChronosURI(tts.voiceURI).accentId === accent.id;

                          return (
                            <button
                              key={accent.id}
                              type="button"
                              onClick={() => {
                                tts.changeVoice(targetURI);
                              }}
                              className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition-all ${
                                isSelected
                                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              <span className="text-base">{accent.flagEmoji}</span>
                              <span className="text-start truncate">
                                <span className="block text-xs font-bold text-[var(--text-primary)] truncate">
                                  {accent.shortLabel}
                                </span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Active Companion Voice
                    </span>
                    <span className="font-bold text-sm text-[var(--text-primary)] truncate block mt-0.5">
                      {tts.voices.find((v) => v.voiceURI === tts.voiceURI)?.name || tts.voiceURI}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {tts.state === 'speaking' ? (
                      <button
                        type="button"
                        onClick={() => tts.stop()}
                        className="px-4 py-2 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold flex items-center gap-1.5 shadow-xs"
                      >
                        <Square className="w-3.5 h-3.5" />
                        <span>Stop Sample</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          void tts.speakParagraphs({
                            title: 'Scripture Sample',
                            subtitle: 'Holy Scripture Reading',
                            sourceKind: 'bible',
                            sourceId: 'sample',
                            chapterIndex: 1,
                            paragraphs: [
                              'The Lord is my shepherd; I shall not want. He maketh me to lie down in green pastures: he leadeth me beside the still waters. He restoreth my soul.',
                            ],
                          });
                        }}
                        className="px-4 py-2 rounded-xl btn-sanctuary text-white text-xs font-bold flex items-center gap-1.5 shadow-xs"
                        title="Listen to sample narration"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Sample Voice</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[var(--border-subtle)]">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                      Default Reading Speed
                    </label>
                    <select
                      value={tts.rate}
                      onChange={(e) => tts.changeRate(parseFloat(e.target.value))}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-xs font-bold text-[var(--text-primary)]"
                    >
                      <option value={0.75}>0.75x (Meditative & Slow)</option>
                      <option value={0.85}>0.85x (Gentle Pace)</option>
                      <option value={0.93}>0.93x (Contemplative Pastoral — Default)</option>
                      <option value={1.0}>1.0x (Standard Pace)</option>
                      <option value={1.15}>1.15x (Brisk Reading)</option>
                      <option value={1.3}>1.3x (Fast Study)</option>
                      <option value={1.5}>1.5x (Accelerated)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                      Continuous Chapter Auto-Advance
                    </label>
                    <div className="p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center justify-between">
                      <span className="text-xs font-bold text-[var(--text-primary)]">Auto-play next chapter</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-600">
                        Enabled
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4. Bible & Study Defaults */}
          {activeCategory === 'bible' && settings && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-5 shadow-xs animate-in fade-in">
              <div className="border-b border-[var(--border-subtle)] pb-4">
                <h2 className="font-serif font-bold text-xl text-[var(--text-primary)]">
                  Bible & Study Defaults
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Choose your primary translation for reading, narration, and study.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                  Default Primary Bible Translation
                </label>
                <select
                  value={settings.defaultTranslation}
                  onChange={(e) =>
                    void handleUpdateSetting(
                      'defaultTranslation',
                      e.target.value as Settings['defaultTranslation']
                    )
                  }
                  className="w-full sm:max-w-md rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-xs font-bold text-[var(--text-primary)]"
                >
                  {BIBLE_TRANSLATIONS.map((t) => (
                    <option key={t.code} value={t.code}>
                      {t.code} — {t.name}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-[var(--text-muted)] mt-1.5">
                  Complete offline editions stored locally in IndexedDB.
                </p>
              </div>
            </div>
          )}

          {/* 5. Reminders & Notifications */}
          {activeCategory === 'notifications' && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-5 shadow-xs animate-in fade-in">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
                <div>
                  <h2 className="font-serif font-bold text-xl text-[var(--text-primary)]">
                    Reminders & Daily Alarms
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Morning and evening devotional alerts and Bible habit streak prompts.
                  </p>
                </div>

                {!notifGranted && (
                  <button
                    onClick={handleRequestNotifPermission}
                    className="px-3.5 py-2 rounded-xl btn-sanctuary-gold text-white text-xs font-bold shadow-xs"
                  >
                    Enable Notifications
                  </button>
                )}
              </div>

              <div className="space-y-3.5">
                <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-[var(--text-primary)]">Morning Devotional Alert</p>
                    <p className="text-[11px] text-[var(--text-muted)]">Charles Spurgeon Morning Meditation & Scripture</p>
                  </div>
                  <span className="font-mono text-xs font-bold text-[var(--accent-gold)]">06:30 AM</span>
                </div>

                <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-[var(--text-primary)]">Daily Scripture Reading Alert</p>
                    <p className="text-[11px] text-[var(--text-muted)]">Daily reminder for your quiet time in the Word</p>
                  </div>
                  <span className="font-mono text-xs font-bold text-[var(--accent-gold)]">08:00 AM</span>
                </div>

                <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-[var(--text-primary)]">Evening Devotional Alert</p>
                    <p className="text-[11px] text-[var(--text-muted)]">Evening prayer burdens & sanctuary reflection</p>
                  </div>
                  <span className="font-mono text-xs font-bold text-[var(--accent-gold)]">09:00 PM</span>
                </div>

                <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap gap-2.5">
                  <button
                    onClick={handleExportIcsCalendar}
                    className="touch-target px-4 py-2 rounded-xl btn-sanctuary-secondary text-xs font-bold flex items-center gap-1.5 shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export Reminders to Calendar (.ics)</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 6. Scripture Companion Preferences */}
          {activeCategory === 'ai' && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-5 shadow-xs animate-in fade-in">
              <div className="border-b border-[var(--border-subtle)] pb-4">
                <h2 className="font-serif font-bold text-xl text-[var(--text-primary)]">
                  Scripture Companion Preferences
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Configure study insights connection and manage conversational history.
                </p>
              </div>

              <div className="space-y-4">
                <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-800 dark:text-emerald-200">
                  <p className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Built-In Study Insights Active</span>
                  </p>
                  <p className="text-[11px] mt-1 leading-relaxed">
                    My Bible Buddy features built-in cloud study assistance for Bible cross-referencing and insights. You do not need to configure an API key to reflect with Scripture Companion.
                  </p>
                </div>

                <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap gap-2.5">
                  <button
                    disabled={isTestingAi}
                    onClick={handleTestAiConnection}
                    className="touch-target px-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isTestingAi ? 'animate-spin' : ''}`} />
                    <span>{isTestingAi ? 'Testing Connection...' : 'Test Connection'}</span>
                  </button>

                  <button
                    onClick={handleClearChatHistory}
                    className="touch-target px-4 py-2 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-1.5 hover:bg-rose-500/20"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear Chat Conversations</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 7. Storage & Backup */}
          {activeCategory === 'storage' && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-5 shadow-xs animate-in fade-in">
              <div className="flex flex-wrap items-center justify-between border-b border-[var(--border-subtle)] pb-4 gap-2">
                <div>
                  <h2 className="font-serif font-bold text-xl text-[var(--text-primary)]">
                    Device Storage & Data Backup
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    All 159 Christian classics, Bible translations, voice notes, and highlights are stored locally.
                  </p>
                </div>

                <span className="px-3 py-1 rounded-full text-xs font-bold bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                  {usageMB} MB Used / {quotaMB} MB Quota
                </span>
              </div>

              <div className="space-y-4">
                <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[var(--text-primary)]">159 Complete Ministry Books</span>
                    <span className="font-bold text-emerald-500">100% Cached Offline</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[var(--bg-primary)] overflow-hidden">
                    <div className="w-full h-full bg-emerald-500 rounded-full" />
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Extracted full text from Watchman Nee, Kenneth Copeland, Kathryn Kuhlman, Oral Roberts, and more.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <button
                    onClick={() => void handleExportBackup(true)}
                    className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-start text-xs transition-colors"
                  >
                    <p className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                      <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      <span>Export Complete Backup (JSON)</span>
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                      Exports all notes, highlights, custom chapters, and alarms.
                    </p>
                  </button>

                  <button
                    onClick={handleExportNotesMarkdown}
                    className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-start text-xs transition-colors"
                  >
                    <p className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      <span>Export Study Notes (Markdown)</span>
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                      Readable .md file compatible with Obsidian, Notion, and Bear.
                    </p>
                  </button>
                </div>

                <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-3">
                  <label className="touch-target px-4 py-2 rounded-xl btn-sanctuary-secondary text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 shadow-xs">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Restore from Backup File</span>
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleRestoreFile}
                      className="hidden"
                    />
                  </label>

                  {!storageInfo.persisted && (
                    <button
                      onClick={async () => {
                        const granted = await requestPersistentStorage();
                        if (granted) {
                          notifySuccess('Persistent storage granted by browser!');
                        } else {
                          notifyError('Please install My Bible Buddy to your Home Screen to enable persistent storage.');
                        }
                      }}
                      className="touch-target px-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-bold"
                    >
                      Request Persistent Storage
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 8. About & Legal */}
          {activeCategory === 'about' && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-5 shadow-xs animate-in fade-in">
              <div className="border-b border-[var(--border-subtle)] pb-4">
                <h2 className="font-serif font-bold text-xl text-[var(--text-primary)]">
                  About My Bible Buddy
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Your daily spiritual companion, Holy Bible, 159 Christian classics, and devotionals.
                </p>
              </div>

              <div className="space-y-3.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-2">
                  <p className="font-bold text-sm text-[var(--text-primary)]">
                    My Bible Buddy · Version 1.2.0 (Build 2026.10)
                  </p>
                  <p className="text-[11px]">
                    Built as an offline-first Progressive Web Application with client-side IndexedDB storage, speech synthesis narration, voice note recording, and personalized spiritual mentorship.
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-1">
                  <p className="font-bold text-[var(--text-primary)]">Privacy Guarantee</p>
                  <p className="text-[11px]">
                    Your spoken revelations, notes, daily streaks, and reading history are stored 100% locally on your device. We do not sell or track your spiritual walk.
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 space-y-2">
                  <p className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    <span>Sacred Trust Covenant & Privacy Policy</span>
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    We maintain an inviolable covenant of privacy. Your prayers, audio recordings, study notes, and Scripture Companion fellowship remain 100% private and locally sovereign.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsPrivacyModalOpen(true)}
                      className="touch-target px-3.5 py-1.5 rounded-lg btn-sanctuary text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>View Sacred Covenant Modal</span>
                    </button>
                    <Link
                      href="/privacy"
                      className="touch-target px-3.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-gold)] text-xs font-bold text-[var(--accent-gold)] transition-colors flex items-center gap-1"
                    >
                      <span>Open Full Privacy Page →</span>
                    </Link>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-1">
                  <p className="font-bold text-[var(--text-primary)]">Ministry Dedication</p>
                  <p className="text-[11px]">
                    Dedicated to equipping the Body of Christ to walk with the Holy Spirit, live in unshakable faith, and build a consistent daily Bible reading habit.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <PrivacyPolicyModal
        isOpen={isPrivacyModalOpen}
        onClose={() => setIsPrivacyModalOpen(false)}
      />
    </div>
  );
}
