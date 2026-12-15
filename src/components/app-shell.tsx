'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BookOpen,
  Library,
  Headphones,
  Bell,
  Home,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Square,
  Download,
  Sun,
  Moon,
  X,
  Volume2,
  MessageCircleHeart,
  LogOut,
  CheckCircle2,
  UserCheck,
  FileText,
  Mic,
  Menu,
  Settings as SettingsIcon,
  ChevronRight,
  CalendarCheck,
  Search,
  BookMarked,
  Smartphone,
  Laptop,
  Disc3,
  Music,
  Timer,
} from 'lucide-react';
import { useMeditationPlayer } from '@/lib/use-meditation-player';
import {
  db,
  getOrCreateSettings,
  requestPersistentStorage,
  type GoogleUserProfile,
  type ReadingAlarm,
} from '@/db/schema';
import { ensureSeedLibraryIndexed } from '@/modules/library/catalog-159';
import { getAlarmEngine } from '@/engines/alarms/alarm-engine';
import { useTts } from '@/lib/use-tts';
import { formatSecondsToDisplay, parseDurationText } from '@/lib/duration-parser';
import {
  AuthScreen,
  AUTH_STORAGE_KEY,
  clearActiveSession,
  persistActiveSession,
  getActiveSession,
} from '@/components/auth-screen';
import { OnboardingWizard } from '@/components/onboarding-wizard';
import { BibleBuddyLogo } from '@/components/bible-buddy-logo';
import { supabase } from '@/lib/supabase';
import { GlobalMeditationAudio } from '@/components/global-meditation-audio';
import { OmniSearchModal } from '@/components/omni-search-modal';
import { AppOpeningAnimation } from '@/components/app-opening-animation';
import { SpiritualAvatarSeal } from '@/components/spiritual-avatar-seal';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const WALK_ITEMS = [
  { href: '/', label: 'Today', icon: Sun, badge: 'Daily' },
  { href: '/bible', label: 'Holy Bible', icon: BookOpen, badge: '6 Ver' },
  { href: '/library', label: 'Classics Library', icon: Library, badge: '157' },
  { href: '/notes', label: 'Journal & Notes', icon: FileText },
];

const TOOLS_ITEMS = [
  { href: '/devotional', label: 'Daily Devotional', icon: BookMarked, badge: '365' },
  { href: '/meditate', label: 'Sanctuary Meditations', icon: Headphones },
  { href: '/chat', label: 'Scripture Companion', icon: MessageCircleHeart },
  { href: '/bible/planner', label: 'Reading Planner', icon: CalendarCheck },
];

const PREF_ITEMS = [
  { href: '/account', label: 'Personalize Account', icon: UserCheck },
  { href: '/settings', label: 'App Settings & Storage', icon: SettingsIcon },
];

const MOBILE_BOTTOM_TABS = [
  { href: '/', label: 'Today', icon: Sun },
  { href: '/bible', label: 'Bible', icon: BookOpen },
  { href: '/library', label: 'Library', icon: Library },
  { href: '/notes', label: 'Journal', icon: FileText },
];

