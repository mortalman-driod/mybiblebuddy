'use client';

import React, { useState, useEffect } from 'react';
import {
  Mail,
  Send,
  Trash2,
  X,
  CheckCircle2,
  Clock,
  Sparkles,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { db, type EmailLogRecord } from '@/db/schema';
import {
  getEmailLogs,
  clearEmailLogs,
  sendDailyAffirmationEmail,
} from '@/modules/email/email-service';
import { FAITH_CONFESSIONS_365 } from '@/modules/devotional/faith-confessions-365';

interface EmailLoggerModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail?: string;
  userName?: string;
}

export function EmailLoggerModal({
  isOpen,
  onClose,
  userEmail = 'believer@example.com',
  userName = 'Beloved of God',
}: EmailLoggerModalProps) {
  const [logs, setLogs] = useState<EmailLogRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [selectedLog, setSelectedLog] = useState<EmailLogRecord | null>(null);

  const loadLogs = async () => {
    setLoading(true);
    const recs = await getEmailLogs();
    setLogs(recs);
    setLoading(false);
  };

  useEffect(() => {
    if (isOpen) {
      void loadLogs();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSendTestAffirmation = async () => {
    setSendingTest(true);
    const today = new Date();
    const dayOfYear = Math.floor(
      (today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000
    );
    const confession =
      FAITH_CONFESSIONS_365[(dayOfYear - 1) % FAITH_CONFESSIONS_365.length] ??
      FAITH_CONFESSIONS_365[0];

    const rec = await sendDailyAffirmationEmail(
      userEmail,
      userName,
      confession.day,
      confession.title,
      confession.declaration,
      confession.scriptureRef
    );

    setSendingTest(false);
    setFeedback(`Sent today's faith confession email to ${userEmail}!`);
    void loadLogs();
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleClear = async () => {
    await clearEmailLogs();
    setLogs([]);
    setSelectedLog(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[var(--bg-elevated)] rounded-2xl border border-[var(--border-elevated)] p-6 space-y-5 shadow-2xl max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-base text-[var(--text-primary)]">
                Email Dispatch & Notification Logger
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Outgoing spiritual digests, faith confessions, and user emails
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-white hover:bg-[var(--bg-secondary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            onClick={handleSendTestAffirmation}
            disabled={sendingTest}
            className="px-3.5 py-2 rounded-xl btn-sanctuary-gold text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs disabled:opacity-50 tactile-press"
          >
            {sendingTest ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>Send Today's Affirmation to {userEmail}</span>
          </button>

          {logs.length > 0 && (
            <button
              onClick={handleClear}
              className="px-3 py-1.5 text-xs text-rose-500 hover:bg-rose-500/10 rounded-xl transition-colors inline-flex items-center gap-1 font-semibold"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear History</span>
            </button>
          )}
        </div>

        {feedback && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Logs Feed */}
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
          {loading ? (
            <div className="py-12 text-center text-xs text-[var(--text-muted)]">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-amber-500 mb-2" />
              Loading email activity logs...
            </div>
          ) : logs.length === 0 ? (
            <div className="py-12 text-center space-y-2 text-[var(--text-muted)] border border-dashed border-[var(--border-subtle)] rounded-xl">
              <Mail className="w-8 h-8 mx-auto opacity-40" />
              <p className="text-xs font-serif">No emails dispatched yet.</p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Click &ldquo;Send Today's Affirmation&rdquo; above to dispatch your first email!
              </p>
            </div>
          ) : (
            logs.map((log) => {
              const isSelected = selectedLog?.id === log.id;
              return (
                <div
                  key={log.id}
                  onClick={() => setSelectedLog(isSelected ? null : log)}
                  className={`p-3.5 rounded-xl border text-start transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? 'border-amber-500 bg-amber-500/10 shadow-xs'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-amber-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                      <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                        {log.subject}
                      </p>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-500 bg-emerald-500/15 px-2 py-0.5 rounded-full uppercase font-bold shrink-0">
                      {log.status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span className="truncate">To: {log.recipientEmail}</span>
                    <span className="shrink-0 flex items-center gap-1 font-mono text-[10px]">
                      <Clock className="w-3 h-3" />
                      {new Date(log.sentAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  {isSelected && (
                    <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2 anim-slide-down">
                      <p className="text-xs font-mono text-[var(--text-secondary)] bg-black/30 p-3 rounded-lg whitespace-pre-wrap leading-relaxed">
                        {log.bodyText}
                      </p>
                      <div className="text-[10px] text-[var(--text-muted)] font-mono flex items-center justify-between">
                        <span>Provider: {log.provider}</span>
                        <span>ID: {log.id}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
