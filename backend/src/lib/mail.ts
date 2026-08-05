/**
 * Transactional email service.
 *
 * Provider order: Resend (primary) → Nodemailer SMTP (fallback, if
 * configured) → dev console-log (last resort, dev only). There is no
 * hardcoded/demo OTP returned to clients — the recipient must check their
 * actual inbox (or, in dev without any provider configured, the server
 * console).
 *
 * Dev convenience: When no provider is configured/working and
 * EMAIL_DEV_FALLBACK=true (with NODE_ENV not "production"), the OTP is
 * logged to the server console instead of throwing, so the auth flow still
 * works in development. In production the send failure always surfaces as
 * an error, and the OTP is never logged.
 *
 * Environment variables:
 *   RESEND_API_KEY  — from resend.com/api-keys (primary provider)
 *   SMTP_HOST/PORT/SECURE/USER/PASS — fallback provider (Nodemailer)
 *   EMAIL_FROM      — sender address, e.g. "ParlourGhar <noreply@parlourghar.com>"
 */

import { createTransport, type Transporter } from "nodemailer";
import { Resend } from "resend";

let _resend: Resend | null = null;

function getResend(): Resend | null {
  if (_resend) return _resend;
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  _resend = new Resend(apiKey);
  return _resend;
}

let _transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (_transporter) return _transporter;

  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || "587", 10);
  const secure = process.env.SMTP_SECURE === "true";
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) return null;

  _transporter = createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });

  return _transporter;
}

function normalizeFrom(): string {
  const rawFrom = process.env.EMAIL_FROM?.trim() || "noreply@parlourghar.com";
  return /<[^>]+@[^>]+>/.test(rawFrom) ? rawFrom : `ParlourGhar <${rawFrom}>`;
}

function otpHtml(otp: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Segoe UI', system-ui, sans-serif; background: #FAF7F2; margin: 0; padding: 0; }
    .container { max-width: 520px; margin: 0 auto; padding: 32px 20px; }
    .card { background: #ffffff; border-radius: 16px; padding: 32px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
    .header { text-align: center; margin-bottom: 24px; }
    .badge { display: inline-block; background: #B76E79; color: white; font-size: 12px; font-weight: 600; padding: 4px 14px; border-radius: 20px; margin-bottom: 12px; }
    h1 { color: #2C2C2C; font-size: 22px; font-weight: 800; margin: 0; }
    p { color: #666666; font-size: 14px; line-height: 1.7; margin: 12px 0; }
    .otp { display: block; text-align: center; font-size: 36px; font-weight: 800; letter-spacing: 10px; color: #B76E79; background: #FDF2F4; border-radius: 12px; padding: 16px; margin: 20px 0; }
    .footer { text-align: center; margin-top: 24px; font-size: 12px; color: #999999; }
    .divider { border: none; border-top: 1px solid #F4E1D2; margin: 20px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="card">
      <div class="header">
        <div class="badge">Verify your email</div>
        <h1>Your ParlourGhar verification code</h1>
      </div>
      <p>Use the code below to verify your email address. It expires in <strong>2 minutes</strong>.</p>
      <span class="otp">${otp}</span>
      <p>If you didn't request this code, you can safely ignore this email.</p>
      <hr class="divider" />
      <p style="font-size: 13px; color: #999;">
        Warmly,<br />
        <strong style="color: #B76E79;">Team ParlourGhar</strong>
      </p>
    </div>
    <div class="footer">
      ParlourGhar · Clifton Block 4, Karachi<br />
      This is a transactional email about your account.
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Delivers one email: Resend first, then SMTP, then (dev only) a console
 * log. `required` controls what happens when every provider fails/is
 * unconfigured: OTP delivery must throw (the caller needs to know delivery
 * failed); best-effort transactional mail (e.g. approval notices) just logs
 * and returns so a notification hiccup never breaks the calling request.
 */
async function deliverEmail(
  to: string,
  subject: string,
  html: string,
  opts: { required: boolean; logLabel: string; devFallbackOtp?: string }
): Promise<void> {
  const from = normalizeFrom();
  const { required, logLabel, devFallbackOtp } = opts;
  const isDevFallback = process.env.EMAIL_DEV_FALLBACK === "true" && process.env.NODE_ENV !== "production";

  const fail = (reason: string): void => {
    if (isDevFallback) {
      console.warn(
        devFallbackOtp
          ? `[EMAIL] DEV FALLBACK — OTP for ${to} (logged instead of emailed; never happens in production): ${devFallbackOtp}`
          : `[EMAIL] DEV FALLBACK — ${logLabel} to ${to} not sent (${reason}); continuing anyway (dev only).`
      );
      return;
    }
    if (required) throw new Error(`Could not send the ${logLabel.toLowerCase()}. Please try again.`);
    console.warn(`[EMAIL] ${logLabel} to ${to} not sent: ${reason}`);
  };

  // 1) Resend — primary provider.
  const resend = getResend();
  if (resend) {
    try {
      const { error } = await resend.emails.send({ from, to, subject, html });
      if (error) throw new Error(error.message);
      console.log(`[EMAIL] ${logLabel} sent via Resend to ${to}`);
      return;
    } catch (err: any) {
      console.error(`[EMAIL] Resend failed for ${to}:`, err?.message ?? err);
      // fall through to SMTP
    }
  }

  // 2) Nodemailer SMTP — fallback.
  const transporter = getTransporter();
  if (transporter) {
    try {
      await transporter.sendMail({ from, to, subject, html });
      console.log(`[EMAIL] ${logLabel} sent via SMTP to ${to}`);
      return;
    } catch (err: any) {
      console.error(`[EMAIL] SMTP failed for ${to}:`, err?.message ?? err);
      fail(err?.message ?? "SMTP send failed");
      return;
    }
  }

  // 3) No provider configured at all.
  fail("no email provider configured (set RESEND_API_KEY or SMTP_*)");
}

/**
 * Sends a 6-digit OTP to the recipient's email. Throws on failure (unless
 * the dev fallback kicks in) so the auth flow can surface a meaningful error
 * — there is no hardcoded/demo OTP returned to the client.
 */
export async function sendOtpEmail(to: string, otp: string): Promise<void> {
  await deliverEmail(to, "Your ParlourGhar verification code", otpHtml(otp), {
    required: true,
    logLabel: "OTP",
    devFallbackOtp: otp,
  });
}

/**
 * Generic transactional email sender for non-OTP messages (approval notices,
 * booking confirmations, etc.). Best-effort — never throws, so a delivery
 * hiccup never fails the request that triggered the notification.
 */
export async function sendTransactionalEmail(to: string, subject: string, html: string): Promise<void> {
  await deliverEmail(to, subject, html, { required: false, logLabel: "Transactional email" });
}
