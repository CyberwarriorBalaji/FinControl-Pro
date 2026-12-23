import { NextResponse } from 'next/server';
import { getCurrentUserWithRole } from '@/lib/auth-helper';
import { createAdminClient } from '@/lib/supabase/admin';
import type { FinanceSummary } from '@/types/finance';

export async function GET() {
  const ctx = await getCurrentUserWithRole();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: settings } = await admin
    .from('system_settings')
    .select('rent_percentage')
    .eq('id', 1)
    .maybeSingle();

  const rentPercentage = Number(settings?.rent_percentage ?? 10);

  let query = admin.from('transactions').select('amount, type');
  if (ctx.profile.role !== 'admin') {
    query = query.eq('user_id', ctx.user.id);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const summary = (data ?? []).reduce<FinanceSummary>(
    (acc, row) => {
      const value = Number(row.amount);
      if (row.type === 'income') acc.totalIncome += value;
      else if (row.type === 'rent') acc.totalRent += value;
      else acc.totalExpense += value;
      acc.count += 1;
      return acc;
    },
    {
      totalIncome: 0,
      totalRent: 0,
      totalExpense: 0,
      calculatedRent: 0,
      rentPercentage,
      balance: 0,
      count: 0,
    }
  );

  summary.calculatedRent = (summary.totalIncome * rentPercentage) / 100;
  summary.balance = summary.totalIncome - summary.totalRent - summary.totalExpense;

  return NextResponse.json({ data: summary });
}
