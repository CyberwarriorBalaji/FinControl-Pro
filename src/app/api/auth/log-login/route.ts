import { NextResponse } from 'next/server';
import { getCurrentUserWithRole } from '@/lib/auth-helper';
import { logAudit } from '@/lib/audit';

export async function POST() {
  const ctx = await getCurrentUserWithRole();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  await logAudit(ctx.user.id, ctx.user.email, 'LOGIN', 'User signed in');
  return NextResponse.json({ ok: true });
}
