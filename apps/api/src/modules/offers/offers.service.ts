import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class OffersService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.offer.findMany({
      where: { expiresAt: { gt: new Date() } },
      orderBy: { expiresAt: "asc" },
    });
  }
}
