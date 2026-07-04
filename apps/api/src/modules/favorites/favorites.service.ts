import { Injectable, ConflictException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class FavoritesService {
  constructor(private prisma: PrismaService) {}

  async list(clientId: string) {
    return this.prisma.favorite.findMany({
      where: { clientId },
      include: { salon: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async add(clientId: string, dto: { salonId?: string; stylistId?: string }) {
    try {
      return await this.prisma.favorite.create({
        data: { clientId, ...dto },
        include: { salon: true },
      });
    } catch {
      throw new ConflictException("Already in favorites");
    }
  }

  async remove(id: string, clientId: string) {
    await this.prisma.favorite.deleteMany({ where: { id, clientId } });
    return { success: true };
  }
}
