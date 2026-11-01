'use client';

import React from 'react';
import { Shield, ShieldCheck, Lock, Heart, Database, EyeOff, FileText, X, Check } from 'lucide-react';

interface PrivacyPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PrivacyPolicyModal({ isOpen, onClose }: PrivacyPolicyModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-in fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[85vh] rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-2xl overflow-hidden flex flex-col anim-modal-in"
      >
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 bg-[var(--bg-secondary)]/50">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-lg sm:text-xl text-[var(--text-primary)]">
                Privacy Policy & Sacred Trust Covenant
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Our inviolable commitment to your spiritual confidentiality and data sovereignty.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
            aria-label="Close Privacy Policy"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)] font-reading-sans">
          {/* Summary Box */}
          <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200 space-y-1.5 text-xs font-medium">
            <p className="font-bold flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
              <Lock className="w-4 h-4" />
              <span>Sacred Covenant Guarantee</span>
            </p>
            <p className="leading-relaxed">
              Your prayers, Bible highlights, spoken voice notes, and conversations with Scripture Companion are sacred. We never sell your personal information, never serve advertisements, and never expose your private walk with God.
            </p>
          </div>

          {/* Section 1 */}
          <div className="space-y-2">
            <h3 className="font-serif font-bold text-sm sm:text-base text-[var(--text-primary)] flex items-center gap-2">
              <Database className="w-4 h-4 text-[var(--accent-gold)]" />
              <span>1. Local-First Storage & Complete Data Sovereignty</span>
            </h3>
            <p>
              My Bible Buddy operates on a private, local-first architecture. All your spiritual journals, spoken voice recordings, reading progress, and custom highlights are stored securely within your device’s local private database (<code className="px-1.5 py-0.5 rounded bg-[var(--bg-secondary)] text-[var(--text-primary)] font-mono text-[11px]">selah_db_v1</code> via IndexedDB). You maintain 100% control over your spiritual archive, with one-click full backup export and one-click data deletion options in Settings.
            </p>
          </div>

          {/* Section 2 */}
          <div className="space-y-2">
            <h3 className="font-serif font-bold text-sm sm:text-base text-[var(--text-primary)] flex items-center gap-2">
              <EyeOff className="w-4 h-4 text-[var(--accent-gold)]" />
              <span>2. Scripture Companion & AI Fellowship Privacy</span>
            </h3>
            <p>
              When you fellowship with Scripture Companion (Selah), your questions and reflections are processed strictly to generate immediate, caring pastoral responses and scriptural cross-references. Your confidential spiritual conversations are never used to train public generative models and are never shared with advertising brokers or commercial data harvesters.
            </p>
          </div>

          {/* Section 3 */}
          <div className="space-y-2">
            <h3 className="font-serif font-bold text-sm sm:text-base text-[var(--text-primary)] flex items-center gap-2">
              <Shield className="w-4 h-4 text-[var(--accent-gold)]" />
              <span>3. Voice Notes & Microphone Permissions</span>
            </h3>
            <p>
              Microphone access is requested strictly when you choose to dictate a prayer note, record a spoken Bible meditation, or speak directly to Scripture Companion. Voice audio is processed locally on your device or via secure neural voice synthesis. Audio data is never collected or analyzed in the background.
            </p>
          </div>

          {/* Section 4 */}
          <div className="space-y-2">
            <h3 className="font-serif font-bold text-sm sm:text-base text-[var(--text-primary)] flex items-center gap-2">
              <Heart className="w-4 h-4 text-[var(--accent-gold)]" />
              <span>4. Zero Advertising & No Third-Party Tracking</span>
            </h3>
            <p>
              The sanctuary of prayer must remain free from commercial intrusion. My Bible Buddy contains zero third-party marketing trackers, zero behavioral advertising pixels, and zero data monetization schemes.
            </p>
          </div>

          {/* Section 5 */}
          <div className="space-y-2">
            <h3 className="font-serif font-bold text-sm sm:text-base text-[var(--text-primary)] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[var(--accent-gold)]" />
              <span>5. Account Deletion & Right to Be Forgotten</span>
            </h3>
            <p>
              You have the unconditional right to erase all your data at any time. Tapping &ldquo;Clear All Sanctuary Data&rdquo; in Settings irreversibly purges your account, local notes, audio playlist, and cache from your device immediately.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <Check className="w-3.5 h-3.5 text-emerald-500" />
            <span>Updated October 2026 · Built with Sacred Reverence</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl btn-sanctuary text-white text-xs font-bold shadow-xs tactile-press"
          >
            I Understand & Agree
          </button>
        </div>
      </div>
    </div>
  );
}
