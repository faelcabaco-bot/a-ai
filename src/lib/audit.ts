import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export async function logAdminAction(params: {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Prisma.InputJsonValue;
}) {
  try {
    await prisma.adminAuditLog.create({
      data: {
        actorId: params.actorId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        details: params.details,
      },
    });
  } catch {
    // Auditoria nunca deve derrubar fluxo principal caso falhe pontualmente
  }
}
