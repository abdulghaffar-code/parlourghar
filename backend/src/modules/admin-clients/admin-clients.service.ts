import { prisma } from "../../lib/prisma";
import { auditLog } from "../../common/audit-log.service";

export async function list(params: { search?: string; standing?: string; page?: number; limit?: number }) {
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
    prisma.user.findMany({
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
    prisma.user.count({ where }),
  ]);

  return {
    clients: clients.map((c) => ({ ...c, bookingCount: c._count.bookings, _count: undefined })),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function exportCsv() {
  const clients = await prisma.user.findMany({
    where: { role: "CLIENT" },
    select: { id: true, name: true, email: true, phone: true, area: true, isSuspended: true, createdAt: true },
  });
  const header = "ID,Name,Email,Phone,Area,Suspended,Joined\n";
  const rows = clients
    .map((c) => `${c.id},${c.name},${c.email},${c.phone ?? ""},${c.area ?? ""},${c.isSuspended},${c.createdAt.toISOString()}`)
    .join("\n");
  return header + rows;
}

export async function suspend(id: string, adminId: string) {
  const user = await prisma.user.update({ where: { id }, data: { isSuspended: true } });
  await auditLog({ actorId: adminId, actorRole: "ADMIN", actionCategory: "SUSPENSION", description: `Client "${user.name}" (${user.email}) suspended` });
  return user;
}

export async function reactivate(id: string, adminId: string) {
  const user = await prisma.user.update({ where: { id }, data: { isSuspended: false } });
  await auditLog({ actorId: adminId, actorRole: "ADMIN", actionCategory: "SUSPENSION", description: `Client "${user.name}" (${user.email}) reactivated` });
  return user;
}
