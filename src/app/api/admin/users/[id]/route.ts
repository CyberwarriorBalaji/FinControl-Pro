import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserWithRole } from '@/lib/auth-helper';
import { createAdminClient } from '@/lib/supabase/admin';
import { logAudit } from '@/lib/audit';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const ctx = await getCurrentUserWithRole();
  if (!ctx || ctx.profile.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  if (id === ctx.user.id) {
    return NextResponse.json(
      { error: 'You cannot delete your own admin account.' },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: targetProfile } = await admin
    .from('profiles')
    .select('email')
    .eq('id', id)
    .maybeSingle();

  const { error } = await admin.auth.admin.deleteUser(id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logAudit(
    ctx.user.id,
    ctx.user.email,
    'DELETE_USER',
    `Deleted user: ${targetProfile?.email || id}`
  );

  return NextResponse.json({ deleted: true });
}
