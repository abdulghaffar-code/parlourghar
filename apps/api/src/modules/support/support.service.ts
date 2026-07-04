import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class SupportService {
  constructor(private prisma: PrismaService) {}

  async submitFeedback(
    clientId: string,
    dto: { serviceId?: string; rating: number; comment: string }
  ) {
    return this.prisma.supportTicket.create({
      data: { clientId, ...dto },
    });
  }

  async createTicket(
    clientId: string,
    dto: { subject: string; message: string }
  ) {
    return this.prisma.supportTicket.create({
      data: { clientId, comment: `${dto.subject}: ${dto.message}` },
    });
  }
}
