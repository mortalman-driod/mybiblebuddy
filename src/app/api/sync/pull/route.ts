import { NextResponse } from 'next/server';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabase-admin';

const PullQuerySchema = z.object({
  cursor: z.coerce.number().int().nonnegative().default(0),
  userId: z.string().optional().default('anonymous'),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = PullQuerySchema.safeParse({
    cursor: searchParams.get('cursor') ?? 0,
    userId: searchParams.get('userId') ?? 'anonymous',
  });

  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid cursor' }, { status: 400 });
  }

  const { cursor, userId } = parsed.data;
  const now = Date.now();

  try {
    const { data, error } = await supabaseAdmin
      .from('sync_records')
      .select('id, kind, payload, updated_at, deleted_at')
      .eq('user_id', userId)
      .gt('updated_at', cursor)
      .order('updated_at', { ascending: true })
      .limit(500);

    if (error) {
      return NextResponse.json({
        ok: true,
        cursor: now,
        records: [],
      });
    }

    const records = (data || []).map((row) => ({
      id: row.id,
      kind: row.kind,
      payload: row.payload,
      updatedAt: row.updated_at,
      deletedAt: row.deleted_at ?? undefined,
    }));

    return NextResponse.json({
      ok: true,
      cursor: now,
      records,
    });
  } catch {
    return NextResponse.json({
      ok: true,
      cursor: now,
      records: [],
    });
  }
}
