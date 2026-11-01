import { db, type EmailLogRecord, type ID } from '@/db/schema';

export interface SendEmailPayload {
  recipientEmail: string;
  recipientName?: string;
  subject: string;
  category: 'daily-bread' | 'prayer-affirmation' | 'reading-summary' | 'system' | 'welcome';
  bodyText: string;
  bodyHtml?: string;
  metadata?: Record<string, unknown>;
}

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `em-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Dispatches an email to a user and records an entry in the application email logger.
 */
export async function dispatchEmail(
  payload: SendEmailPayload
): Promise<EmailLogRecord> {
  const id: ID = generateUuid();
  const sentAt = Date.now();

  let status: EmailLogRecord['status'] = 'simulated';
  let provider: EmailLogRecord['provider'] = 'in-app-relay';

  // Try API route if available
  if (typeof window !== 'undefined') {
    try {
      const res = await fetch('/api/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, id, sentAt }),
      });
      if (res.ok) {
        const data = await res.json();
        status = data.status || 'sent';
        provider = data.provider || 'client-dispatch';
      }
    } catch {
      // Offline fallback: simulated local delivery
      status = 'simulated';
      provider = 'in-app-relay';
    }
  }

  const record: EmailLogRecord = {
    id,
    recipientEmail: payload.recipientEmail,
    recipientName: payload.recipientName,
    subject: payload.subject,
    category: payload.category,
    bodyText: payload.bodyText,
    bodyHtml: payload.bodyHtml,
    status,
    provider,
    sentAt,
    metadata: payload.metadata,
  };

  try {
    await db.emailLogs.put(record);
  } catch (err) {
    console.warn('Failed to store email log in IndexedDB:', err);
  }

  return record;
}

/**
 * Sends a Daily Faith Confession & Scripture Affirmation email.
 */
export async function sendDailyAffirmationEmail(
  userEmail: string,
  userName: string,
  day: number,
  title: string,
  declaration: string,
  scriptureRef: string
): Promise<EmailLogRecord> {
  const subject = `🕊️ Day ${day} Faith Confession: ${title} — My Bible Buddy`;
  const bodyText = `Shalom ${userName},

Here is your daily faith confession for Day ${day}:

"${declaration}"
— Scripture Anchor: ${scriptureRef}

Speak this aloud today over your life, home, and spirit.

May God's peace guard your heart today.
My Bible Buddy Sanctuary Team`;

  const bodyHtml = `
  <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; background: #0f0d0a; color: #faf7f2; padding: 32px; border-radius: 16px; border: 1px solid #b4833e;">
    <div style="text-align: center; border-bottom: 1px solid rgba(180,131,62,0.3); padding-bottom: 20px;">
      <h2 style="color: #fde68a; margin: 0; font-size: 24px; letter-spacing: 1px;">MY BIBLE BUDDY</h2>
      <p style="color: #d4a359; font-size: 11px; margin: 6px 0 0; text-transform: uppercase; letter-spacing: 2px;">Daily Faith Confession & Covenant Promise</p>
    </div>
    
    <div style="padding: 28px 0; text-align: center;">
      <span style="background: rgba(245,158,11,0.15); color: #fde68a; font-size: 11px; font-weight: bold; padding: 4px 12px; border-radius: 20px; border: 1px solid rgba(245,158,11,0.3);">
        Day ${day} of 365
      </span>
      <h3 style="color: #ffffff; font-size: 20px; margin: 16px 0 12px;">${title}</h3>
      <p style="font-style: italic; font-size: 16px; line-height: 1.7; color: #f5ede0; background: #1a1612; padding: 20px; border-radius: 12px; border-left: 4px solid #f59e0b;">
        “${declaration}”
      </p>
      <p style="color: #d4a359; font-weight: bold; font-size: 13px; margin-top: 14px;">
        Anchor: ${scriptureRef}
      </p>
    </div>

    <div style="text-align: center; border-top: 1px solid rgba(180,131,62,0.2); padding-top: 20px; font-size: 11px; color: #a19b8f;">
      <p>Sent with pastoral care from your personal sanctuary study desk.</p>
    </div>
  </div>`;

  return dispatchEmail({
    recipientEmail: userEmail,
    recipientName: userName,
    subject,
    category: 'prayer-affirmation',
    bodyText,
    bodyHtml,
    metadata: { day, title, scriptureRef },
  });
}

/**
 * Sends a welcome covenant message when a user signs up.
 */
export async function sendWelcomeCovenantEmail(
  userEmail: string,
  userName: string
): Promise<EmailLogRecord> {
  const subject = `🕊️ Welcome to My Bible Buddy, ${userName}!`;
  const bodyText = `Welcome to My Bible Buddy, ${userName}!

We rejoice with you as you begin this sacred journey of daily communion with the Holy Scriptures and 159 classical spiritual volumes.

Your account has been dedicated and your spiritual companion (Selah) is ready to walk with you in the Word.

Grace and peace be multiplied unto you,
My Bible Buddy Sanctuary Team`;

  return dispatchEmail({
    recipientEmail: userEmail,
    recipientName: userName,
    subject,
    category: 'welcome',
    bodyText,
    metadata: { isWelcome: true },
  });
}

/**
 * Retrieves all stored email logs, ordered by sentAt descending.
 */
export async function getEmailLogs(): Promise<EmailLogRecord[]> {
  try {
    return await db.emailLogs.orderBy('sentAt').reverse().toArray();
  } catch {
    return [];
  }
}

/**
 * Clears all email logs.
 */
export async function clearEmailLogs(): Promise<void> {
  try {
    await db.emailLogs.clear();
  } catch (err) {
    console.error('Failed to clear email logs:', err);
  }
}
