import { Expo, type ExpoPushMessage } from "expo-server-sdk";
import { prisma } from "../lib/prisma";

const expo = new Expo();

/**
 * Fire-and-forget Expo push send to one user, if they have a token on file
 * (registered via `POST /auth/push-token` — see auth.service.ts's
 * registerPushToken). Never throws into the caller: a push failure must
 * never break the request that triggered it (booking status change, etc.),
 * same reasoning the socket `emit*` helpers in io.ts already follow. Called
 * from inside those helpers so every existing call site gets push delivery
 * for free, with zero changes needed at the call sites themselves.
 */
export async function sendPushToUser(userId: string, message: Omit<ExpoPushMessage, "to">) {
  try {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { expoPushToken: true } });
    const token = user?.expoPushToken;
    if (!token || !Expo.isExpoPushToken(token)) return;

    const receipts = await expo.sendPushNotificationsAsync([{ to: token, ...message }]);
    const [receipt] = receipts;
    // DeviceNotRegistered means the token is stale (app uninstalled, etc.) —
    // clear it so future sends don't keep retrying a dead token.
    if (receipt?.status === "error" && receipt.details?.error === "DeviceNotRegistered") {
      await prisma.user.update({ where: { id: userId }, data: { expoPushToken: null } });
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("[push] send failed", err);
  }
}
