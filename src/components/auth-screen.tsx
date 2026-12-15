'use client';

import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Library,
  Headphones,
  MessageCircleHeart,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  Sun,
  Moon,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import {
  db,
  type GoogleUserProfile,
  type UserAccount,
} from '@/db/schema';
import { BibleBuddyLogo } from '@/components/bible-buddy-logo';
import { supabase } from '@/lib/supabase';

export const AUTH_STORAGE_KEY = 'selah_auth_user';
const REGISTERED_USERS_KEY = 'selah_registered_users';

export function getLocalRegisteredUsers(): UserAccount[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(REGISTERED_USERS_KEY);
    return raw ? (JSON.parse(raw) as UserAccount[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalRegisteredUser(account: UserAccount): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = getLocalRegisteredUsers().filter(
      (u) => u.email.toLowerCase() !== account.email.toLowerCase()
    );
    existing.unshift(account);
    window.localStorage.setItem(REGISTERED_USERS_KEY, JSON.stringify(existing));
  } catch {
    // Ignore
  }
}

export function getActiveSession(): GoogleUserProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as GoogleUserProfile) : null;
  } catch {
    return null;
  }
}

export function persistActiveSession(profile: GoogleUserProfile): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore
    }
  }
  void db.settings
    .update('default', {
      googleUser: profile,
      onboardingProfile: profile.onboarding ?? null,
      hasCompletedOnboarding: Boolean(profile.onboarding),
      updatedAt: Date.now(),
      dirty: 1,
    })
    .catch(() => undefined);
}

export function clearActiveSession(): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
  void db.settings
    .update('default', {
      googleUser: null,
      onboardingProfile: null,
      hasCompletedOnboarding: false,
      updatedAt: Date.now(),
      dirty: 1,
    })
    .catch(() => undefined);
}

interface AuthScreenProps {
  defaultMode?: 'login' | 'signup';
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onAuthenticated: (user: GoogleUserProfile) => void;
}

