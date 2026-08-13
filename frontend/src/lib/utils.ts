import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(amount: number): string {
  return `PKR ${amount.toLocaleString("en-PK")}`;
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
