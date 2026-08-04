import { prisma } from "../../lib/prisma";

/**
 * Admin Notifications feed: real-time system activities (audit log) and
 * platform alerts/broadcasts, newest first. Powers the /admin/notifications page.
 */
export async function getFeed(limit = 40) {
  const cap = Math.min(Math.max(limit, 1), 100);

  const [activities, broadcasts, unreadPlatformAlerts] = await Promise.all([
    prisma.auditLogEntry.findMany({ orderBy: { createdAt: "desc" }, take: cap }),
    prisma.broadcastMessage.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { sentByAdmin: { select: { name: true } } },
    }),
    prisma.platformAlert.count({ where: { isRead: false } }),
  ]);

  return { activities, broadcasts, unreadPlatformAlerts };
}

/** Marks every unread platform alert as read (parlour-side alerts surfaced to admin). */
export async function markAllRead() {
  await prisma.platformAlert.updateMany({ where: { isRead: false }, data: { isRead: true } });
  return { success: true };
}
