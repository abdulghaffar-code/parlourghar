import { createHash } from "crypto";
import { prisma } from "../lib/prisma";

export const auditLog = async (params: {
  actorId?: string;
  actorRole?: string;
  actionCategory: string;
  description: string;
}) => {
  const raw = `${params.actionCategory}:${params.description}:${Date.now()}`;
  const securityHash = createHash("sha256").update(raw).digest("hex").slice(0, 16).toUpperCase();
  return prisma.auditLogEntry.create({
    data: {
      actorId: params.actorId,
      actorRole: params.actorRole,
      actionCategory: params.actionCategory,
      description: params.description,
      securityHash,
    },
  });
};
