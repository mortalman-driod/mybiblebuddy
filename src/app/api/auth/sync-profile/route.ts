import { NextResponse } from 'next/server';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabase-admin';

const SyncProfileSchema = z.object({
  id: z.string().min(1),
  email: z.string().email().optional(),
  name: z.string().optional(),
  avatar: z.string().optional(),
  ageGrade: z.string().optional(),
  dailyGoalMins: z.number().int().positive().optional(),
  preferredTranslation: z.string().optional(),
  spiritualFocus: z.array(z.string()).optional(),
  mentoringStyle: z.string().optional(),
  hasCompletedOnboarding: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const json: unknown = await request.json();
    const parsed = SyncProfileSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid profile payload', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const {
      id,
      email,
      name,
      avatar,
      ageGrade,
      dailyGoalMins,
      preferredTranslation,
      spiritualFocus,
      mentoringStyle,
      hasCompletedOnboarding,
    } = parsed.data;

    // Check existing profile in Supabase
    const { data: existing } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    const nowIso = new Date().toISOString();

    const profileData: Record<string, unknown> = {
      id,
      updated_at: nowIso,
    };

    if (email) profileData.email = email;
    if (name) profileData.name = name;
    if (avatar) profileData.avatar = avatar;
    if (ageGrade) profileData.age_grade = ageGrade;
    if (dailyGoalMins) profileData.daily_goal_mins = dailyGoalMins;
    if (preferredTranslation) profileData.preferred_translation = preferredTranslation;
    if (spiritualFocus) profileData.spiritual_focus = spiritualFocus;
    if (mentoringStyle) profileData.mentoring_style = mentoringStyle;

    if (!existing) {
      profileData.created_at = nowIso;
    }

    const { data: savedProfile, error } = await supabaseAdmin
      .from('profiles')
      .upsert(profileData, { onConflict: 'id' })
      .select('*')
      .single();

    if (error) {
      console.error('Failed to sync profile in Supabase:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (hasCompletedOnboarding) {
      try {
        await supabaseAdmin.auth.admin.updateUserById(id, {
          user_metadata: { onboarding_completed: true },
        });
      } catch (metaErr) {
        console.warn('Metadata update notice:', metaErr);
      }
    }

    const isFirstTime =
      !savedProfile?.age_grade ||
      !Array.isArray(savedProfile?.spiritual_focus) ||
      savedProfile.spiritual_focus.length === 0;

    return NextResponse.json({
      ok: true,
      profile: savedProfile,
      isFirstTimeUser: isFirstTime,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown server error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
