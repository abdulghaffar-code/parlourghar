import { prisma } from "../../lib/prisma";
import { auditLog } from "../../common/audit-log.service";
import { NotFoundError } from "../../common/app-error";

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

/**
 * Comprehensive client profile: contact details, account status, and the
 * client's full booking history with the parlours they booked.
 */
export async function getDetail(id: string) {
  const client = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      area: true,
      avatarUrl: true,
      isSuspended: true,
      isEmailVerified: true,
      createdAt: true,
      _count: { select: { bookings: true, reviews: true, favorites: true } },
    },
  });
  if (!client) throw new NotFoundError("Client not found");

  const bookings = await prisma.booking.findMany({
    where: { clientId: id },
    orderBy: { createdAt: "desc" },
    include: {
      salon: { select: { id: true, name: true, slug: true, area: true, address: true, rating: true } },
      services: { include: { service: { select: { id: true, name: true, category: true, price: true } } } },
    },
  });

  return {
    ...client,
    _count: undefined,
    totalBookings: client._count.bookings,
    totalReviews: client._count.reviews,
    totalFavorites: client._count.favorites,
    bookings: bookings.map((b) => ({
      id: b.id,
      bookingRef: b.bookingRef,
      slotTime: b.slotTime,
      status: b.status,
      createdAt: b.createdAt,
      salon: {
        id: b.salon.id,
        name: b.salon.name,
        slug: b.salon.slug,
        area: b.salon.area,
        address: b.salon.address,
        rating: b.salon.rating,
      },
      services: b.services.map((bs) => ({
        id: bs.service.id,
        name: bs.service.name,
        category: bs.service.category,
        price: bs.service.price,
      })),
    })),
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
