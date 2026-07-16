import { prisma } from "../../lib/prisma";
import { auditLog } from "../../common/audit-log.service";

export function list() {
  return prisma.broadcastMessage.findMany({
    orderBy: { createdAt: "desc" },
    include: { sentByAdmin: { select: { name: true } } },
    take: 50,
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
  await auditLog({
    actorId: adminId,
    actorRole: "ADMIN",
    actionCategory: "BROADCAST",
    description: `Broadcast sent to ${data.targetAudience}: "${data.messageBody.slice(0, 40)}..."`,
  });
  return broadcast;
}
