/**
 * Low-level WhatsApp sender via WaSenderAPI (https://wasenderapi.com) — an
 * unofficial gateway that sends from a real WhatsApp number connected via QR
 * scan (like WhatsApp Web), rather than Meta's official Business Cloud API.
 * See notifications.service.ts's top-of-file comment for the tradeoffs.
 *
 * Shared by OTP delivery (auth.service.ts — verification codes now go out
 * over WhatsApp instead of email) and approval/registration notices
 * (notifications.service.ts), so there's exactly one place that knows the
 * WaSenderAPI request shape.
 *
 * Falls back to logging to console when WASENDER_API_KEY isn't set (e.g. dev).
 *
 * Required env var for production: WASENDER_API_KEY (from your WaSenderAPI dashboard)
 */

import { BadRequestError } from "../common/app-error";

const WASENDER_SEND_URL = "https://www.wasenderapi.com/api/send-message";

// The public site's own URL — NOT process.env.API_URL, which is this
// backend's own address. Every WhatsApp notice that links somewhere on the
// site (booking updates, approvals, etc.) builds its link off this.
export const FRONTEND_URL = process.env.FRONTEND_URL ?? "https://findparlour.com";

/** "Aug 20, 2026, 3:00 PM" in Karachi local time, for WhatsApp message bodies. */
export function formatKarachiDateTime(date: Date): string {
  return date.toLocaleString("en-US", {
    timeZone: "Asia/Karachi",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/**
 * Local "03xx-xxxxxxx" (or already-international) → E.164 "+92xxxxxxxxxx",
 * the format WaSenderAPI's `to` field requires. Mirrors the frontend's
 * toWhatsAppDigits() (used for wa.me links) but with the leading "+".
 */
export function toE164Pk(phone: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `92${digits.slice(1)}`;
  else if (!digits.startsWith("92")) digits = `92${digits}`;
  return `+${digits}`;
}

interface SendResult {
  ok: boolean;
  /** Present on failure — the actual provider/network reason, for callers that need to surface it. */
  reason?: string;
}

/**
 * Posts one WhatsApp message via WaSenderAPI (or logs to console as a
 * dev-mode stand-in when no API key is configured yet). Never throws —
 * callers decide whether a failed send should be fatal (see sendOtpWhatsApp)
 * or best-effort (see notifications.service.ts).
 */
export async function sendWhatsAppMessage(phone: string | null, message: string, logLabel: string): Promise<SendResult> {
  const apiKey = process.env.WASENDER_API_KEY;

  if (!phone?.trim()) {
    console.log(`[NOTIFICATION][WHATSAPP][${logLabel}] Skipped — no phone number on file.`);
    return { ok: false, reason: "No WhatsApp number on file." };
  }

  if (!apiKey) {
    console.log(`[NOTIFICATION][WHATSAPP][${logLabel}] To ${phone}: ${message}`);
    return { ok: true }; // pretend success in dev
  }

  const to = toE164Pk(phone);

  try {
    // Hard timeout — without this, a slow/unresponsive WaSenderAPI leaves
    // the request hanging until the platform's own gateway gives up (a
    // 502/504 with no useful message, and the request tying up server
    // resources the whole time). Fail fast instead, with a real reason.
    const response = await fetch(WASENDER_SEND_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ to, text: message }),
      signal: AbortSignal.timeout(15_000),
    });

    const body: { success?: boolean; message?: string; data?: { msgId?: number } } | null = await response.json().catch(() => null);
    if (!response.ok || body?.success === false) {
      console.error(`[WHATSAPP][${logLabel}] Failed to send to ${phone}:`, body ?? response.statusText);
      return { ok: false, reason: body?.message ?? response.statusText ?? `HTTP ${response.status}` };
    }

    console.log(`[WHATSAPP][${logLabel}] Sent to ${phone} (msgId: ${body?.data?.msgId ?? "?"})`);
    return { ok: true };
  } catch (err) {
    const reason = err instanceof Error && err.name === "TimeoutError" ? "timed out" : err instanceof Error ? err.message : "Network error";
    console.error(`[WHATSAPP][${logLabel}] Error sending to ${phone}:`, err);
    return { ok: false, reason };
  }
}

/**
 * Sends several WhatsApp messages one after another instead of in parallel.
 * WaSenderAPI relays through a single linked WhatsApp session — firing
 * multiple sends at once (e.g. notifying both the salon and the client the
 * instant a booking is created) has been the actual cause of one of the two
 * silently never arriving. This keeps them strictly sequential without the
 * artificial ~65s gap the bulk-broadcast queue (whatsapp-queue.ts) adds
 * between sends, which exists for a different problem (WaSenderAPI's
 * free-trial per-minute cap on blasting one message to many recipients) and
 * would be far too slow for a real-time booking notification.
 *
 * Fire-and-forget from the caller's side — call without awaiting; each
 * item's own failure is logged individually and never stops the next send.
 */
export async function sendWhatsAppSequential(
  items: { phone: string | null; message: string; logLabel: string }[]
): Promise<void> {
  for (const item of items) {
    await sendWhatsAppMessage(item.phone, item.message, item.logLabel).catch((err) =>
      console.error(`[WHATSAPP][${item.logLabel}] Sequential send failed:`, err)
    );
  }
}

/**
 * Sends a 6-digit OTP over WhatsApp. Throws an AppError on failure (mirrors
 * lib/mail.ts's now-unused sendOtpEmail) so the auth flow surfaces a real,
 * specific reason to the client instead of a masked 500 — there is no
 * hardcoded/demo OTP returned.
 */
export async function sendOtpWhatsApp(phone: string | null, otp: string): Promise<void> {
  const message = `🔐 *Findparlour* verification code\n\nYour code is: *${otp}*\n\nThis code expires in 2 minutes. Please don't share it with anyone.`;
  const result = await sendWhatsAppMessage(phone, message, "OTP");
  if (!result.ok) {
    // 400, not 502/503/504 — DigitalOcean App Platform's edge proxy treats a
    // 5xx status coming FROM the origin app itself as a sign the backend is
    // unhealthy and replaces it with its own generic "failed to forward"
    // error page, silently swallowing our actual JSON error body. A 4xx
    // status is never touched, so the real reason reaches the client.
    throw new BadRequestError(`Could not send the verification code via WhatsApp (${result.reason ?? "unknown error"}). Please check your WhatsApp number and try again.`);
  }
}
