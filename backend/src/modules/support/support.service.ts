import { prisma } from "../../lib/prisma";

export async function submitFeedback(
  clientId: string,
  dto: { serviceId?: string; rating: number; comment: string }
) {
  return prisma.supportTicket.create({ data: { clientId, ...dto } });
}

export async function createTicket(clientId: string, dto: { subject: string; message: string }) {
  return prisma.supportTicket.create({
    data: { clientId, comment: `${dto.subject}: ${dto.message}` },
  });
}