interface GoogleAccountsId {
  initialize: (config: Record<string, unknown>) => void;
  prompt: (notification?: (notification: unknown) => void) => void;
  renderButton: (element: HTMLElement, options: Record<string, unknown>) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

export function AuthScreen({
  defaultMode = 'login',
  theme,
  onToggleTheme,
  onAuthenticated,
}: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(defaultMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isGoogleAuthenticating, setIsGoogleAuthenticating] = useState(false);
  const [gsiRendered, setGsiRendered] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGoogleCredentialResponse = async (idToken: string) => {
    setIsGoogleAuthenticating(true);
    setError(null);
    setSuccessNotice(null);
    try {
      const { data, error: signInErr } = await supabase.auth.signInWithIdToken({
        provider: 'google',
        token: idToken,
      });

      if (signInErr) {
        setError(signInErr.message);
        setIsGoogleAuthenticating(false);
        return;
      }

      if (data.session?.user) {
        const u = data.session.user;
        const meta = u.user_metadata || {};
        const userName =
          (meta.full_name as string) ||
          (meta.name as string) ||
          (meta.given_name as string) ||
          u.email?.split('@')[0] ||
          'Friend';
        const picture =
          (meta.avatar_url as string) ||
          (meta.picture as string) ||
          undefined;

        // Sync profile to Supabase public.profiles
        let savedOnboarding = null;
        let isFirstTime = true;
        try {
          const syncRes = await fetch('/api/auth/sync-profile', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id: u.id,
              email: u.email,
              name: userName,
              avatar: picture,
            }),
          });
          if (syncRes.ok) {
            const json = await syncRes.json();
            if (typeof json.isFirstTimeUser === 'boolean') {
              isFirstTime = json.isFirstTimeUser;
            }
            if (json.profile?.spiritual_focus && json.profile?.age_grade && !isFirstTime) {
              savedOnboarding = {
                ageGrade: json.profile.age_grade,
                ageGradeLabel: json.profile.age_grade,
                dailyGoalMinutes: json.profile.daily_goal_mins || 15,
                preferredTranslation: json.profile.preferred_translation || 'KJV',
                mentoringStyle: json.profile.mentoring_style || 'warm-pastoral',
                spiritualFocus: json.profile.spiritual_focus,
              };
            }
          }
        } catch (syncErr) {
          console.warn('Sync profile notification:', syncErr);
        }

        const sessionProfile: GoogleUserProfile = {
          id: u.id,
          name: userName,
          email: u.email || '',
          picture,
          authProvider: 'google',
          onboarding: savedOnboarding ?? undefined,
          signedInAt: Date.now(),
        };

        persistActiveSession(sessionProfile);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('selah_auth_changed', { detail: sessionProfile })
          );
          window.location.replace('/');
        }
        onAuthenticated(sessionProfile);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Google authentication failed.');
      setIsGoogleAuthenticating(false);
    }
  };

  useEffect(() => {
    const clientId =
      process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
      '139946649998-u9d2idtub7c974m85brau7tpvt61md5j.apps.googleusercontent.com';

    if (typeof window === 'undefined') return;

    function setupGis() {
      if (typeof window !== 'undefined' && window.google?.accounts?.id) {
        try {
          window.google.accounts.id.initialize({
            client_id: clientId,
            callback: (res: { credential?: string }) => {
              if (res.credential) {
                void handleGoogleCredentialResponse(res.credential);
              }
            },
            auto_select: false,
            cancel_on_tap_outside: true,
          });

          const container = document.getElementById('gsi-button-target');
          if (container) {
            container.innerHTML = '';
            const safeWidth = container.clientWidth > 50 ? Math.min(container.clientWidth, 380) : 300;
            window.google.accounts.id.renderButton(container, {
              type: 'standard',
              theme: theme === 'dark' ? 'filled_black' : 'outline',
              size: 'large',
              text: mode === 'signup' ? 'signup_with' : 'signin_with',
              shape: 'rectangular',
              logo_alignment: 'left',
              width: safeWidth,
            });
            setGsiRendered(container.childElementCount > 0);
          }
        } catch (gisErr) {
          console.warn('GIS initialization notice:', gisErr);
        }
      }
    }

    setupGis();
    const timer = setInterval(() => {
      if (window.google?.accounts?.id) {
        setupGis();
        clearInterval(timer);
      }
    }, 250);

    return () => clearInterval(timer);
  }, [mode, theme]);

  const handleOneClickGoogleButton = async () => {
    setError(null);
    setSuccessNotice(null);
    setIsGoogleAuthenticating(true);
    try {
      const origin =
        typeof window !== 'undefined'
          ? window.location.origin
          : 'https://mybiblebuddy.vercel.app';

      const { data, error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${origin}/auth/callback`,
          queryParams: {
            access_type: 'offline',
            prompt: 'select_account',
          },
        },
      });

      if (oauthErr) {
        setError(oauthErr.message);
        setIsGoogleAuthenticating(false);
        return;
      }

      if (data?.url) {
        window.location.href = data.url;
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Google authentication failed.');
      setIsGoogleAuthenticating(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessNotice(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        if (!name.trim()) {
          setError('Please enter your full name to create your account.');
          setLoading(false);
          return;
        }
        if (password !== confirmPassword) {
          setError('Passwords do not match. Please check and try again.');
          setLoading(false);
          return;
        }

        // 1. Create verified account in Supabase Auth via secure server endpoint
        const regRes = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: normalizedEmail,
            password,
            name: name.trim(),
          }),
        });

        const regData = await regRes.json();
        if (!regRes.ok || !regData.ok) {
          setError(regData.error || 'Failed to create your account.');
          setLoading(false);
          return;
        }

        // 2. Sign in immediately
        const { data: signInData, error: signInErr } =
          await supabase.auth.signInWithPassword({
            email: normalizedEmail,
            password,
          });

        if (signInErr || !signInData.session?.user) {
          setError(signInErr?.message || 'Account created! Please log in with your password.');
          setMode('login');
          setLoading(false);
          return;
        }

        const sessionUser = signInData.session.user;
        const sessionProfile: GoogleUserProfile = {
          id: sessionUser.id,
          name: name.trim(),
          email: normalizedEmail,
          authProvider: 'email',
          signedInAt: Date.now(),
        };

        persistActiveSession(sessionProfile);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('selah_auth_changed', { detail: sessionProfile })
          );
          window.location.href = '/';
        }
        onAuthenticated(sessionProfile);
      } else {
        // Log In mode
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

        if (signInError) {
          // Detect if this is a first-time user who clicked Log In instead of Sign Up
          try {
            const detectRes = await fetch('/api/auth/register', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                email: normalizedEmail,
                password,
                name: normalizedEmail.split('@')[0],
                autoOnboard: true,
              }),
            });

            const detectJson = await detectRes.json();

            if (detectRes.ok && detectJson.ok && detectJson.isNewUser) {
              // First-time user detected! Log them in now and route to onboarding session
              const { data: secondSignIn, error: secondErr } =
                await supabase.auth.signInWithPassword({
                  email: normalizedEmail,
                  password,
                });

              if (!secondErr && secondSignIn.session?.user) {
                const u = secondSignIn.session.user;
                const sessionProfile: GoogleUserProfile = {
                  id: u.id,
                  name: normalizedEmail.split('@')[0],
                  email: normalizedEmail,
                  authProvider: 'email',
                  onboarding: undefined, // Mandates immediate OnboardingWizard
                  signedInAt: Date.now(),
                };

                persistActiveSession(sessionProfile);
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(
                    new CustomEvent('selah_auth_changed', { detail: sessionProfile })
                  );
                  window.location.href = '/';
                }
                onAuthenticated(sessionProfile);
                return;
              }
            } else if (detectJson.error) {
              setError(detectJson.error);
              setLoading(false);
              return;
            }
          } catch (detErr) {
            console.warn('First time detection notice:', detErr);
          }

          setError(signInError.message);
          setLoading(false);
          return;
        }

        if (data.session?.user) {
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

          // Sync profile to Supabase public.profiles
          const syncRes = await fetch('/api/auth/sync-profile', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id: u.id,
              email: u.email || normalizedEmail,
              name: userName,
              avatar: picture,
            }),
          }).catch(() => null);

          let savedOnboarding = null;
          if (syncRes && syncRes.ok) {
            const json = await syncRes.json();
            if (json.profile?.spiritual_focus || json.profile?.age_grade) {
              savedOnboarding = {
                ageGrade: json.profile.age_grade || 'young-adult',
                ageGradeLabel: json.profile.age_grade || 'Young Adult',
                dailyGoalMinutes: json.profile.daily_goal_mins || 15,
                preferredTranslation: json.profile.preferred_translation || 'KJV',
                mentoringStyle: json.profile.mentoring_style || 'warm-pastoral',
                spiritualFocus: json.profile.spiritual_focus || [],
              };
            }
          }

          const sessionProfile: GoogleUserProfile = {
            id: u.id,
            name: userName,
            email: u.email || normalizedEmail,
            picture,
            authProvider: 'email',
            onboarding: savedOnboarding ?? undefined,
            signedInAt: Date.now(),
          };

          persistActiveSession(sessionProfile);
          if (typeof window !== 'undefined') {
            window.dispatchEvent(
              new CustomEvent('selah_auth_changed', { detail: sessionProfile })
            );
            window.location.href = '/';
          }
          onAuthenticated(sessionProfile);
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between bg-[var(--bg-primary)] text-[var(--text-primary)] overflow-x-hidden p-4 sm:p-6">
      {/* Top Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto flex items-center justify-between py-2">
        <div className="flex items-center gap-3">
          <BibleBuddyLogo className="w-10 h-10 shadow-sm" />
          <div>
            <span className="font-serif font-bold text-2xl tracking-tight text-[var(--text-primary)]">
              My Bible Buddy
            </span>
            <p className="text-[11px] text-[var(--text-muted)] font-medium">
              Your Daily Spiritual Walk, Bible & Devotional
            </p>
          </div>
        </div>

        <button
          onClick={onToggleTheme}
          aria-label="Toggle Light or Dark mode"
          className="touch-target px-3.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center gap-2 text-xs font-medium shadow-sm hover:border-[var(--accent-gold)]"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-4 h-4 text-amber-400" />
              <span>Light Mode</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-stone-600" />
              <span>Dark Mode</span>
            </>
          )}
        </button>
      </header>

      {/* Main Split Auth Container */}
      <main className="relative z-10 w-full max-w-6xl mx-auto my-auto py-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Showcase Column */}
        <div className="lg:col-span-6 space-y-6">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)]">
            <BookOpen className="w-4 h-4" />
            <span>Your Personal Spiritual Sanctuary</span>
          </div>

          <h1 className="font-serif font-bold text-3xl sm:text-5xl leading-tight text-[var(--text-primary)]">
            Read the Word, Listen to Classic Books & Grow{' '}
            <span className="text-[var(--accent-gold)]">
              Every Single Day.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-xl">
            Sign in with your Google account or create your account to unlock
            your complete 159-book library, 6 Bible translations,
            personalized reading plans, and daily Bible habit tracker.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
            <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-[var(--accent-gold)]/10 text-[var(--accent-gold)] flex items-center justify-center shrink-0">
                <Library className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-[var(--text-primary)]">159 Complete Ministry Books</h3>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  Curated book recommendations matched to your spiritual demands.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-[var(--accent-gold)]/10 text-[var(--accent-gold)] flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-[var(--text-primary)]">Daily Scripture Reading & Devotion</h3>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  Consistent daily Bible reading plan across 6 complete translations.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-[var(--accent-gold)]/10 text-[var(--accent-gold)] flex items-center justify-center shrink-0">
                <MessageCircleHeart className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-[var(--text-primary)]">Scripture Companion & Prayer Reflection</h3>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  Tailored to your age grade, spiritual purpose & daily reading goals.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-[var(--accent-gold)]/10 text-[var(--accent-gold)] flex items-center justify-center shrink-0">
                <Headphones className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-[var(--text-primary)]">
                  Worship Playlist & Multi-Voice
                </h3>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  Custom YouTube audio soaking & choose from 6+ narrator voices.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-6">
          <div className="w-full max-w-md mx-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-6 shadow-sm">
            {/* Mode Switcher Tabs: Log In vs Sign Up */}
            <div className="grid grid-cols-2 gap-2 p-1.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setSuccessNotice(null);
                  if (typeof window !== 'undefined') {
                    window.history.replaceState(null, '', '/login');
                  }
                }}
                className={`py-2 rounded-md text-xs font-bold transition-all ${
                  mode === 'login'
                    ? 'btn-sanctuary text-white shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                  setSuccessNotice(null);
                  if (typeof window !== 'undefined') {
                    window.history.replaceState(null, '', '/signup');
                  }
                }}
                className={`py-2 rounded-md text-xs font-bold transition-all ${
                  mode === 'signup'
                    ? 'btn-sanctuary text-white shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Sign Up (Create Account)
              </button>
            </div>

            <div className="space-y-1 text-center">
              <h2 className="font-serif font-bold text-2xl text-[var(--text-primary)]">
                {mode === 'login'
                  ? 'Welcome Back to My Bible Buddy'
                  : 'Create Your Free My Bible Buddy Account'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {mode === 'login'
                  ? 'Sign in securely with Google or enter your email and password.'
                  : 'Sign up in one tap with Google or create your account below.'}
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {successNotice && (
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-medium flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{successNotice}</span>
              </div>
            )}

            {/* Native Google Identity Services Button Container (renders when GIS is available) */}
            <div
              id="gsi-button-target"
              className={`w-full flex justify-center overflow-hidden rounded-lg ${
                gsiRendered ? 'min-h-[44px]' : 'h-0'
              }`}
            />

            {/* Custom 1-Click Google Authentication Button (shown whenever GSI iframe isn't mounted) */}
            {!gsiRendered && (
              <button
                type="button"
                disabled={isGoogleAuthenticating}
                onClick={() => {
                  if (typeof window !== 'undefined' && window.google?.accounts?.id) {
                    window.google.accounts.id.prompt((notification: unknown) => {
                      const n = notification as { isNotDisplayed?: () => boolean; isSkippedMoment?: () => boolean };
                      if (n?.isNotDisplayed?.() || n?.isSkippedMoment?.()) {
                        void handleOneClickGoogleButton();
                      }
                    });
                  } else {
                    void handleOneClickGoogleButton();
                  }
                }}
                className="touch-target w-full py-3 px-4 rounded-lg bg-white text-slate-900 hover:bg-slate-50 text-xs sm:text-sm font-semibold flex items-center justify-center gap-3 border border-slate-200 shadow-sm transition-all"
              >
                {isGoogleAuthenticating ? (
                  <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                ) : (
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                    />
                  </svg>
                )}
                <span>
                  {isGoogleAuthenticating
                    ? 'Connecting to Google...'
                    : mode === 'login'
                      ? 'Continue with Google'
                      : 'Sign up with Google'}
                </span>
              </button>
            )}

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-[var(--border-subtle)]" />
              <span className="flex-shrink mx-3 text-[11px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">
                or with email & password
              </span>
              <div className="flex-grow border-t border-[var(--border-subtle)]" />
            </div>

            {/* Email & Password Form */}
            <form
              onSubmit={(e) => void handleEmailAuth(e)}
              className="space-y-4"
            >
              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-[var(--text-primary)]">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] pl-10 pr-4 py-2.5 text-xs font-medium focus:outline-none focus:border-[var(--accent-gold)]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-[var(--text-primary)]">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] pl-10 pr-4 py-2.5 text-xs font-medium focus:outline-none focus:border-[var(--accent-gold)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-[var(--text-primary)]">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] pl-10 pr-10 py-2.5 text-xs font-medium focus:outline-none focus:border-[var(--accent-gold)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-[var(--text-primary)]">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] pl-10 pr-4 py-2.5 text-xs font-medium focus:outline-none focus:border-[var(--accent-gold)]"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="touch-target w-full py-3 px-6 rounded-lg btn-sanctuary text-white font-bold text-sm flex items-center justify-center gap-2 shadow-xs disabled:opacity-50"
              >
                <span>
                  {loading
                    ? 'Please wait...'
                    : mode === 'login'
                      ? 'Log In to My Bible Buddy'
                      : 'Create My Account & Enter'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="text-center text-xs text-[var(--text-secondary)] pt-1">
              {mode === 'login' ? (
                <>
                  Don’t have an account yet?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setError(null);
                      setSuccessNotice(null);
                      if (typeof window !== 'undefined') {
                        window.history.replaceState(null, '', '/signup');
                      }
                    }}
                    className="font-semibold text-[var(--accent-gold)] hover:underline"
                  >
                    Sign Up Now
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError(null);
                      setSuccessNotice(null);
                      if (typeof window !== 'undefined') {
                        window.history.replaceState(null, '', '/login');
                      }
                    }}
                    className="font-semibold text-[var(--accent-gold)] hover:underline"
                  >
                    Log In Here
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 text-center text-[11px] text-[var(--text-muted)] py-2">
        My Bible Buddy · Complete Spiritual Library, Multi-Translation Holy Bible &
        Scripture Companion & Reflections
      </footer>
    </div>
  );
}
