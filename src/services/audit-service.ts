import crypto from "node:crypto";
import { ensureDbReady } from "@/db";
import { auditLogs } from "@/db/schema";

export async function recordAuditLog(params: {
  tenantId?: string | null;
  actorUserId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}) {
  const db = await ensureDbReady();
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    tenantId: params.tenantId ?? null,
    actorUserId: params.actorUserId ?? null,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId ?? null,
    metadata: params.metadata ?? null,
  });
}
