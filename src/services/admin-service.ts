import { count, desc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { ensureDbReady } from "@/db";
import {
  auditLogs,
  customers,
  payments,
  plans,
  stamps,
  subscriptions,
  tenants,
  user,
} from "@/db/schema";
import { AppError } from "@/lib/auth-guard";
import { recordAuditLog } from "./audit-service";

export const updatePlanSchema = z.object({
  name: z.string().trim().min(2).max(40).optional(),
  description: z.string().trim().max(200).optional(),
  priceMonthlyCents: z.coerce.number().int().min(0).optional(),
  priceYearlyCents: z.coerce.number().int().min(0).optional(),
  maxCustomers: z.coerce.number().int().min(1).nullable().optional(),
  maxStaff: z.coerce.number().int().min(1).nullable().optional(),
  maxCampaigns: z.coerce.number().int().min(1).nullable().optional(),
  allowAdvancedReports: z.boolean().optional(),
  allowCsvExport: z.boolean().optional(),
  trialDays: z.coerce.number().int().min(0).max(90).optional(),
  active: z.boolean().optional(),
});

export async function getAdminOverview() {
  const db = await ensureDbReady();

  const allTenants = await db
    .select({
      id: tenants.id,
      slug: tenants.slug,
      name: tenants.name,
      segment: tenants.segment,
      status: tenants.status,
      suspendedReason: tenants.suspendedReason,
      planName: plans.name,
      planId: tenants.planId,
      createdAt: tenants.createdAt,
    })
    .from(tenants)
    .innerJoin(plans, eq(plans.id, tenants.planId))
    .orderBy(desc(tenants.createdAt));

  const [{ totalCustomers }] = await db.select({ totalCustomers: count() }).from(customers);
  const [{ totalStamps }] = await db
    .select({ totalStamps: count() })
    .from(stamps)
    .where(isNull(stamps.reversedAt));

  const allPlans = await db.select().from(plans).orderBy(plans.sortOrder);

  const allSubs = await db
    .select({
      id: subscriptions.id,
      tenantId: subscriptions.tenantId,
      tenantName: tenants.name,
      planName: plans.name,
      priceMonthlyCents: plans.priceMonthlyCents,
      priceYearlyCents: plans.priceYearlyCents,
      billingCycle: subscriptions.billingCycle,
      status: subscriptions.status,
      provider: subscriptions.provider,
      currentPeriodEnd: subscriptions.currentPeriodEnd,
    })
    .from(subscriptions)
    .innerJoin(tenants, eq(tenants.id, subscriptions.tenantId))
    .innerJoin(plans, eq(plans.id, subscriptions.planId))
    .orderBy(desc(subscriptions.updatedAt));

  // MRR calculado estritamente de assinaturas ativas (exclui trial e gratuitas)
  const mrrCents = allSubs
    .filter((s) => s.status === "active")
    .reduce(
      (sum, s) =>
        sum +
        (s.billingCycle === "yearly" ? Math.round(s.priceYearlyCents / 12) : s.priceMonthlyCents),
      0,
    );

  const recentPayments = await db
    .select({
      id: payments.id,
      tenantName: tenants.name,
      amountCents: payments.amountCents,
      status: payments.status,
      provider: payments.provider,
      description: payments.description,
      paidAt: payments.paidAt,
      createdAt: payments.createdAt,
    })
    .from(payments)
    .innerJoin(tenants, eq(tenants.id, payments.tenantId))
    .orderBy(desc(payments.createdAt))
    .limit(30);

  const logs = await db
    .select({
      id: auditLogs.id,
      tenantId: auditLogs.tenantId,
      actorName: user.name,
      action: auditLogs.action,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .leftJoin(user, eq(user.id, auditLogs.actorUserId))
    .orderBy(desc(auditLogs.createdAt))
    .limit(50);

  return {
    metrics: {
      totalTenants: allTenants.length,
      activeTenants: allTenants.filter((t) => t.status === "active").length,
      suspendedTenants: allTenants.filter((t) => t.status === "suspended").length,
      totalCustomers: Number(totalCustomers),
      totalStamps: Number(totalStamps),
      mrrCents,
      paidSubscriptions: allSubs.filter((s) => s.status === "active" && s.priceMonthlyCents > 0)
        .length,
    },
    tenants: allTenants,
    plans: allPlans,
    subscriptions: allSubs,
    payments: recentPayments,
    auditLogs: logs,
  };
}

export async function toggleTenantStatus(
  actorUserId: string,
  tenantId: string,
  status: "active" | "suspended",
  reason?: string,
) {
  const db = await ensureDbReady();
  const [target] = await db.select().from(tenants).where(eq(tenants.id, tenantId)).limit(1);
  if (!target) throw new AppError("Empresa não encontrada.", 404, "NOT_FOUND");

  await db
    .update(tenants)
    .set({
      status,
      suspendedReason: status === "suspended" ? reason || "Suspenso pelo administrador" : null,
      updatedAt: new Date(),
    })
    .where(eq(tenants.id, tenantId));

  await recordAuditLog({
    tenantId,
    actorUserId,
    action: status === "suspended" ? "admin.tenant_suspended" : "admin.tenant_reactivated",
    entityType: "tenant",
    entityId: tenantId,
    metadata: { reason: reason ?? null },
  });

  return { ok: true };
}

export async function updatePlanConfig(actorUserId: string, planId: string, rawInput: unknown) {
  const input = updatePlanSchema.parse(rawInput);
  const db = await ensureDbReady();
  const [existing] = await db.select().from(plans).where(eq(plans.id, planId)).limit(1);
  if (!existing) throw new AppError("Plano não encontrado.", 404, "NOT_FOUND");

  await db
    .update(plans)
    .set({
      name: input.name ?? existing.name,
      description: input.description ?? existing.description,
      priceMonthlyCents: input.priceMonthlyCents ?? existing.priceMonthlyCents,
      priceYearlyCents: input.priceYearlyCents ?? existing.priceYearlyCents,
      maxCustomers: input.maxCustomers === undefined ? existing.maxCustomers : input.maxCustomers,
      maxStaff: input.maxStaff === undefined ? existing.maxStaff : input.maxStaff,
      maxCampaigns: input.maxCampaigns === undefined ? existing.maxCampaigns : input.maxCampaigns,
      allowAdvancedReports: input.allowAdvancedReports ?? existing.allowAdvancedReports,
      allowCsvExport: input.allowCsvExport ?? existing.allowCsvExport,
      trialDays: input.trialDays ?? existing.trialDays,
      active: input.active ?? existing.active,
    })
    .where(eq(plans.id, planId));

  await recordAuditLog({
    actorUserId,
    action: "admin.plan_updated",
    entityType: "plan",
    entityId: planId,
    metadata: {
      ...input,
      note: "Contratos e assinaturas existentes preservados sem cobrança retroativa.",
    },
  });

  return { ok: true };
}
