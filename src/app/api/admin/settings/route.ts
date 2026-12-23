import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserWithRole } from '@/lib/auth-helper';
import { createAdminClient } from '@/lib/supabase/admin';
import { logAudit } from '@/lib/audit';

export async function GET() {
  const ctx = await getCurrentUserWithRole();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from('system_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({
    data: data ?? { id: 1, rent_percentage: 10, updated_at: new Date().toISOString(), updated_by: null },
  });
}

export async function PATCH(req: NextRequest) {
  const ctx = await getCurrentUserWithRole();
  if (!ctx || ctx.profile.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const body = await req.json();
  const rentPct = Number(body.rent_percentage);

  if (!Number.isFinite(rentPct) || rentPct < 0 || rentPct > 100) {
    return NextResponse.json(
      { error: 'Rent percentage must be between 0 and 100.' },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from('system_settings')
    .upsert({
      id: 1,
      rent_percentage: rentPct,
      updated_at: new Date().toISOString(),
      updated_by: ctx.user.email,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await logAudit(
    ctx.user.id,
    ctx.user.email,
    'UPDATE_RENT_PERCENTAGE',
    `Changed rent percentage to ${rentPct}%`
  );

  return NextResponse.json({ data });
}
