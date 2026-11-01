import { NextResponse } from 'next/server';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabase-admin';

const SyncRecordSchema = z.object({
  id: z.string().min(1).max(128),
  kind: z.enum([
    'notes',
    'highlights',
    'bookmarks',
    'progress',
    'settings',
    'meditationSessions',
    'alarms',
    'growthTracks',
  ]),
  payload: z.record(z.unknown()),
  updatedAt: z.number().int().nonnegative(),
  deletedAt: z.number().int().nonnegative().optional(),
});

const SyncPushBodySchema = z.object({
  userId: z.string().optional().default('anonymous'),
  records: z.array(SyncRecordSchema).max(500),
});

export async function POST(request: Request) {
  try {
    const json: unknown = await request.json();
    const parsed = SyncPushBodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid sync payload', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { records, userId } = parsed.data;
    const now = Date.now();

    // Persist to Supabase sync_records table
    if (records.length > 0) {
      try {
        const rows = records.map((r) => ({
          id: r.id,
          user_id: userId,
          kind: r.kind,
          payload: r.payload,
          updated_at: r.updatedAt,
          deleted_at: r.deletedAt ?? null,
        }));

        await supabaseAdmin
          .from('sync_records')
          .upsert(rows, { onConflict: 'id' });
      } catch (dbErr) {
        console.warn('Supabase sync upsert skipped/waiting for table setup:', dbErr);
      }
    }

    return NextResponse.json({
      ok: true,
      acceptedCount: records.length,
      serverCursor: now,
    });
  } catch {
    return NextResponse.json(
      { error: 'Malformed JSON body' },
      { status: 400 }
    );
  }
}
