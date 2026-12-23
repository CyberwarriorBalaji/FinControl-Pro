import { createServerSupabase } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import type { UserProfile } from '@/types/finance';

export async function getCurrentUserWithRole(): Promise<{
  user: { id: string; email: string };
  profile: UserProfile;
} | null> {
  const supabase = await createServerSupabase();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user || !user.email) {
    return null;
  }

  const admin = createAdminClient();
  const { data: existingProfile } = await admin
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (existingProfile) {
    return {
      user: { id: user.id, email: user.email },
      profile: existingProfile as UserProfile,
    };
  }

  // Create default profile if missing
  const { data: created } = await admin
    .from('profiles')
    .insert({
      id: user.id,
      email: user.email,
      full_name: user.user_metadata?.full_name || user.email,
      role: 'user',
    })
    .select()
    .single();

  return {
    user: { id: user.id, email: user.email },
    profile: (created as UserProfile) ?? {
      id: user.id,
      email: user.email,
      full_name: user.email,
      role: 'user',
      created_at: new Date().toISOString(),
    },
  };
}
