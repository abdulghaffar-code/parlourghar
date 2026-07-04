import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { createHash } from "crypto";

@Injectable()
export class AuditLogService {
  constructor(private prisma: PrismaService) {}

  async log(params: {
    actorId?: string;
    actorRole?: string;
    actionCategory: string;
    description: string;
  }) {
    const raw = `${params.actionCategory}:${params.description}:${Date.now()}`;
    const securityHash = createHash("sha256").update(raw).digest("hex").slice(0, 16).toUpperCase();
    return this.prisma.auditLogEntry.create({
      data: {
        actorId: params.actorId,
        actorRole: params.actorRole,
        actionCategory: params.actionCategory,
        description: params.description,
        securityHash,
      },
    });
  }
}
