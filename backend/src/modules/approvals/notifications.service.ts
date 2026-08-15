/**
 * Notification service for sending WhatsApp & Email alerts to salon owners.
 *
 * WhatsApp goes through WaSenderAPI (https://wasenderapi.com) — an unofficial
 * gateway that sends from a real WhatsApp number connected via QR scan (like
 * WhatsApp Web), rather than Meta's official Business Cloud API. That trades
 * away Meta's template-approval/business-verification hassle for a small
 * risk: automating a WhatsApp number this way is against WhatsApp's Terms of
 * Service, so a heavily-used number can get banned. Acceptable for our
 * transactional-notification volume, but worth knowing.
 *
 * Falls back to logging to console when WASENDER_API_KEY isn't set (e.g. dev).
 *
 * Required env vars for production:
 *   WASENDER_API_KEY=   (from your WaSenderAPI dashboard)
 *   EMAIL_FROM=support@parlourghar.com
 *   RESEND_API_KEY=   (or equivalent)
 */

const WASENDER_SEND_URL = "https://www.wasenderapi.com/api/send-message";

export interface ApprovalNotificationInput {
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string | null;
  salonName: string;
}

/**
 * Local "03xx-xxxxxxx" (or already-international) → E.164 "+92xxxxxxxxxx",
 * the format WaSenderAPI's `to` field requires. Mirrors the frontend's
 * toWhatsAppDigits() (used for wa.me links) but with the leading "+".
 */
function toE164Pk(phone: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `92${digits.slice(1)}`;
  else if (!digits.startsWith("92")) digits = `92${digits}`;
  return `+${digits}`;
}

// Shared low-level sender — posts to WaSenderAPI (or logs to console as a
// dev-mode stand-in when no API key is configured yet).
async function sendWhatsApp(phone: string | null, message: string, logLabel: string): Promise<boolean> {
  const apiKey = process.env.WASENDER_API_KEY;

  if (!phone?.trim()) {
    console.log(`[NOTIFICATION][WHATSAPP][${logLabel}] Skipped — no phone number on file.`);
    return false;
  }

  if (!apiKey) {
    console.log(`[NOTIFICATION][WHATSAPP][${logLabel}] To ${phone}: ${message}`);
    return true; // pretend success in dev
  }

  const to = toE164Pk(phone);

  try {
    const response = await fetch(WASENDER_SEND_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ to, text: message }),
    });

    const body: { success?: boolean; data?: { msgId?: number } } | null = await response.json().catch(() => null);
    if (!response.ok || body?.success === false) {
      console.error(`[WHATSAPP][${logLabel}] Failed to send to ${phone}:`, body ?? response.statusText);
      return false;
    }

    console.log(`[WHATSAPP][${logLabel}] Sent to ${phone} (msgId: ${body?.data?.msgId ?? "?"})`);
    return true;
  } catch (err) {
    console.error(`[WHATSAPP][${logLabel}] Error sending to ${phone}:`, err);
    return false;
  }
}

/**
 * Sends a WhatsApp message to the salon owner confirming their registration
 * was submitted and is now waiting on admin review — sent the moment
 * onboarding step 3 (the final step) is completed.
 */
export async function sendWhatsAppSubmitted(data: ApprovalNotificationInput): Promise<boolean> {
  const message = `📋 *ParlourGhar*: Registration Received!\n\nDear ${data.ownerName},\n\nThank you for registering *"${data.salonName}"* with ParlourGhar. ✅\n\nYour parlour profile has been submitted successfully and is now with our admin team for review. This usually takes 24–48 hours.\n\nWe'll send you a confirmation message right here on WhatsApp the moment your parlour is approved and ready to start accepting bookings.\n\nThank you for your patience!\nTeam ParlourGhar`;
  return sendWhatsApp(data.ownerPhone, message, "SUBMITTED");
}

/**
 * Sends a WhatsApp message to the salon owner advising them their registration
 * has been approved and they can now log in.
 */
export async function sendWhatsAppApproval(data: ApprovalNotificationInput): Promise<boolean> {
  const message = `🎉 *ParlourGhar*: Registration Approved!\n\nDear ${data.ownerName},\n\nYour salon *"${data.salonName}"* has been approved by our team! ✅\n\nYou can now log in to your account and start accepting bookings.\n\n👉 ${process.env.API_URL ?? "http://localhost:3000"}/parlour/dashboard\n\nWelcome aboard!\nTeam ParlourGhar`;
  return sendWhatsApp(data.ownerPhone, message, "APPROVAL");
}

