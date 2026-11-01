'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Loader2, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { persistActiveSession } from '@/components/auth-screen';
import { BibleBuddyLogo } from '@/components/bible-buddy-logo';
import { db, getOrCreateSettings, type GoogleUserProfile } from '@/db/schema';

export default function AuthCallbackPage() {
  const router = useRouter();
  const [status, setStatus] = useState<'authenticating' | 'success' | 'error'>('authenticating');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    async function processAuth() {
      try {
        if (typeof window === 'undefined') return;

        const currentUrl = new URL(window.location.href);
        const code = currentUrl.searchParams.get('code');
        const errorDesc =
          currentUrl.searchParams.get('error_description') ||
          currentUrl.searchParams.get('error');

        if (errorDesc) {
          if (!isCancelled) {
            setStatus('error');
            const decoded = decodeURIComponent(errorDesc);
            if (decoded.includes('Unable to exchange external code')) {
              setErrorMessage(
                'Google OAuth configuration notice: "https://fkhqmyvuizoddnztphfu.supabase.co/auth/v1/callback" must be added to "Authorized redirect URIs" in your Google Cloud Console for Client ID 139946649998-u9d2idtub7c974m85brau7tpvt61md5j.apps.googleusercontent.com.'
              );
            } else {
              setErrorMessage(decoded);
            }
          }
          return;
        }

        let userSession = null;

        // 1. If PKCE authorization code is present in URL query
        if (code) {
          try {
            const { data, error } = await supabase.auth.exchangeCodeForSession(code);
            if (!error && data.session) {
              userSession = data.session;
            } else if (error) {
              console.warn('exchangeCodeForSession notice:', error.message);
            }
          } catch (codeErr) {
            console.warn('exchangeCodeForSession error:', codeErr);
          }
        }

        // 2. If access_token is present in URL hash (implicit grant / redirect hash)
        if (!userSession && typeof window !== 'undefined' && window.location.hash) {
          try {
            const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
            const accessToken = hashParams.get('access_token');
            const refreshToken = hashParams.get('refresh_token');
            if (accessToken && refreshToken) {
              const { data, error } = await supabase.auth.setSession({
                access_token: accessToken,
                refresh_token: refreshToken,
              });
              if (!error && data.session) {
                userSession = data.session;
              }
            }
          } catch (hashErr) {
            console.warn('Hash parsing notice:', hashErr);
          }
        }

        // 3. Fallback to getSession() (handles already-exchanged or stored sessions)
        if (!userSession) {
          const { data, error } = await supabase.auth.getSession();
          if (!error && data.session) {
            userSession = data.session;
          }
        }

        // 4. If session is ready, complete authentication
        if (userSession?.user) {
          await finalizeUser(userSession.user);
          return;
        }

        // 5. Otherwise listen to onAuthStateChange event
        const { data: authListener } = supabase.auth.onAuthStateChange(
          async (event, session) => {
            if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session?.user && !isCancelled) {
              authListener.subscription.unsubscribe();
              await finalizeUser(session.user);
            }
          }
        );

        // 6. Fail gracefully after timeout if no session was returned
        setTimeout(() => {
          if (!isCancelled && !userSession) {
            setStatus('error');
            setErrorMessage(
              'Authentication timed out. Please verify your internet connection and try logging in again.'
            );
          }
        }, 8000);
      } catch (err: unknown) {
        if (!isCancelled) {
          setStatus('error');
          setErrorMessage(err instanceof Error ? err.message : 'An unexpected error occurred during sign in.');
        }
      }
    }

    async function finalizeUser(user: {
      id: string;
      email?: string;
      user_metadata?: Record<string, unknown>;
    }) {
      if (isCancelled) return;

      const email = user.email || '';
      const meta = user.user_metadata || {};
      const name =
        (meta.full_name as string) ||
        (meta.name as string) ||
        (meta.given_name as string) ||
        email.split('@')[0] ||
        'Spiritual Pilgrim';
      const picture =
        (meta.avatar_url as string) ||
        (meta.picture as string) ||
        undefined;

      // Sync user profile to Supabase public.profiles table via secure server endpoint
      let savedProfile = null;
      let isFirstTime = true;
      try {
        const res = await fetch('/api/auth/sync-profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: user.id,
            email,
            name,
            avatar: picture,
          }),
        });
        if (res.ok) {
          const json = await res.json();
          savedProfile = json.profile;
          if (typeof json.isFirstTimeUser === 'boolean') {
            isFirstTime = json.isFirstTimeUser;
          } else {
            isFirstTime = !savedProfile?.age_grade || !savedProfile?.spiritual_focus || savedProfile.spiritual_focus.length === 0;
          }
        }
      } catch (syncErr) {
        console.warn('Profile sync notification:', syncErr);
      }

      const activeProfile: GoogleUserProfile = {
        id: user.id,
        name,
        email,
        picture,
        authProvider: 'google',
        signedInAt: Date.now(),
      };

      // Hydrate onboarding ONLY if returning user has completed it in Supabase
      if (
        !isFirstTime &&
        savedProfile?.age_grade &&
        Array.isArray(savedProfile?.spiritual_focus) &&
        savedProfile.spiritual_focus.length > 0
      ) {
        activeProfile.onboarding = {
          ageGrade: savedProfile.age_grade,
          ageGradeLabel: savedProfile.age_grade,
          dailyGoalMinutes: savedProfile.daily_goal_mins || 15,
          preferredTranslation: savedProfile.preferred_translation || 'KJV',
          mentoringStyle: savedProfile.mentoring_style || 'warm-pastoral',
          spiritualFocus: savedProfile.spiritual_focus,
        };
      }

      // Persist to local state & database
      persistActiveSession(activeProfile);
      await db.settings.update('default', {
        googleUser: activeProfile,
        onboardingProfile: activeProfile.onboarding ?? null,
        hasCompletedOnboarding: Boolean(activeProfile.onboarding),
        updatedAt: Date.now(),
        dirty: 1,
      });

      if (!isCancelled) {
        setStatus('success');
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('selah_auth_changed', { detail: activeProfile })
          );
          setTimeout(() => {
            window.location.replace('/');
          }, 350);
        }
      }
    }

    void processAuth();

    return () => {
      isCancelled = true;
    };
  }, [router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <div className="w-full max-w-md p-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-lg text-center space-y-6">
        <div className="flex justify-center">
          <BibleBuddyLogo className="w-16 h-16 shadow-xs" />
        </div>

        {status === 'authenticating' && (
          <div className="space-y-3">
            <h2 className="font-serif font-bold text-2xl text-[var(--text-primary)]">
              Authenticating with Google
            </h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Verifying your Google credentials with My Bible Buddy and setting up your spiritual sanctuary...
            </p>
            <div className="pt-4 flex items-center justify-center gap-2 text-xs font-semibold text-[var(--accent-gold)]">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Securing your account...</span>
            </div>
          </div>
        )}

        {status === 'success' && (
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h2 className="font-serif font-bold text-2xl text-[var(--text-primary)]">
              Welcome to My Bible Buddy!
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Authentication successful. Redirecting to your sanctuary now...
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
              <AlertCircle className="w-7 h-7" />
            </div>
            <h2 className="font-serif font-bold text-xl text-[var(--text-primary)]">
              Authentication Notice
            </h2>
            <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-500/10 p-3 rounded-lg border border-rose-500/20 text-left">
              {errorMessage || 'Unable to sign in. Please try again.'}
            </p>
            <div className="pt-2">
              <Link
                href="/login"
                className="touch-target inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg btn-sanctuary text-white text-xs font-bold shadow-xs"
              >
                <span>Return to Login</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
