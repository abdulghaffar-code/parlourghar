import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditLogService } from "../../common/services/audit-log.service";

@Injectable()
export class AdminClientsService {
  constructor(private prisma: PrismaService, private auditLog: AuditLogService) {}

  async list(params: { search?: string; standing?: string; page?: number; limit?: number }) {
    const page = params.page ?? 1;
    const limit = params.limit ?? 50;
    const skip = (page - 1) * limit;

    const where: any = { role: "CLIENT" };
    if (params.standing === "ACTIVE") where.isSuspended = false;
    if (params.standing === "SUSPENDED") where.isSuspended = true;
    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: "insensitive" } },
        { email: { contains: params.search, mode: "insensitive" } },
        { phone: { contains: params.search } },
      ];
    }

    const [clients, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        select: {
          id: true, name: true, email: true, phone: true, area: true,
          isSuspended: true, createdAt: true,
          _count: { select: { bookings: true } },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      clients: clients.map((c) => ({ ...c, bookingCount: c._count.bookings, _count: undefined })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async exportCsv() {
    const clients = await this.prisma.user.findMany({
      where: { role: "CLIENT" },
      select: { id: true, name: true, email: true, phone: true, area: true, isSuspended: true, createdAt: true },
    });
    const header = "ID,Name,Email,Phone,Area,Suspended,Joined\n";
    const rows = clients.map((c) =>
      `${c.id},${c.name},${c.email},${c.phone ?? ""},${c.area ?? ""},${c.isSuspended},${c.createdAt.toISOString()}`
    ).join("\n");
    return header + rows;
  }

  async suspend(id: string, adminId: string) {
    const user = await this.prisma.user.update({ where: { id }, data: { isSuspended: true } });
    await this.auditLog.log({ actorId: adminId, actorRole: "ADMIN", actionCategory: "SUSPENSION", description: `Client "${user.name}" (${user.email}) suspended` });
    return user;
  }

  async reactivate(id: string, adminId: string) {
    const user = await this.prisma.user.update({ where: { id }, data: { isSuspended: false } });
    await this.auditLog.log({ actorId: adminId, actorRole: "ADMIN", actionCategory: "SUSPENSION", description: `Client "${user.name}" (${user.email}) reactivated` });
    return user;
  }
}
