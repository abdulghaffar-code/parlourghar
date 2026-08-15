import { prisma } from "../../lib/prisma";
import { auditLog } from "../../common/audit-log.service";
import { createManyForUsers } from "../notifications/notifications.service";
import { enqueueWhatsAppBulk } from "../../lib/whatsapp-queue";
import { FRONTEND_URL } from "../../lib/whatsapp";

export function list() {
  return prisma.broadcastMessage.findMany({
    orderBy: { createdAt: "desc" },
    include: { sentByAdmin: { select: { name: true } } },
    take: 50,
  });
}

/** Resolves which users a broadcast's targetAudience + geoFocus actually reach. */
async function resolveTargetUsers(targetAudience: string, geoFocus?: string | null) {
  // "" and the "All Karachi" placeholder both mean "no area filter".
  const geo = geoFocus && geoFocus !== "All Karachi" ? geoFocus : null;

  const clientWhere: Record<string, unknown> = { role: "CLIENT" };
  if (geo) clientWhere.area = { contains: geo, mode: "insensitive" };

  // Salon owners' relevant "location" for a geo filter is their salon's
  // area, not their personal account area.
  const ownerWhere: Record<string, unknown> = { role: "SALON_OWNER" };
  if (geo) ownerWhere.salon = { area: { contains: geo, mode: "insensitive" } };

  const wheres =
    targetAudience === "CLIENTS" ? [clientWhere] : targetAudience === "PARLOUR_OWNERS" ? [ownerWhere] : [clientWhere, ownerWhere];

  return prisma.user.findMany({
    where: { OR: wheres },
    select: { id: true, phone: true, role: true },
  });
}

export async function create(data: any, adminId: string) {
  const broadcast = await prisma.broadcastMessage.create({
    data: {
      targetAudience: data.targetAudience,
      urgencyLevel: data.urgencyLevel,
      geoFocus: data.geoFocus || null,
      messageBody: data.messageBody,
      status: data.scheduledFor ? "SCHEDULED" : "SENT",
      scheduledFor: data.scheduledFor ? new Date(data.scheduledFor) : null,
      sentByAdminId: adminId,
    },
  });

  // Scheduled broadcasts sit as a record only — there's no job that later
  // wakes up and sends them at scheduledFor yet, matching the pre-existing
  // behavior. Only an immediate ("SENT") broadcast actually fans out now.
  if (broadcast.status === "SENT") {
    const targets = await resolveTargetUsers(data.targetAudience, data.geoFocus);
    const urgent = data.urgencyLevel === "CRITICAL" || data.urgencyLevel === "HIGH";

    if (targets.length > 0) {
      await createManyForUsers(
        targets.map((t) => t.id),
        {
          title: urgent ? "⚠️ Important Announcement" : "Announcement from ParlourGhar",
          body: data.messageBody,
          category: "system",
          kind: urgent ? "reminder" : "info",
          url: FRONTEND_URL,
        }
      );

      enqueueWhatsAppBulk(
        targets
          .filter((t) => t.phone)
          .map((t) => ({
            phone: t.phone,
            message: `${urgent ? "⚠️ *Important Announcement*" : "📢 *ParlourGhar Announcement*"}\n\n${data.messageBody}\n\n🔗 ${FRONTEND_URL}${t.role === "SALON_OWNER" ? "/parlour/dashboard" : ""}`,
            logLabel: "BROADCAST",
          }))
      );
    }
  }

  await auditLog({
    actorId: adminId,
    actorRole: "ADMIN",
    actionCategory: "BROADCAST",
    description: `Broadcast sent to ${data.targetAudience}: "${data.messageBody.slice(0, 40)}..."`,
  });
  return broadcast;
}
