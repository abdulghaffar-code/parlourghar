import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(amount: number): string {
  return `PKR ${amount.toLocaleString("en-PK")}`;
}

/** ms → "1d 4h", "3h 12m", "5m 30s", "42s" — compact elapsed/remaining duration. */
export function formatDuration(ms: number): string {
  const totalSecs = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(totalSecs / 86400);
  const h = Math.floor((totalSecs % 86400) / 3600);
  const m = Math.floor((totalSecs % 3600) / 60);
  const s = totalSecs % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

/** ms → "12:05" or "1:02:05" — ticking countdown-clock format. */
export function formatCountdownClock(ms: number): string {
  const totalSecs = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSecs / 3600);
  const m = Math.floor((totalSecs % 3600) / 60);
  const s = totalSecs % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** "14:30" → "02:30 PM" — converts a 24-hour "HH:MM" string to 12-hour AM/PM. */
export function to12Hour(time: string): string {
  const [hPart, mPart] = time.split(":").map((p) => p.trim());
  if (!hPart || mPart === undefined) return time;
  const hour = parseInt(hPart, 10);
  if (Number.isNaN(hour)) return time;
  const ampm = hour >= 12 ? "PM" : "AM";
  const h12 = hour % 12 || 12;
  return `${String(h12).padStart(2, "0")}:${mPart.padStart(2, "0")} ${ampm}`;
}

/** Converts every 24-hour time inside a string (e.g. "10:00 – 20:00 (Mon–Sun)") to 12-hour AM/PM. Times that are already followed by AM/PM are left untouched. */
export function hoursTo12Hour(display: string): string {
  return display.replace(/\b(\d{1,2}):(\d{2})\b(?!\s*[AP]M)/gi, (_, h: string, m: string) => to12Hour(`${h}:${m}`));
}

/**
 * Normalizes a Pakistani phone number ("0300-1234567", "+92 300 1234567",
 * "923001234567" …) into the digits-only, country-code-prefixed form WhatsApp's
 * click-to-chat links require, e.g. "923001234567".
 */
export function toWhatsAppDigits(phone: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `92${digits.slice(1)}`;
  else if (!digits.startsWith("92")) digits = `92${digits}`;
  return digits;
}

/** Click-to-chat WhatsApp link for a Pakistani phone number. */
export function whatsAppLink(phone: string): string {
  return `https://wa.me/${toWhatsAppDigits(phone)}`;
}

export function formatDate(dateStr: string | Date): string {
  return new Date(dateStr).toLocaleDateString("en-PK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatTime(dateStr: string | Date): string {
  return new Date(dateStr).toLocaleTimeString("en-PK", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatDateTime(date: string | Date): string {
  return `${formatDate(date)} at ${formatTime(date)}`;
}

// ─── Booking notes ──────────────────────────────────────────────────────────
// The client booking wizard stores structured preferences in the notes field
// as "Event: Nikkah · Bridal Makeover: Yes". Parse it back into fields so the
// parlour dashboard can render them as chips instead of a raw string.
export interface ParsedBookingNotes {
  eventType?: string;
  isBridal?: boolean;
  /** Any leftover free-text not covered by the known keys. */
  extra?: string;
}

export function parseBookingNotes(notes?: string): ParsedBookingNotes {
  if (!notes) return {};
  const eventMatch = notes.match(/Event:\s*([^·|]+)/);
  const bridalMatch = notes.match(/Bridal Makeover:\s*(Yes|No)/i);

  const extra = notes
    .replace(/Event:\s*[^·|]+/, "")
    .replace(/Bridal Makeover:\s*(Yes|No)/i, "")
    .replace(/Reason:\s*.+/, "")
    .replace(/[·|,;\s]+/g, " ")
    .trim();

  return {
    eventType: eventMatch?.[1]?.trim() || undefined,
    isBridal: bridalMatch ? bridalMatch[1].toLowerCase() === "yes" : undefined,
    extra: extra || undefined,
  };
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function timeAgo(date: string | Date): string {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} mins ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hours ago`;
  return `${Math.floor(hrs / 24)} days ago`;
}

export function getTimeUntil(expiresAt: string): {
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
} {
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return { hours: 0, minutes: 0, seconds: 0, expired: true };
  const hours = Math.floor(diff / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1_000);
  return { hours, minutes, seconds, expired: false };
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function truncate(text: string, length: number): string {
  return text.length > length ? text.slice(0, length) + "…" : text;
}

export function generateSecurityHash(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    const char = input.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16).toUpperCase().padStart(8, "0");
}
