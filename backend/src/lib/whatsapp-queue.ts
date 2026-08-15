/**
 * Throttled, in-process FIFO queue for bulk WhatsApp sends (broadcasts to
 * many recipients at once). A single OTP or booking-update message goes
 * straight through sendWhatsAppMessage() — this queue exists specifically
 * because WaSenderAPI's free-trial plan allows only ~1 message/minute, so
 * blasting a broadcast to N users in parallel would let the first through
 * and fail the rest. This spaces sends out instead of dropping them.
 *
 * In-memory and single-process: fine for this app's scale (a DigitalOcean
 * App Platform instance with no horizontal scaling), but a restart mid-queue
 * drops whatever hadn't sent yet, and it won't coordinate across multiple
 * instances if this ever scales out. Not a concern until it is one.
 *
 * WHATSAPP_QUEUE_INTERVAL_MS controls the gap between sends — defaults to a
 * conservative 65s to stay under WaSenderAPI's current free-trial limit.
 * Lower it (e.g. a few seconds) once the account is upgraded to a paid plan.
 */

import { sendWhatsAppMessage } from "./whatsapp";

interface QueueItem {
  phone: string | null;
  message: string;
  logLabel: string;
}

const INTERVAL_MS = Number(process.env.WHATSAPP_QUEUE_INTERVAL_MS ?? 65_000);

const queue: QueueItem[] = [];
let processing = false;

/** Adds one message to the send queue. Never throws — failures are logged, not surfaced. */
export function enqueueWhatsApp(item: QueueItem): void {
  queue.push(item);
  void processQueue();
}

/** Adds many at once — the common case (fanning a broadcast out to its whole audience). */
export function enqueueWhatsAppBulk(items: QueueItem[]): void {
  queue.push(...items);
  void processQueue();
}

export function queueLength(): number {
  return queue.length;
}

async function processQueue(): Promise<void> {
  if (processing) return; // already draining — the push above is enough
  processing = true;
  try {
    while (queue.length) {
      const item = queue.shift()!;
      await sendWhatsAppMessage(item.phone, item.message, item.logLabel);
      if (queue.length) await new Promise((resolve) => setTimeout(resolve, INTERVAL_MS));
    }
  } finally {
    processing = false;
  }
}
