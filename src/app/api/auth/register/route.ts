import { NextResponse } from 'next/server';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabase-admin';

const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().optional().default('Friend'),
  autoOnboard: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  try {
    const json: unknown = await request.json();
    const parsed = RegisterSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid registration input', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { email, password, name, autoOnboard } = parsed.data;
    const normalizedEmail = email.trim().toLowerCase();
    const trimmedName = name.trim() || normalizedEmail.split('@')[0] || 'Friend';

    // Check if user already exists in Supabase Auth
    const { data: existingList } = await supabaseAdmin.auth.admin.listUsers();
    const alreadyExists = existingList?.users?.some(
      (u) => u.email?.toLowerCase() === normalizedEmail
    );

    if (alreadyExists) {
      if (autoOnboard) {
        // User was trying to log in, but supplied wrong password for an existing account
        return NextResponse.json(
          {
            error: 'Incorrect password for this account. Please double-check your password and try again.',
            userExists: true,
          },
          { status: 401 }
        );
      }

      return NextResponse.json(
        { error: 'An account with this email already exists. Please switch to Log In.', userExists: true },
        { status: 400 }
      );
    }

    // User is a first-time user -> create pre-confirmed account so they can enter immediately
    const { data: createData, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: normalizedEmail,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: trimmedName,
        name: trimmedName,
        onboarding_completed: false,
      },
    });

    if (createError || !createData.user) {
      return NextResponse.json(
        { error: createError?.message || 'Failed to create user account.' },
        { status: 400 }
      );
    }

    const newUser = createData.user;
    const nowIso = new Date().toISOString();

    // Upsert into Supabase public.profiles table
    // Set age_grade and spiritual_focus to null to mandate the onboarding questionnaire
    try {
      await supabaseAdmin.from('profiles').upsert(
        {
          id: newUser.id,
          email: normalizedEmail,
          name: trimmedName,
          avatar: 'bible',
          age_grade: null,
          daily_goal_mins: 15,
          preferred_translation: 'KJV',
          spiritual_focus: null,
          mentoring_style: 'warm-pastoral',
          created_at: nowIso,
          updated_at: nowIso,
        },
        { onConflict: 'id' }
      );
    } catch (profileErr) {
      console.warn('Profile insertion notice:', profileErr);
    }

    return NextResponse.json({
      ok: true,
      isNewUser: true,
      user: {
        id: newUser.id,
        email: newUser.email,
        name: trimmedName,
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown registration error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
