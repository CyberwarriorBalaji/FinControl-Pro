import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import { sendOtpEmail } from '@/lib/mailer';

function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Valid email is required.' }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: usersData, error: listError } = await admin.auth.admin.listUsers();
    if (listError) {
      return NextResponse.json({ error: listError.message }, { status: 500 });
    }

    const userExists = usersData.users.some(
      (u) => u.email?.toLowerCase() === email
    );
    if (!userExists) {
      return NextResponse.json(
        { error: 'No account found with that email.' },
        { status: 404 }
      );
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = hashOtp(otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    await admin
      .from('password_reset_otps')
      .update({ used: true })
      .eq('email', email)
      .eq('used', false);

    const { error: insertError } = await admin
      .from('password_reset_otps')
      .insert({ email, otp_hash: otpHash, expires_at: expiresAt, used: false });

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    await sendOtpEmail(email, otp);

    return NextResponse.json({
      success: true,
      message: 'A 6-digit OTP has been sent to your email.',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to send OTP.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
