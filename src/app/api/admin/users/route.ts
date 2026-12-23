import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserWithRole } from '@/lib/auth-helper';
import { createAdminClient } from '@/lib/supabase/admin';
import { logAudit } from '@/lib/audit';

export async function GET() {
  const ctx = await getCurrentUserWithRole();
  if (!ctx || ctx.profile.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ data });
}

export async function POST(req: NextRequest) {
  const ctx = await getCurrentUserWithRole();
  if (!ctx || ctx.profile.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const body = await req.json();
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  const fullName = String(body.full_name || '').trim() || email;
  const role = body.role === 'admin' ? 'admin' : 'user';

  if (!email || password.length < 6) {
    return NextResponse.json(
      { error: 'Valid email and password (min 6 chars) required.' },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  if (createError || !created.user) {
    return NextResponse.json(
      { error: createError?.message || 'Could not create user.' },
      { status: 400 }
    );
  }

  await admin.from('profiles').upsert({
    id: created.user.id,
    email,
    full_name: fullName,
    role,
  });

  await logAudit(
    ctx.user.id,
    ctx.user.email,
    'ADD_USER',
    `Added ${email} (${role})`
  );

  return NextResponse.json({ success: true, id: created.user.id }, { status: 201 });
}
