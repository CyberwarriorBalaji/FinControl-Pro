import { NextResponse } from 'next/server';
import { getCurrentUserWithRole } from '@/lib/auth-helper';

export async function GET() {
  const ctx = await getCurrentUserWithRole();
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json({ data: ctx.profile });
}
