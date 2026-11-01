'use client';

import React from 'react';
import Link from 'next/link';
import {
  Shield,
  ShieldCheck,
  Lock,
  Heart,
  Database,
  EyeOff,
  FileText,
  ArrowLeft,
  Check,
} from 'lucide-react';

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8 animate-in fade-in">
      {/* Back button */}
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--accent-gold)] text-xs font-bold text-[var(--text-primary)] transition-colors shadow-2xs"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Sanctuary</span>
        </Link>
      </div>

      {/* Hero Header */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-3 shadow-xs">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)]">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>Sacred Trust Covenant · Privacy & Data Protection</span>
        </div>
        <h1 className="font-serif font-bold text-3xl sm:text-4xl text-[var(--text-primary)] tracking-tight">
          Privacy Policy & Sacred Covenant
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed">
          Our sacred promise to guard your spiritual journey, private prayers, Bible study notes, and personal reflections with complete confidentiality and zero commercial monetization.
        </p>
      </div>

      {/* Summary Highlight Box */}
      <div className="p-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-950 dark:text-emerald-200 space-y-2 text-xs sm:text-sm">
        <p className="font-bold flex items-center gap-2 text-emerald-800 dark:text-emerald-300 text-sm">
          <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>Our Unwavering Sacred Commitment</span>
        </p>
        <p className="leading-relaxed">
          Your spiritual walk with God is holy and deeply personal. We never sell your personal information, never display advertising, never track your behavioral profile across the web, and never use your private prayers to train public foundational AI models.
        </p>
      </div>

      {/* Detailed Covenant Articles */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-8 text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)] shadow-xs">
        {/* Article 1 */}
        <section className="space-y-2.5">
          <h2 className="font-serif font-bold text-base sm:text-lg text-[var(--text-primary)] flex items-center gap-2">
            <Database className="w-5 h-5 text-[var(--accent-gold)]" />
            <span>1. Local-First Architecture & Sovereign Data Ownership</span>
          </h2>
          <p>
            My Bible Buddy is engineered on a sovereign, local-first paradigm. All your Bible reading highlights, study bookmarks, voice recordings, personal prayer notes, and customized daily goals reside directly in your browser or device storage via IndexedDB (<code className="px-1.5 py-0.5 rounded bg-[var(--bg-secondary)] text-[var(--text-primary)] font-mono text-xs">selah_db_v1</code>).
          </p>
          <p>
            You own 100% of your data. You may download a full JSON archive of your entire spiritual portfolio at any time via Settings, with zero lock-in.
          </p>
        </section>

        {/* Article 2 */}
        <section className="space-y-2.5">
          <h2 className="font-serif font-bold text-base sm:text-lg text-[var(--text-primary)] flex items-center gap-2">
            <EyeOff className="w-5 h-5 text-[var(--accent-gold)]" />
            <span>2. Scripture Companion & AI Fellowship Privacy</span>
          </h2>
          <p>
            Conversations with Scripture Companion (Selah) are processed strictly to deliver immediate, personalized spiritual encouragement and biblical references. We uphold pastoral confidentiality:
          </p>
          <ul className="list-disc list-inside space-y-1 ps-2 text-[var(--text-secondary)]">
            <li>Conversations are never shared with advertising networks or third-party marketers.</li>
            <li>Your reflections are never ingested into public foundational AI training datasets.</li>
            <li>You can clear all past chat history with a single tap at any time in Settings.</li>
          </ul>
        </section>

        {/* Article 3 */}
        <section className="space-y-2.5">
          <h2 className="font-serif font-bold text-base sm:text-lg text-[var(--text-primary)] flex items-center gap-2">
            <Shield className="w-5 h-5 text-[var(--accent-gold)]" />
            <span>3. Microphone & Spoken Audio Privacy</span>
          </h2>
          <p>
            Microphone access is requested exclusively when you explicitly tap to record a spoken voice note or dictate a chat message. Audio streams are converted to text locally or transmitted securely over encrypted channels for neural speech synthesis. Audio is never recorded in the background or retained for unauthorized purposes.
          </p>
        </section>

        {/* Article 4 */}
        <section className="space-y-2.5">
          <h2 className="font-serif font-bold text-base sm:text-lg text-[var(--text-primary)] flex items-center gap-2">
            <Heart className="w-4 h-4 text-[var(--accent-gold)]" />
            <span>4. Zero Advertising & Pure Sanctuary Experience</span>
          </h2>
          <p>
            We believe an environment of prayer must be free from distractions and monetization. There are no sponsored posts, banner ads, tracking cookies, or tracking pixels anywhere inside My Bible Buddy.
          </p>
        </section>

        {/* Article 5 */}
        <section className="space-y-2.5">
          <h2 className="font-serif font-bold text-base sm:text-lg text-[var(--text-primary)] flex items-center gap-2">
            <FileText className="w-5 h-5 text-[var(--accent-gold)]" />
            <span>5. Account Deletion & Complete Purge</span>
          </h2>
          <p>
            You have the unconditional right to be forgotten. Under Settings &rarr; Data Management, tapping &ldquo;Clear All Sanctuary Data&rdquo; completely purges your local database, audio playlists, progress, and account profile permanently from your device.
          </p>
        </section>

        {/* Contact & Governance */}
        <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
          <span className="flex items-center gap-1.5">
            <Check className="w-4 h-4 text-emerald-500" />
            <span>Policy Version 2.4 · Effective October 2026</span>
          </span>
          <Link
            href="/settings"
            className="font-bold text-[var(--accent-gold)] hover:underline"
          >
            Manage Your Privacy in Settings &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
