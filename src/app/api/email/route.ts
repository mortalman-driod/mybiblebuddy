import { NextResponse } from 'next/server';

interface EmailRequestBody {
  id?: string;
  recipientEmail: string;
  recipientName?: string;
  subject: string;
  category: string;
  bodyText: string;
  bodyHtml?: string;
  sentAt?: number;
  metadata?: Record<string, unknown>;
}

// In-memory server-side fallback buffer for diagnostics
const serverEmailLogs: Array<EmailRequestBody & { status: string; provider: string; deliveredAt: number }> = [];

export async function POST(req: Request) {
  try {
    const body: EmailRequestBody = await req.json();

    if (!body.recipientEmail || !body.subject || !body.bodyText) {
      return NextResponse.json(
        { error: 'recipientEmail, subject, and bodyText are required' },
        { status: 400 }
      );
    }

    const resendApiKey = process.env.RESEND_API_KEY;
    let status: 'sent' | 'simulated' | 'failed' = 'simulated';
    let provider: 'resend' | 'client-dispatch' | 'in-app-relay' = 'in-app-relay';
    let externalId: string | undefined;

    // If Resend API Key is configured in environment, dispatch actual live email!
    if (resendApiKey) {
      try {
        const resendRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'My Bible Buddy <onboarding@resend.dev>',
            to: [body.recipientEmail],
            subject: body.subject,
            text: body.bodyText,
            html: body.bodyHtml,
          }),
        });

        if (resendRes.ok) {
          const resendData = await resendRes.json();
          status = 'sent';
          provider = 'resend';
          externalId = resendData.id;
        } else {
          status = 'simulated';
          provider = 'in-app-relay';
        }
      } catch {
        status = 'simulated';
        provider = 'in-app-relay';
      }
    }

    const logEntry = {
      ...body,
      status,
      provider,
      deliveredAt: Date.now(),
      externalId,
    };

    serverEmailLogs.unshift(logEntry);
    if (serverEmailLogs.length > 50) serverEmailLogs.pop();

    return NextResponse.json({
      ok: true,
      status,
      provider,
      externalId,
      deliveredAt: logEntry.deliveredAt,
      message: `Email logged successfully (${status})`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to dispatch email' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    count: serverEmailLogs.length,
    logs: serverEmailLogs,
  });
}
