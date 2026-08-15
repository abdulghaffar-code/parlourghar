import { prisma } from "../../lib/prisma";
import { emitNotificationNew } from "../../realtime/io";

export interface CreateNotificationInput {
  userId: string;
  title: string;
  body: string;
  category?: string;
  kind?: string;
  url?: string;
}

/** The authenticated user's own notifications, newest first. */
export async function listMine(userId: string) {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
}

export async function markAllRead(userId: string) {
  await prisma.notification.updateMany({ where: { userId, read: false }, data: { read: true } });
  return { success: true };
}

export async function markOneRead(userId: string, id: string) {
  // where includes userId too — a PATCH for someone else's notification id
  // just matches zero rows instead of leaking a 404-vs-403 distinction.
  await prisma.notification.updateMany({ where: { id, userId }, data: { read: true } });
  return { success: true };
}

/**
 * Writes one notification and pushes it live over the socket if the
 * recipient is currently connected. Used directly for single-recipient
 * notices; createManyForUsers below is the bulk (broadcast) version.
 */
export async function createForUser(input: CreateNotificationInput) {
  const notification = await prisma.notification.create({
    data: {
      userId: input.userId,
      title: input.title,
      body: input.body,
      category: input.category ?? "system",
      kind: input.kind ?? "info",
      url: input.url,
    },
  });
  emitNotificationNew(input.userId, notification);
  return notification;
}

/**
 * Bulk version for fanning one message out to many recipients (broadcasts).
 * A single createMany() would be faster but Prisma's createMany doesn't
 * return the created rows, and each recipient needs their own socket push —
 * this app's broadcast audiences are small enough (a few hundred at most)
 * that looping is simpler and fine.
 */
export async function createManyForUsers(
  userIds: string[],
  shared: Omit<CreateNotificationInput, "userId">
): Promise<number> {
  await Promise.all(userIds.map((userId) => createForUser({ ...shared, userId })));
  return userIds.length;
}
