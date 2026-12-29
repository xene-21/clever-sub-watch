import crypto from 'crypto';

const RESEND_API_URL = 'https://api.resend.com/emails';
const OTP_SECRET = process.env.JWT_SECRET || 'subpilot_otp_secret';

export function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtpCode(email: string, code: string): string {
  return crypto
    .createHmac('sha256', OTP_SECRET)
    .update(`${email.trim().toLowerCase()}:${code.trim()}`)
    .digest('hex');
}

export async function sendOtpEmail(toEmail: string, code: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('Email OTP is not configured on the server (missing RESEND_API_KEY).');
  }

  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() || 'SubPilot <onboarding@resend.dev>';

  const res = await fetch(RESEND_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [toEmail],
      subject: `${code} is your SubPilot sign-in code`,
      html: `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#080D16;color:#F8FAFC;padding:32px 24px;border-radius:16px;max-width:440px;margin:0 auto;">
          <div style="color:#D9BA73;font-size:18px;font-weight:800;margin-bottom:16px;">SubPilot</div>
          <h1 style="font-size:20px;margin:0 0 8px;">Your verification code</h1>
          <p style="color:#94A3B8;font-size:14px;line-height:1.5;margin:0 0 24px;">
            Enter this 6-digit code in the app to continue. It expires in 10 minutes.
          </p>
          <div style="background:#0E1420;border:1px solid rgba(217,186,115,0.35);border-radius:12px;padding:18px;text-align:center;font-size:30px;font-weight:800;letter-spacing:8px;color:#D9BA73;">
            ${code}
          </div>
          <p style="color:#64748B;font-size:12px;margin:20px 0 0;">
            If you didn't request this code, you can safely ignore this email.
          </p>
        </div>
      `,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Failed to send OTP email (${res.status}): ${errText.slice(0, 200)}`);
  }
}
