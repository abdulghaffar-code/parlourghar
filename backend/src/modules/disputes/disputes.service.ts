import { prisma } from "../../lib/prisma";
import { auditLog } from "../../common/audit-log.service";
import { NotFoundError } from "../../common/app-error";

export function list() {
  return prisma.dispute.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      salon: { select: { name: true } },
      client: { select: { name: true } },
      booking: { select: { bookingRef: true, total: true, status: true, slotTime: true } },
    },
  });
}

export async function getOne(id: string) {
  const dispute = await prisma.dispute.findUnique({
    where: { id },
    include: {
      salon: { select: { name: true, id: true } },
      client: { select: { name: true } },
      booking: { select: { bookingRef: true, total: true, serviceFee: true, status: true, slotTime: true } },
      messages: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!dispute) throw new NotFoundError("Dispute not found");
  return dispute;
}

export async function create(data: any) {
  const dispute = await prisma.dispute.create({
    data: {
      bookingId: data.bookingId,
      salonId: data.salonId,
      clientId: data.clientId,
      reasonTag: data.reasonTag,
      systemDiagnosisNote: data.systemDiagnosisNote,
    },
  });
  await auditLog({ actionCategory: "DISPUTE", description: `New dispute created: ${data.reasonTag}` });
  return dispute;
}

export function addMessage(disputeId: string, message: string, senderType: string) {
  return prisma.disputeMessage.create({ data: { disputeId, message, senderType: senderType as any } });
}

export async function resolve(id: string, action: "RESOLVED_PAID" | "RESOLVED_REFUNDED", adminId: string) {
  const dispute = await prisma.dispute.update({
    where: { id },
    data: { status: action, resolvedByAdminId: adminId, resolvedAt: new Date() },
  });
  await auditLog({ actorId: adminId, actorRole: "ADMIN", actionCategory: "DISPUTE", description: `Dispute ${id} resolved as ${action}` });
  return dispute;
}