/**
 * Sends an email to the salon owner advising them their registration has been
 * approved and they can now log in.
 */
export async function sendEmailApproval(data: ApprovalNotificationInput): Promise<boolean> {
  const subject = `🎉 ${data.salonName}: Registration Approved on ParlourGhar!`;
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Segoe UI', system-ui, sans-serif; background: #FAF7F2; margin: 0; padding: 0; }
    .container { max-width: 560px; margin: 0 auto; padding: 32px 20px; }
    .card { background: #ffffff; border-radius: 16px; padding: 32px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
    .header { text-align: center; margin-bottom: 24px; }
    .badge { display: inline-block; background: #B76E79; color: white; font-size: 12px; font-weight: 600; padding: 4px 14px; border-radius: 20px; margin-bottom: 12px; }
    h1 { color: #2C2C2C; font-size: 22px; font-weight: 800; margin: 0; }
    p { color: #666666; font-size: 14px; line-height: 1.7; margin: 12px 0; }
    .btn { display: inline-block; background: linear-gradient(135deg, #B76E79, #E88292); color: white; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 28px; border-radius: 12px; margin: 16px 0; }
    .footer { text-align: center; margin-top: 24px; font-size: 12px; color: #999999; }
    .divider { border: none; border-top: 1px solid #F4E1D2; margin: 20px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="card">
      <div class="header">
        <div class="badge">✓ Approved</div>
        <h1>Welcome to ParlourGhar, ${data.ownerName}! 🎉</h1>
      </div>

      <p>Great news! Your salon <strong>"${data.salonName}"</strong> has been reviewed and <strong>approved</strong> by our team.</p>

      <p>You can now log in to your ParlourGhar account and start:</p>
      <p style="padding-left: 16px;">
        ✅ Managing your services &amp; pricing<br>
        ✅ Viewing &amp; accepting bookings<br>
        ✅ Managing your staff roster<br>
        ✅ Tracking your earnings
      </p>

      <div style="text-align: center;">
        <a href="${process.env.API_URL ?? "http://localhost:3000"}/parlour/dashboard" class="btn">
          Go to Dashboard
        </a>
      </div>

      <hr class="divider" />

      <p style="font-size: 13px; color: #999;">
        If you have any questions, reply to this email or reach out via WhatsApp at 021-34567890.
      </p>

      <p style="font-size: 13px; color: #999; margin-top: 4px;">
        Warmly,<br />
        <strong style="color: #B76E79;">Team ParlourGhar</strong>
      </p>
    </div>

    <div class="footer">
      ParlourGhar · Clifton Block 4, Karachi<br />
      This is a transactional email about your salon registration.
    </div>
  </div>
</body>
</html>
  `.trim();

  // EMAIL_FROM may be set as a bare address ("noreply@parlourghar.com") or as a
  // full display-name string ("ParlourGhar <noreply@parlourghar.com>"). Normalize
  // so the `from` field is always valid — wrapping it again would produce
  // "ParlourGhar <ParlourGhar <...>>" which Resend rejects.
  const rawFrom = process.env.EMAIL_FROM?.trim() || "noreply@parlourghar.com";
  const from = /<[^>]+@[^>]+>/.test(rawFrom) ? rawFrom : `ParlourGhar <${rawFrom}>`;

  // Attempt to send via Resend if configured
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${resendKey}`,
        },
        body: JSON.stringify({
          from,
          to: data.ownerEmail,
          subject,
          html,
        }),
      });

      if (!response.ok) {
        console.error(`[EMAIL] Failed to send to ${data.ownerEmail}:`, await response.text());
        return false;
      }

      console.log(`[EMAIL] Sent approval to ${data.ownerEmail}`);
      return true;
    } catch (err) {
      console.error(`[EMAIL] Error sending to ${data.ownerEmail}:`, err);
      return false;
    }
  }

  // Fallback: log to console
  console.log(`[NOTIFICATION][EMAIL] To ${data.ownerEmail}: ${subject}`);
  console.log(`[NOTIFICATION][EMAIL] HTML body:\n${html.substring(0, 300)}...`);
  return true;
}

/**
 * Sends both WhatsApp and Email approval notifications to the salon owner.
 */
export async function sendApprovalNotifications(data: ApprovalNotificationInput): Promise<{ whatsapp: boolean; email: boolean }> {
  const [whatsapp, email] = await Promise.all([
    sendWhatsAppApproval(data),
    sendEmailApproval(data),
  ]);
  return { whatsapp, email };
}
