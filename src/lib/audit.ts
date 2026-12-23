import { createAdminClient } from '@/lib/supabase/admin';

export async function logAudit(
  actorId: string | null,
  actorEmail: string,
  action: string,
  details?: string
) {
  try {
    const admin = createAdminClient();
    await admin.from('audit_logs').insert({
      actor_id: actorId,
      actor_email: actorEmail,
      action,
      details: details ?? null,
    });
  } catch {
    // Do not block primary request if audit log fails
  }
}
