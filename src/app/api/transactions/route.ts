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
  let query = admin
    .from('transactions')
    .select('*')
    .order('occurred_on', { ascending: false })
    .order('created_at', { ascending: false });

  // Admins see all transactions; standard users see their own
  if (ctx.profile.role !== 'admin') {
    query = query.eq('user_id', ctx.user.id);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}

export async function POST(req: NextRequest) {
  const ctx = await getCurrentUserWithRole();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const amount = Number(body.amount);
  const type = String(body.type);

  if (!body.title?.trim() || !Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json(
      { error: 'Valid title and positive amount are required.' },
      { status: 400 }
    );
  }

  if (type !== 'income' && type !== 'rent' && type !== 'expense') {
    return NextResponse.json(
      { error: 'Type must be income, rent, or expense.' },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from('transactions')
    .insert({
      user_id: ctx.user.id,
      user_email: ctx.user.email,
      title: body.title.trim(),
      amount,
      type,
      category: body.category?.trim() || 'General',
      occurred_on: body.occurred_on || new Date().toISOString().slice(0, 10),
      notes: body.notes?.trim() || null,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logAudit(
    ctx.user.id,
    ctx.user.email,
    'ADD_TRANSACTION',
    `${type.toUpperCase()}: ${body.title.trim()} (${amount})`
  );

  return NextResponse.json({ data }, { status: 201 });
}
