import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import { logAudit } from '@/lib/audit';

function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const otp = String(body.otp || '').trim();
    const newPassword = String(body.newPassword || '');

    if (!email || !otp || newPassword.length < 6) {
      return NextResponse.json(
        { error: 'Email, 6-digit OTP, and password (min 6 chars) are required.' },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data: otpRecord, error: fetchError } = await admin
      .from('password_reset_otps')
      .select('*')
      .eq('email', email)
      .eq('used', false)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (fetchError || !otpRecord) {
      return NextResponse.json(
        { error: 'Invalid or expired OTP. Please request a new code.' },
        { status: 400 }
      );
    }

    if (new Date(otpRecord.expires_at).getTime() < Date.now()) {
      return NextResponse.json(
        { error: 'OTP has expired. Please request a new code.' },
        { status: 400 }
      );
    }

    if (otpRecord.otp_hash !== hashOtp(otp)) {
      return NextResponse.json({ error: 'Incorrect OTP code.' }, { status: 400 });
    }

    const { data: usersData, error: listError } = await admin.auth.admin.listUsers();
    if (listError) {
      return NextResponse.json({ error: listError.message }, { status: 500 });
    }

    const targetUser = usersData.users.find(
      (u) => u.email?.toLowerCase() === email
    );
    if (!targetUser) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    const { error: updateError } = await admin.auth.admin.updateUserById(
      targetUser.id,
      { password: newPassword }
    );
    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    await admin
      .from('password_reset_otps')
      .update({ used: true })
      .eq('id', otpRecord.id);

    await logAudit(targetUser.id, email, 'PASSWORD_RESET', 'Password reset via OTP');

    return NextResponse.json({
      success: true,
      message: 'Password updated successfully! You can now sign in.',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Password reset failed.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
