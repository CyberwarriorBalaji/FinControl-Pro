import nodemailer from 'nodemailer';

export function createTransporter() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, ''),
    },
  });
}

export async function sendOtpEmail(toEmail: string, otp: string) {
  const transporter = createTransporter();

  await transporter.sendMail({
    from: `"FinControl Pro" <${process.env.GMAIL_USER}>`,
    to: toEmail,
    subject: 'Your FinControl Pro Password Reset OTP',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <h2 style="color: #111827; margin-top: 0;">Password Reset Code</h2>
        <p style="color: #4b5563;">Use the 6-digit OTP below to reset your FinControl Pro password. This code expires in <strong>10 minutes</strong>.</p>
        <div style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #2563eb; text-align: center; padding: 16px; background: #eff6ff; border-radius: 8px; margin: 20px 0;">
          ${otp}
        </div>
        <p style="color: #6b7280; font-size: 12px;">If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });
}