function formatAudioTime(seconds: number, forceHours = false): string {
  return formatSecondsToDisplay(seconds, forceHours);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const tts = useTts();
  const player = useMeditationPlayer();
  const currentMusicTrack = player.playlist[player.currentTrackIdx];
  const hasActiveMusic = !!currentMusicTrack && !player.isDismissed;
  const isMeditatePage = pathname.startsWith('/meditate');

  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showIosBanner, setShowIosBanner] = useState(false);
  const [swUpdateAvailable, setSwUpdateAvailable] = useState(false);
  const [ringingAlarm, setRingingAlarm] = useState<ReadingAlarm | null>(null);

  // Authentication Gate & Onboarding State
  const [authReady, setAuthReady] = useState(false);
  const [googleUser, setGoogleUser] = useState<GoogleUserProfile | null>(null);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isOmniSearchOpen, setIsOmniSearchOpen] = useState(false);
  const [showInstallHelpModal, setShowInstallHelpModal] = useState(false);

  // Global Ctrl+K / Cmd+K listener for Omni-Search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOmniSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    setIsDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    void (async () => {
      if (typeof window !== 'undefined' && 'caches' in window) {
        const keys = await caches.keys().catch(() => []);
        for (const k of keys) {
          if (
            k.endsWith('-v1') ||
            k.endsWith('-v2') ||
            k.endsWith('-v3') ||
            k.endsWith('-v4')
          ) {
            await caches.delete(k).catch(() => false);
          }
        }
      }

      // Check localStorage first for instant session restoration
      let activeUser: GoogleUserProfile | null = null;
      if (typeof window !== 'undefined') {
        try {
          const cachedUser = window.localStorage.getItem(AUTH_STORAGE_KEY);
          if (cachedUser) {
            activeUser = JSON.parse(cachedUser) as GoogleUserProfile;
          }
        } catch {
          // Ignore parse error
        }
      }

      const s = await getOrCreateSettings();
      const resolvedTheme: 'light' | 'dark' =
        s.theme === 'light' ? 'light' : 'dark';
      setTheme(resolvedTheme);
      document.documentElement.setAttribute('data-theme', resolvedTheme);

      // Check if URL contains auth code (PKCE) or tokens from email confirmation or Google redirect
      const isAuthRoute =
        typeof window !== 'undefined' &&
        window.location.pathname.startsWith('/auth/');

      if (typeof window !== 'undefined' && !isAuthRoute) {
        const url = new URL(window.location.href);
        const code = url.searchParams.get('code');
        const hash = window.location.hash;

        if (code) {
          try {
            const { data, error } = await supabase.auth.exchangeCodeForSession(code);
            if (!error && data.session?.user) {
              const u = data.session.user;
              const meta = u.user_metadata || {};
              const userName =
                (meta.full_name as string) ||
                (meta.name as string) ||
                u.email?.split('@')[0] ||
                'Friend';
              const picture =
                (meta.avatar_url as string) ||
                (meta.picture as string) ||
                undefined;

              activeUser = {
                id: u.id,
                name: userName,
                email: u.email || '',
                picture,
                authProvider: u.app_metadata?.provider === 'google' ? 'google' : 'email',
                onboarding: s.onboardingProfile ?? undefined,
                signedInAt: Date.now(),
              };
              persistActiveSession(activeUser);
              window.history.replaceState(null, '', window.location.pathname);
            }
          } catch (e) {
            console.warn('Code exchange notice:', e);
          }
        } else if (hash && (hash.includes('access_token=') || hash.includes('refresh_token='))) {
          for (let attempt = 0; attempt < 5; attempt++) {
            const { data: { session } } = await supabase.auth.getSession();
            if (session?.user) {
              const u = session.user;
              const meta = u.user_metadata || {};
              const userName =
                (meta.full_name as string) ||
                (meta.name as string) ||
                u.email?.split('@')[0] ||
                'Friend';
              const picture =
                (meta.avatar_url as string) ||
                (meta.picture as string) ||
                undefined;

              activeUser = {
                id: u.id,
                name: userName,
                email: u.email || '',
                picture,
                authProvider: u.app_metadata?.provider === 'google' ? 'google' : 'email',
                onboarding: s.onboardingProfile ?? undefined,
                signedInAt: Date.now(),
              };
              persistActiveSession(activeUser);
              window.history.replaceState(null, '', window.location.pathname);
              break;
            }
            await new Promise((r) => setTimeout(r, 200));
          }
        }
      }

      // Check Supabase session for live authenticated user if not already populated
      if (!activeUser && !isAuthRoute) {
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user) {
            const u = session.user;
            const meta = u.user_metadata || {};
            const userName =
              (meta.full_name as string) ||
              (meta.name as string) ||
              u.email?.split('@')[0] ||
              'Friend';
            const picture =
              (meta.avatar_url as string) ||
              (meta.picture as string) ||
              undefined;

            activeUser = {
              id: u.id,
              name: userName,
              email: u.email || '',
              picture,
              authProvider: u.app_metadata?.provider === 'google' ? 'google' : 'email',
              onboarding: s.onboardingProfile ?? undefined,
              signedInAt: Date.now(),
            };
          }
        } catch (authErr) {
          console.warn('Supabase auth session check notice:', authErr);
        }
      }

      if (!activeUser && s.googleUser) {
        activeUser = s.googleUser;
      }

      if (activeUser) {
        // Hydrate onboarding if saved in Settings for this specific user
        if (
          !activeUser.onboarding &&
          s.onboardingProfile &&
          s.googleUser?.id === activeUser.id &&
          s.hasCompletedOnboarding
        ) {
          activeUser = { ...activeUser, onboarding: s.onboardingProfile };
        }
        setGoogleUser(activeUser);
        persistActiveSession(activeUser);

        if (typeof window !== 'undefined' && (window.location.pathname === '/login' || window.location.pathname === '/signup')) {
          window.history.replaceState(null, '', '/');
        }
      }
      setAuthReady(true);

      await ensureSeedLibraryIndexed();
      await requestPersistentStorage();

      const alarmEngine = getAlarmEngine();
      await alarmEngine.ensureStarterAlarms();
      alarmEngine.startScheduler();
    })();

    const unsubAlarm = getAlarmEngine().onAlarmRing((alarm) => {
      setRingingAlarm(alarm);
    });

    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          void reg.update();
          reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing;
            if (!newWorker) return;
            newWorker.addEventListener('statechange', () => {
              if (
                newWorker.state === 'installed' &&
                navigator.serviceWorker.controller
              ) {
                setSwUpdateAvailable(true);
              }
            });
          });
        })
        .catch(() => undefined);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true;

    if (isIos && !isStandalone) {
      setShowIosBanner(true);
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (tts.state === 'idle') return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (tts.state === 'speaking') tts.pause();
        else if (tts.state === 'paused') tts.resume();
      } else if (e.code === 'ArrowRight') {
        tts.nextSentence();
      } else if (e.code === 'ArrowLeft') {
        tts.previousSentence();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    // Listen to Supabase Auth state changes
    const { data: authSub } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (typeof window !== 'undefined' && window.location.pathname.startsWith('/auth/')) {
        // Dedicated callback page will handle profile sync and session initialization
        return;
      }

      if (event === 'SIGNED_OUT') {
        setGoogleUser(null);
        clearActiveSession();
      } else if (event === 'SIGNED_IN' && session?.user) {
        const u = session.user;
        const meta = u.user_metadata || {};
        const userName =
          (meta.full_name as string) ||
          (meta.name as string) ||
          u.email?.split('@')[0] ||
          'Friend';
        const picture =
          (meta.avatar_url as string) ||
          (meta.picture as string) ||
          undefined;

        // Preserve existing onboarding if present for this user
        const currentActive = getActiveSession();
        const settings = await getOrCreateSettings();
        const resolvedOnboarding =
          currentActive?.id === u.id && currentActive.onboarding
            ? currentActive.onboarding
            : settings.googleUser?.id === u.id && settings.hasCompletedOnboarding
            ? settings.onboardingProfile
            : undefined;

        const liveProfile: GoogleUserProfile = {
          id: u.id,
          name: userName,
          email: u.email || '',
          picture,
          authProvider: u.app_metadata?.provider === 'google' ? 'google' : 'email',
          onboarding: resolvedOnboarding ?? undefined,
          signedInAt: Date.now(),
        };
        setGoogleUser(liveProfile);
        persistActiveSession(liveProfile);
      }
    });

    const handleAuthChanged = (e: Event) => {
      const customEvt = e as CustomEvent<GoogleUserProfile>;
      if (customEvt.detail) {
        setGoogleUser(customEvt.detail);
      }
    };
    window.addEventListener('selah_auth_changed', handleAuthChanged);

    return () => {
      unsubAlarm();
      authSub.subscription.unsubscribe();
      window.removeEventListener('selah_auth_changed', handleAuthChanged);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [tts]);

  const toggleLightDark = async () => {
    const next: 'light' | 'dark' = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    await db.settings
      .update('default', {
        theme: next,
        updatedAt: Date.now(),
        dirty: 1,
      })
      .catch(() => undefined);
  };

  const handleSignOut = () => {
    tts.stop();
    setShowAccountModal(false);
    setGoogleUser(null);
    clearActiveSession();
    void supabase.auth.signOut().catch(() => undefined);
  };

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice?.outcome === 'accepted') {
          setDeferredPrompt(null);
        }
      } catch {
        setShowInstallHelpModal(true);
      }
    } else {
      setShowInstallHelpModal(true);
    }
  };

  const handleAcceptAlarmAction = () => {
    if (!ringingAlarm) return;
    const target = ringingAlarm.actionType;
    getAlarmEngine().dismissActiveAlarm();
    setRingingAlarm(null);
    if (target === 'read-bible') {
      router.push('/bible?autoplay=true');
    } else if (target === 'listen-book') {
      router.push('/library?resume=true');
    } else {
      router.push('/meditate');
    }
  };

  // Show sleek loading state for <50ms while checking localStorage/IndexedDB session
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <div className="flex flex-col items-center gap-3">
          <BibleBuddyLogo className="w-14 h-14 opacity-85 shadow-xs" />
          <p className="text-xs font-bold text-[var(--text-muted)] tracking-wide">
            Opening My Bible Buddy...
          </p>
        </div>
      </div>
    );
  }

  // Dedicated callback and authentication routes must render directly without AuthScreen gate
  if (pathname === '/auth/callback' || pathname?.startsWith('/auth/')) {
    return <>{children}</>;
  }

  // Mandatory Login / Sign-Up Gate before accessing the app
  if (!googleUser) {
    return (
      <AuthScreen
        defaultMode={pathname === '/signup' ? 'signup' : 'login'}
        theme={theme}
        onToggleTheme={() => void toggleLightDark()}
        onAuthenticated={(profile) => {
          setGoogleUser(profile);
          if (pathname === '/login' || pathname === '/signup') {
            router.replace('/');
          }
        }}
      />
    );
  }

  // Spiritual Onboarding Questionnaire to train the AI model & Bible habit after sign-in/up
  if (!googleUser.onboarding || showOnboardingModal) {
    return (
      <OnboardingWizard
        user={googleUser}
        onComplete={(onboardingProfile) => {
          const updated: GoogleUserProfile = {
            ...googleUser,
            onboarding: onboardingProfile,
          };
          setGoogleUser(updated);
          persistActiveSession(updated);
          setShowOnboardingModal(false);
        }}
      />
    );
  }

  const currentChunkText =
    tts.chunks[tts.activeChunkIndex]?.text ?? tts.subtitle;

  return (
    <div className="relative min-h-screen flex flex-col md:flex-row bg-[var(--bg-primary)] text-[var(--text-primary)] overflow-x-hidden">
      {/* Desktop Side Drawer */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-e border-[var(--border-subtle)] bg-[var(--bg-secondary)]/95 backdrop-blur-md px-3.5 py-5 z-30 overflow-y-auto">
        <div className="flex items-center justify-between px-2 mb-3">
          <Link href="/" className="flex items-center gap-2.5 group">
            <BibleBuddyLogo className="w-9 h-9 shadow-sm" />
            <div>
              <h1 className="font-serif font-bold text-base tracking-tight text-[var(--text-primary)] leading-tight">
                My Bible Buddy
              </h1>
              <p className="text-[10px] font-medium text-[var(--text-muted)] tracking-wide">
                Today · Bible · Library · Journal
              </p>
            </div>
          </Link>
        </div>

        {/* Active Signed-In User Profile Card */}
        <Link
          href="/account"
          className="mb-3.5 p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-1.5 shadow-xs hover:border-[var(--accent-primary)] transition-all block group"
          title="Open Personalize Account"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-2xs overflow-hidden">
              <SpiritualAvatarSeal
                id={googleUser.picture || 'monogram-gold'}
                name={googleUser.name}
                className="w-full h-full"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold truncate flex items-center gap-1 text-[var(--text-primary)]">
                <span>{googleUser.name}</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              </p>
              <p className="text-[10px] text-[var(--text-muted)] truncate">
                {googleUser.onboarding?.ageGradeLabel || googleUser.email}
              </p>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:translate-x-0.5 transition-transform shrink-0" />
          </div>
          <div className="pt-1 border-t border-[var(--border-subtle)]/60 flex items-center justify-between text-[10px] font-bold text-[var(--accent-primary)]">
            <span>Personalize Account</span>
            <span className="text-[10px] text-[var(--text-muted)] font-normal">Edit & Preferences →</span>
          </div>
        </Link>

        {/* Universal Sanctuary Omni-Search Button */}
        <button
          type="button"
          onClick={() => setIsOmniSearchOpen(true)}
          className="w-full mb-3.5 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] text-xs text-[var(--text-muted)] flex items-center justify-between transition-all shadow-xs group"
          title="Universal Sanctuary Search (Ctrl+K or ⌘K)"
        >
          <div className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] transition-colors" />
            <span className="font-medium text-[var(--text-secondary)]">Search sanctuary...</span>
          </div>
          <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[10px] font-mono text-[var(--text-muted)]">
            ⌘K
          </kbd>
        </button>

        {/* Categorized Drawer Navigation */}
        <div className="flex-1 space-y-4">
          {/* Section 1: Core Pillars */}
          <div className="space-y-1">
            <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Core Pillars
            </p>
            {WALK_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`touch-target flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-bold border border-[var(--border-subtle)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  {item.badge && (
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-[var(--bg-primary)] text-[var(--text-muted)]">
                      {item.badge}
                    </span>
                  )}
                  {active && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)] shrink-0" />
                  )}
                </Link>
              );
            })}
          </div>

          {/* Section 2: Spiritual Reflection & Tools */}
          <div className="space-y-1">
            <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Spiritual Reflection & Tools
            </p>
            {TOOLS_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`touch-target flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-bold border border-[var(--border-subtle)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  {active && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)] shrink-0" />
                  )}
                </Link>
              );
            })}
          </div>

          {/* Section 3: Account & Preferences */}
          <div className="space-y-1">
            <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Account & Preferences
            </p>
            {PREF_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`touch-target flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-bold border border-[var(--border-subtle)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  {active && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)] shrink-0" />
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Drawer Footer Controls */}
        <div className="pt-3 mt-3 border-t border-[var(--border-subtle)] space-y-2">
          {/* Light / Dark Mode Toggle */}
          <button
            onClick={() => void toggleLightDark()}
            aria-label={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
            className="w-full p-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between text-xs font-semibold shadow-xs"
          >
            <span
              className={`flex-1 py-1 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                theme === 'light'
                  ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Light</span>
            </span>
            <span
              className={`flex-1 py-1 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                theme === 'dark'
                  ? 'bg-[var(--bg-secondary)] text-white border border-[var(--border-subtle)] shadow-xs'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Dark</span>
            </span>
          </button>

          {typeof window !== 'undefined' &&
          (window as unknown as { MyBibleBuddyNative?: { openOfflineSanctuary?: () => void } }).MyBibleBuddyNative?.openOfflineSanctuary ? (
            <button
              onClick={() =>
                (window as unknown as { MyBibleBuddyNative?: { openOfflineSanctuary?: () => void } }).MyBibleBuddyNative?.openOfflineSanctuary?.()
              }
              className="touch-target w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl btn-sanctuary text-xs font-bold text-white shadow-sm"
              title="Open Offline KJV Bible, Devotionals & Continuous PDF Reader"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Offline Vault (PDF &amp; KJV)</span>
            </button>
          ) : (
            <button
              onClick={() => void handleInstallClick()}
              className="touch-target w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl btn-sanctuary text-xs font-bold text-white shadow-sm"
              title="Download & Install App on PC or Mobile"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download / Install App</span>
            </button>
          )}

          <div className="flex items-center justify-between px-1 text-[10px] text-[var(--text-muted)] pt-1">
            <span>157 Books Offline</span>
            <button
              onClick={handleSignOut}
              className="text-rose-500 hover:underline font-semibold flex items-center gap-1"
            >
              <LogOut className="w-3 h-3" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 md:ps-64 flex flex-col min-h-screen pb-28 md:pb-24">
        {/* Mobile Top Header with Hamburger App Drawer Trigger */}
        <header className="md:hidden sticky top-0 z-20 flex items-center justify-between px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/95 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setIsDrawerOpen(true)}
              aria-label="Open App Drawer Menu"
              className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] shadow-xs"
            >
              <Menu className="w-5 h-5" />
            </button>

            <Link href="/" className="flex items-center gap-2">
              <BibleBuddyLogo className="w-7 h-7 shadow-xs" />
              <span className="font-serif font-bold text-sm text-[var(--text-primary)]">
                My Bible Buddy
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => void handleInstallClick()}
              className="touch-target px-2.5 py-1.5 rounded-xl btn-sanctuary text-xs font-bold flex items-center gap-1 text-white shadow-xs"
              title="Download & Install App"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden xs:inline text-[11px]">Install</span>
            </button>

            <button
              type="button"
              onClick={() => setIsOmniSearchOpen(true)}
              aria-label="Search sanctuary"
              className="touch-target p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-primary)] flex items-center justify-center shadow-xs"
              title="Universal Sanctuary Search"
            >
              <Search className="w-4 h-4" />
            </button>

            <Link
              href="/account"
              className="px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-bold flex items-center gap-1.5 shadow-xs"
              title="Personalize Account"
            >
              <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span className="max-w-[80px] truncate">
                {googleUser.name.split(' ')[0]}
              </span>
            </Link>

            <button
              onClick={() => void toggleLightDark()}
              aria-label="Toggle Light or Dark mode"
              className="touch-target p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-center text-xs font-bold shadow-xs"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-500" />
              )}
            </button>
          </div>
        </header>

        {/* iOS Install Guidance Banner */}
        {showIosBanner && (
          <div className="bg-[var(--accent-soft)] border-b border-[var(--border-subtle)] px-4 py-2.5 text-xs flex items-center justify-between gap-3">
            <div>
              <strong>Install on iPhone:</strong> Tap{' '}
              <span className="font-semibold">Share</span> in Safari, then{' '}
              <span className="font-semibold">Add to Home Screen</span>.
            </div>
            <button
              onClick={() => setShowIosBanner(false)}
              aria-label="Dismiss iOS install banner"
              className="p-1 rounded hover:bg-black/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Service Worker Update Toast */}
        {swUpdateAvailable && (
          <div className="btn-sanctuary px-4 py-2 text-xs flex items-center justify-between">
            <span>A fresh update of My Bible Buddy is ready!</span>
            <button
              onClick={() => window.location.reload()}
              className="px-3 py-1 rounded-lg bg-white text-slate-900 font-bold"
            >
              Refresh Now
            </button>
          </div>
        )}

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-8">
          <div key={pathname} className="anim-page-enter">
            {children}
          </div>
        </main>
      </div>

      {/* Persistent Global Meditation Music Audio Player */}
      <GlobalMeditationAudio />

      {/* Unified Persistent Dual Audio Dock (Bible / PDF Voice Reader + Background Sanctuary Music) */}
      {tts.state !== 'idle' && (
        <div
          role="region"
          aria-label="Audio Controls Dock"
          className="fixed bottom-16 md:bottom-0 inset-x-0 md:ps-64 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/98 backdrop-blur-2xl shadow-2xl divide-y divide-[var(--border-subtle)]/60 anim-slide-up"
        >
          {/* Tier 1: Scripture Voice Reader Controls */}
          <div className="px-3.5 py-2 sm:py-2.5 max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                {tts.state === 'speaking' ? (
                  <div className="flex items-end gap-0.5 h-3.5 w-3.5 shrink-0 pb-0.5" title="Reading aloud">
                    <span className="w-1 bg-[var(--accent-gold)] rounded-xs anim-eq-bar-1" />
                    <span className="w-1 bg-[var(--accent-gold)] rounded-xs anim-eq-bar-2" />
                    <span className="w-1 bg-[var(--accent-gold)] rounded-xs anim-eq-bar-3" />
                  </div>
                ) : (
                  <Volume2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                )}
                <span className="font-bold text-xs truncate text-[var(--text-primary)]">
                  {tts.title || 'Reading Aloud'}
                </span>
                <span className="text-[11px] text-[var(--text-muted)] font-medium">
                  ({tts.activeChunkIndex + 1}/{Math.max(1, tts.chunks.length)})
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5 max-w-xl">
                {currentChunkText}
              </p>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-1.5 shrink-0">
              <select
                aria-label="Select Reading Voice"
                value={tts.voiceURI}
                onChange={(e) => tts.changeVoice(e.target.value)}
                className="text-xs px-2 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] font-semibold max-w-[140px] sm:max-w-[170px] truncate"
              >
                {tts.voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1">
                <button
                  onClick={tts.previousSentence}
                  aria-label="Previous verse"
                  className="touch-target p-1.5 rounded-lg hover:bg-[var(--bg-secondary)] flex items-center justify-center tactile-press"
                  title="Previous verse"
                >
                  <SkipBack className="w-3.5 h-3.5" />
                </button>

                {tts.state === 'speaking' ? (
                  <button
                    onClick={tts.pause}
                    aria-label="Pause reading"
                    className="touch-target px-3 py-1.5 rounded-xl btn-sanctuary-gold text-white font-bold text-xs flex items-center gap-1 shadow-xs tactile-press"
                  >
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </button>
                ) : (
                  <button
                    onClick={tts.resume}
                    aria-label="Resume reading"
                    className="touch-target px-3 py-1.5 rounded-xl btn-sanctuary-gold text-white font-bold text-xs flex items-center gap-1 shadow-xs tactile-press"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Read</span>
                  </button>
                )}

                <button
                  onClick={tts.nextSentence}
                  aria-label="Next verse"
                  className="touch-target p-1.5 rounded-lg hover:bg-[var(--bg-secondary)] flex items-center justify-center tactile-press"
                  title="Next verse"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>

                <select
                  aria-label="Playback speed"
                  value={tts.rate}
                  onChange={(e) => tts.changeRate(parseFloat(e.target.value))}
                  className="text-xs px-1.5 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] font-semibold"
                >
                  <option value={0.85}>0.85x</option>
                  <option value={1}>1.0x</option>
                  <option value={1.15}>1.15x</option>
                  <option value={1.3}>1.3x</option>
                </select>

                <button
                  onClick={tts.stop}
                  aria-label="Stop reading"
                  className="touch-target p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-400 flex items-center justify-center tactile-press"
                  title="Stop reading"
                >
                  <Square className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Tier 2: Background Sanctuary Meditation Music (Integrated Dock Row - Zero Collision with Voice Controls) */}
          {hasActiveMusic && !isMeditatePage && (
            <div className="px-3.5 py-1.5 sm:py-2 bg-[var(--bg-secondary)]/50 max-w-5xl mx-auto flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <Link
                  href="/meditate"
                  className="touch-target relative w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] flex items-center justify-center shrink-0 transition-all"
                  title="Open Sanctuary Meditation"
                >
                  <Disc3
                    className={`w-4 h-4 text-[var(--accent-gold)] ${
                      player.isPlaying ? 'animate-spin' : ''
                    }`}
                    style={{ animationDuration: '4s' }}
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-gold)]">
                      {tts.state === 'speaking' ? '🕊️ Soaking Softly' : '🎵 Sanctuary Music'}
                    </span>
                    <span className="text-[10px] text-[var(--text-muted)]">
                      {(() => {
                        const dur =
                          player.duration > 0
                            ? player.duration
                            : parseDurationText(currentMusicTrack.durationText);
                        const isLong = dur >= 3600;
                        return `${formatAudioTime(player.currentTime, isLong)} / ${formatAudioTime(dur, isLong)}`;
                      })()}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    {currentMusicTrack.title}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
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
                  onClick={() => player.togglePlay()}
                  className="touch-target w-7 h-7 rounded-full btn-sanctuary-gold text-white flex items-center justify-center font-bold text-xs shadow-xs"
                  title={player.isPlaying ? 'Pause Music' : 'Play Music'}
                >
                  {player.isPlaying ? (
                    <Pause className="w-3 h-3" />
                  ) : (
                    <Play className="w-3 h-3 ms-0.5" />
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

                <button
                  type="button"
                  onClick={() => player.setIsDismissed(true)}
                  className="touch-target p-1.5 rounded-lg hover:bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  title="Close Background Music"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Mobile Bottom Navigation Bar (5 Primary Actions) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/95 backdrop-blur-xl grid grid-cols-5 px-1 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] shadow-lg"
      >
        {MOBILE_BOTTOM_TABS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`touch-target flex flex-col items-center justify-center py-1 px-0.5 rounded-xl text-[9px] sm:text-[10px] font-bold tracking-tight tactile-pill min-w-0 relative ${
                active
                  ? 'text-[var(--accent-primary)] font-extrabold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <div className="relative flex flex-col items-center">
                <Icon className={`w-5 h-5 mb-0.5 shrink-0 transition-transform duration-150 ${active ? 'scale-110' : ''}`} />
                {active && (
                  <span className="w-1 h-1 rounded-full bg-[var(--accent-primary)] anim-ink-settle mb-0.5" />
                )}
              </div>
              <span className="truncate w-full text-center">{item.label}</span>
            </Link>
          );
        })}

        {/* 5th Tab: App Drawer Menu Trigger */}
        <button
          onClick={() => setIsDrawerOpen(true)}
          className={`touch-target flex flex-col items-center justify-center py-1 px-0.5 rounded-xl text-[9px] sm:text-[10px] font-bold tracking-tight tactile-pill min-w-0 ${
            isDrawerOpen
              ? 'text-[var(--accent-primary)] font-extrabold'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
          aria-label="Open Full App Drawer Menu"
        >
          <Menu className="w-5 h-5 mb-0.5 text-amber-500 shrink-0" />
          <span className="truncate w-full text-center">Menu</span>
        </button>
      </nav>

      {/* Slide-Out Mobile App Drawer (Side Bar / App Drawer) */}
      {isDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Application Navigation Drawer"
          className="md:hidden fixed inset-0 z-50 flex animate-in fade-in duration-200"
        >
          {/* Backdrop Scrim */}
          <div
            onClick={() => setIsDrawerOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
          />

          {/* Drawer Sheet */}
          <div className="relative w-80 max-w-[85vw] h-full bg-[var(--bg-secondary)] border-e border-[var(--border-subtle)] flex flex-col shadow-2xl z-10 anim-drawer-left overflow-y-auto p-4 space-y-4">
            {/* Drawer Header: User Profile Card & Close Button */}
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <Link
                href="/"
                onClick={() => setIsDrawerOpen(false)}
                className="flex items-center gap-2"
              >
                <BibleBuddyLogo className="w-8 h-8 shadow-xs" />
                <div>
                  <h2 className="font-serif font-bold text-sm text-[var(--text-primary)]">
                    My Bible Buddy
                  </h2>
                  <p className="text-[10px] text-[var(--text-muted)]">
                    Today · Bible · Library · Journal
                  </p>
                </div>
              </Link>

              <button
                onClick={() => setIsDrawerOpen(false)}
                aria-label="Close navigation drawer"
                className="p-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Signed-in User Profile Summary */}
            <Link
              href="/account"
              onClick={() => setIsDrawerOpen(false)}
              className="p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-2 block group shadow-xs hover:border-[var(--accent-primary)] transition-all"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 shadow-xs overflow-hidden">
                  <SpiritualAvatarSeal
                    id={googleUser.picture || 'monogram-gold'}
                    name={googleUser.name}
                    className="w-full h-full"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold truncate flex items-center gap-1 text-[var(--text-primary)]">
                    <span>{googleUser.name}</span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  </p>
                  <p className="text-[10px] text-[var(--text-muted)] truncate">
                    {googleUser.onboarding?.ageGradeLabel || googleUser.email}
                  </p>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:translate-x-0.5 transition-transform shrink-0" />
              </div>
              <div className="pt-1.5 border-t border-[var(--border-subtle)]/60 flex items-center justify-between text-[11px] font-bold text-[var(--accent-primary)]">
                <span>Personalize Account</span>
                <span className="text-[10px] text-[var(--text-muted)] font-normal">Edit & Preferences →</span>
              </div>
            </Link>

            {/* Categorized Drawer Navigation Links */}
            <div className="flex-1 space-y-4">
              {/* Group 1: Core Pillars */}
              <div className="space-y-1">
                <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Core Pillars
                </p>
                {WALK_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === '/'
                      ? pathname === '/'
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsDrawerOpen(false)}
                      className={`touch-target flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                        active
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-bold border border-[var(--border-subtle)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="flex-1">{item.label}</span>
                      {item.badge && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-[var(--bg-primary)] text-[var(--text-muted)]">
                          {item.badge}
                        </span>
                      )}
                      {active && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)] shrink-0" />
                      )}
                    </Link>
                  );
                })}
              </div>

              {/* Group 2: Spiritual Reflection & Tools */}
              <div className="space-y-1">
                <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Spiritual Reflection & Tools
                </p>
                {TOOLS_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsDrawerOpen(false)}
                      className={`touch-target flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                        active
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-bold border border-[var(--border-subtle)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="flex-1">{item.label}</span>
                      {active && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)] shrink-0" />
                      )}
                    </Link>
                  );
                })}
              </div>

              {/* Group 3: Account & Preferences */}
              <div className="space-y-1">
                <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Account & Preferences
                </p>
                {PREF_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsDrawerOpen(false)}
                      className={`touch-target flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                        active
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-bold border border-[var(--border-subtle)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="flex-1">{item.label}</span>
                      {active && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)] shrink-0" />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Drawer Footer: Theme, Install & Sign Out */}
            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
              <button
                onClick={() => void toggleLightDark()}
                className="w-full p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between text-xs font-bold"
              >
                <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                  {theme === 'dark' ? <Moon className="w-4 h-4 text-indigo-400" /> : <Sun className="w-4 h-4 text-amber-400" />}
                  <span>Theme: {theme === 'dark' ? 'Night Sanctuary' : 'Daylight'}</span>
                </span>
                <span className="text-[11px] text-[var(--accent-primary)]">Toggle</span>
              </button>

              <button
                onClick={() => {
                  setIsDrawerOpen(false);
                  void handleInstallClick();
                }}
                className="w-full py-2.5 rounded-xl btn-sanctuary text-xs font-bold flex items-center justify-center gap-2 text-white shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span>Download / Install App to Phone</span>
              </button>

              <button
                onClick={handleSignOut}
                className="w-full py-2 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center justify-center gap-2 hover:bg-rose-500/20"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out of Account</span>
              </button>

              <div className="text-center pt-1 text-[10px] text-[var(--text-muted)]">
                <span>My Bible Buddy v1.2.0 · 157 Books Cached</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Phone Alarm Ringing Modal */}
      {ringingAlarm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="alarm-modal-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 text-center space-y-4 shadow-2xl anim-modal-in">
            <div className="w-14 h-14 mx-auto rounded-full btn-sanctuary-gold flex items-center justify-center shadow-lg text-white">
              <Bell className="w-7 h-7" />
            </div>
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--accent-primary)]">
              Study Reminder · {ringingAlarm.timeOfDay}
            </p>
            <h2
              id="alarm-modal-title"
              className="text-2xl font-serif font-bold text-[var(--text-primary)]"
            >
              {ringingAlarm.label}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              {ringingAlarm.actionType === 'read-bible'
                ? 'Your scheduled time to read & listen to the Word of God has arrived.'
                : ringingAlarm.actionType === 'listen-book'
                  ? 'Your scheduled time to read & listen to your books has arrived.'
                  : 'Your scheduled time for stillness and meditation has arrived.'}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={handleAcceptAlarmAction}
                className="touch-target flex-1 px-5 py-2.5 rounded-xl btn-sanctuary-gold text-white font-bold text-sm shadow-sm tactile-press"
              >
                {ringingAlarm.actionType === 'read-bible'
                  ? 'Open Bible Now'
                  : ringingAlarm.actionType === 'listen-book'
                    ? 'Open Library Now'
                    : 'Start Session Now'}
              </button>
              <button
                onClick={() => {
                  getAlarmEngine().dismissActiveAlarm();
                  setRingingAlarm(null);
                }}
                className="touch-target px-4 py-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-sm font-semibold hover:bg-[var(--bg-elevated)] tactile-press"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Download / Install App Guidance Modal */}
      {showInstallHelpModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setShowInstallHelpModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 space-y-5 shadow-2xl anim-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[var(--border-subtle)] pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl btn-sanctuary-gold flex items-center justify-center text-white shrink-0 shadow-sm">
                  <Download className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-[var(--text-primary)]">
                    Download & Install App
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Install My Bible Buddy on your device for fast offline access.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowInstallHelpModal(false)}
                className="p-1 rounded-lg hover:bg-[var(--bg-secondary)] text-[var(--text-muted)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {/* iPhone / iPad */}
              <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-[var(--text-primary)]">
                  <Smartphone className="w-4 h-4 text-[var(--accent-primary)]" />
                  <span>iPhone & iPad (Safari)</span>
                </div>
                <p className="text-[var(--text-secondary)] leading-relaxed">
                  1. Tap the <strong>Share</strong> button <span className="inline-block px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono text-[11px]">⎋</span> at the bottom of Safari.<br />
                  2. Scroll down and tap <strong>&ldquo;Add to Home Screen&rdquo;</strong>.<br />
                  3. Tap <strong>Add</strong> at top right. The app will launch like a native mobile app!
                </p>
              </div>

              {/* Android */}
              <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-[var(--text-primary)]">
                  <Smartphone className="w-4 h-4 text-emerald-400" />
                  <span>Android (Chrome)</span>
                </div>
                <p className="text-[var(--text-secondary)] leading-relaxed">
                  1. Tap the <strong>three dots</strong> <span className="inline-block px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono text-[11px]">⋮</span> at top right of Chrome.<br />
                  2. Tap <strong>&ldquo;Install app&rdquo;</strong> or <strong>&ldquo;Add to Home screen&rdquo;</strong>.<br />
                  3. Confirm installation.
                </p>
              </div>

              {/* PC / Mac */}
              <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-[var(--text-primary)]">
                  <Laptop className="w-4 h-4 text-amber-400" />
                  <span>PC / Mac (Chrome & Edge)</span>
                </div>
                <p className="text-[var(--text-secondary)] leading-relaxed">
                  Click the <strong>Install</strong> icon <span className="inline-block px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono text-[11px]">⊕</span> on the right side of your address bar to install on your computer.
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowInstallHelpModal(false)}
              className="w-full py-3 rounded-xl btn-sanctuary font-bold text-xs text-white shadow-sm"
            >
              Got It
            </button>
          </div>
        </div>
      )}

      {/* Universal Sanctuary Omni-Search Modal (Ctrl+K or ⌘K) */}
      <OmniSearchModal
        isOpen={isOmniSearchOpen}
        onClose={() => setIsOmniSearchOpen(false)}
      />

      {/* Serene Sanctuary App Opening Animation */}
      <AppOpeningAnimation />
    </div>
  );
}
