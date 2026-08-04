/**
 * Transactional email service (Nodemailer + SMTP).
 *
 * OTP verification runs strictly over real email: if SMTP is configured,
 * codes are delivered via Nodemailer. There is no hardcoded/demo OTP
 * returned to clients — the recipient must check their actual inbox.
 *
 * Dev convenience: When SMTP isn't fully configured and
 * EMAIL_DEV_FALLBACK=true (with NODE_ENV not "production"), the OTP is
 * logged to the server console instead of throwing, so the auth flow still
 * works in development. In production the send failure always surfaces as
 * an error, and the OTP is never logged.
 *
 * Environment variables:
 *   SMTP_HOST       — e.g. smtp.gmail.com
 *   SMTP_PORT       — e.g. 587 (TLS) or 465 (SSL)
 *   SMTP_SECURE     — "true" for port 465, "false" for STARTTLS on 587
 *   SMTP_USER       — SMTP login username
 *   SMTP_PASS       — SMTP login password or app-specific password
 *   EMAIL_FROM      — sender address, e.g. "ParlourGhar <noreply@parlourghar.com>"
 *
 * Backwards-compatible: If RESEND_API_KEY is set and SMTP_HOST is not,
 * falls back to the Resend REST API so existing deployments aren't broken.
 */

import { createTransport, type Transporter } from "nodemailer";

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
 * Sends a 6-digit OTP to the recipient's email via Nodemailer SMTP.
 * Falls back to the legacy Resend REST API if SMTP is not configured.
 * Throws on failure so the auth flow can surface a meaningful error.
 */
export async function sendOtpEmail(to: string, otp: string): Promise<void> {
  const subject = "Your ParlourGhar verification code";
  const from = normalizeFrom();

  // Try Nodemailer SMTP first
  const transporter = getTransporter();
  if (transporter) {
    try {
      await transporter.sendMail({
        from,
        to,
        subject,
        html: otpHtml(otp),
      });
      console.log(`[EMAIL] OTP sent via SMTP to ${to}`);
      return;
    } catch (err: any) {
      console.error(`[EMAIL] SMTP failed for ${to}:`, err?.message ?? err);

      const isDevFallback =
        process.env.EMAIL_DEV_FALLBACK === "true" && process.env.NODE_ENV !== "production";
      if (isDevFallback) {
        console.warn(
          `[EMAIL] DEV FALLBACK — OTP for ${to} (logged instead of emailed; never happens in production): ${otp}`
        );
        return;
      }

      throw new Error("Could not send the verification email via SMTP. Please try again.");
    }
  }

  // Fallback to Resend REST API (legacy)
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) {
    console.warn(`[EMAIL] Neither SMTP nor RESEND_API_KEY configured — cannot email OTP to ${to}`);

    const isDevFallback =
      process.env.EMAIL_DEV_FALLBACK === "true" && process.env.NODE_ENV !== "production";
    if (isDevFallback) {
      console.warn(
        `[EMAIL] DEV FALLBACK — OTP for ${to} (logged instead of emailed; never happens in production): ${otp}`
      );
      return;
    }

    throw new Error("Email service is not configured. Please set SMTP or RESEND_API_KEY.");
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${resendKey}`,
    },
    body: JSON.stringify({ from, to, subject, html: otpHtml(otp) }),
  });

  if (!response.ok) {
    const body = await response.text();
    console.error(`[EMAIL] Resend failed for ${to}:`, body);

    const isDevFallback =
      process.env.EMAIL_DEV_FALLBACK === "true" && process.env.NODE_ENV !== "production";
    const isRecipientRestriction =
      response.status === 403 && body.includes("validation_error");
    if (isDevFallback && isRecipientRestriction) {
      console.warn(
        `[EMAIL] DEV FALLBACK — OTP for ${to} (logged instead of emailed; never happens in production): ${otp}`
      );
      return;
    }

    throw new Error("Could not send the verification email. Please try again.");
  }

  console.log(`[EMAIL] OTP sent via Resend to ${to}`);
}

/**
 * Generic transactional email sender for non-OTP messages (approval notices,
 * booking confirmations, etc.).
 */
export async function sendTransactionalEmail(to: string, subject: string, html: string): Promise<void> {
  const from = normalizeFrom();

  const transporter = getTransporter();
  if (transporter) {
    try {
      await transporter.sendMail({ from, to, subject, html });
      console.log(`[EMAIL] Transactional email sent via SMTP to ${to}`);
      return;
    } catch (err: any) {
      console.error(`[EMAIL] SMTP failed for transactional email to ${to}:`, err?.message ?? err);
      throw new Error("Could not send email. Please try again.");
    }
  }

  // Resend fallback
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) {
    console.warn(`[EMAIL] No email provider configured — skipping transactional email to ${to}`);
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${resendKey}`,
    },
    body: JSON.stringify({ from, to, subject, html }),
  });

  if (!response.ok) {
    const body = await response.text();
    console.error(`[EMAIL] Resend transactional email failed for ${to}:`, body);
  } else {
    console.log(`[EMAIL] Transactional email sent via Resend to ${to}`);
  }
}
