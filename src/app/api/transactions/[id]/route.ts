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
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from('transactions')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: 'Transaction not found.' }, { status: 404 });
  }

  if (ctx.profile.role !== 'admin' && existing.user_id !== ctx.user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { error } = await admin.from('transactions').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logAudit(
    ctx.user.id,
    ctx.user.email,
    'DELETE_TRANSACTION',
    `Deleted: ${existing.title} (${existing.amount})`
  );

  return NextResponse.json({ deleted: true });
}
