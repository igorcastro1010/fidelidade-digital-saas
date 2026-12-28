import { localDemo } from "@/lib/demo";
import crypto from "node:crypto";
import { and, count, desc, eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import {
  campaigns,
  customers,
  memberships,
  payments,
  plans,
  subscriptions,
  tenants,
  webhookEvents,
} from "@/db/schema";
import { AppError, type TenantContext } from "@/lib/auth-guard";
import {
  createMercadoPagoSandboxPreapproval,
  getBillingMode,
} from "@/lib/mercadopago";
import { recordAuditLog } from "./audit-service";

export async function getTenantBillingOverview(ctx: TenantContext) {
  const db = await ensureDbReady();
  const [tenant] = await db.select().from(tenants).where(eq(tenants.id, ctx.tenantId)).limit(1);
  if (!tenant) throw new AppError("Empresa não encontrada.", 404, "NOT_FOUND");

  const allPlans = await db.select().from(plans).orderBy(plans.sortOrder);
  const currentPlan = allPlans.find((p) => p.id === tenant.planId) ?? allPlans[0];

  const [sub] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.tenantId, ctx.tenantId))
    .limit(1);

  const [{ customerCount }] = await db
    .select({ customerCount: count() })
    .from(customers)
    .where(eq(customers.tenantId, ctx.tenantId));
  const [{ staffCount }] = await db
    .select({ staffCount: count() })
    .from(memberships)
    .where(and(eq(memberships.tenantId, ctx.tenantId), eq(memberships.active, true)));
  const [{ campaignCount }] = await db
    .select({ campaignCount: count() })
    .from(campaigns)
    .where(and(eq(campaigns.tenantId, ctx.tenantId), eq(campaigns.active, true)));

  const history = await db
    .select()
    .from(payments)
    .where(eq(payments.tenantId, ctx.tenantId))
    .orderBy(desc(payments.createdAt))
    .limit(20);

  return {
    mode: getBillingMode(),
    currentPlan,
    subscription: sub ?? null,
    plans: allPlans,
    usage: {
      customers: Number(customerCount),
      staff: Number(staffCount),
      campaigns: Number(campaignCount),
    },
    payments: history,
  };
}

export async function changeTenantPlan(
  ctx: TenantContext,
  params: { planId: string; billingCycle: "monthly" | "yearly" },
) {
  if (ctx.role !== "owner") {
    throw new AppError("Apenas o proprietário pode alterar a assinatura.", 403, "FORBIDDEN");
  }
  const db = await ensureDbReady();
  const [targetPlan] = await db.select().from(plans).where(eq(plans.id, params.planId)).limit(1);
  if (!targetPlan || !targetPlan.active) {
    throw new AppError("Plano indisponível.", 404, "PLAN_NOT_FOUND");
  }

  const amountCents =
    params.billingCycle === "yearly" ? targetPlan.priceYearlyCents : targetPlan.priceMonthlyCents;

  let externalId: string | null = null;
  let initPoint: string | null = null;
  let provider: "mercadopago_sandbox" | "sandbox_simulated" = "sandbox_simulated";

  if (amountCents > 0 && !localDemo() && getBillingMode() !== "mercadopago_sandbox") {
    throw new AppError("Plano pago indisponível até a homologação do pagamento.", 409, "BILLING_DISABLED");
  }
  if (amountCents > 0) {
    const mp = await createMercadoPagoSandboxPreapproval({
      payerEmail: ctx.email,
      reason: `Assinatura Seloo — ${targetPlan.name} (${params.billingCycle === "yearly" ? "Anual" : "Mensal"})`,
      amountCents,
      billingCycle: params.billingCycle,
      externalReference: `${ctx.tenantId}:${targetPlan.id}:${params.billingCycle}`,
    });
    if (!localDemo()) {
      if (mp.provider !== "mercadopago_sandbox" || !mp.initPoint) {
        throw new AppError("Pré-aprovação indisponível.", 502, "NO_CHECKOUT");
      }
      // Não conceder acesso pago antes da reconciliação do pagamento.
      return { ok: true, pending: true, initPoint: mp.initPoint, provider: mp.provider };
    }
    externalId = mp.id;
    initPoint = mp.initPoint;
    provider = mp.provider;
  }

  const periodEnd = new Date(
    Date.now() + (params.billingCycle === "yearly" ? 365 : 30) * 24 * 60 * 60 * 1000,
  );

  const [existingSub] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.tenantId, ctx.tenantId))
    .limit(1);

  const subId = existingSub?.id ?? crypto.randomUUID();
  if (existingSub) {
    await db
      .update(subscriptions)
      .set({
        planId: targetPlan.id,
        billingCycle: params.billingCycle,
        status: "active",
        provider,
        externalId,
        currentPeriodStart: new Date(),
        currentPeriodEnd: amountCents === 0 ? null : periodEnd,
        cancelAtPeriodEnd: false,
        updatedAt: new Date(),
      })
      .where(eq(subscriptions.id, existingSub.id));
  } else {
    await db.insert(subscriptions).values({
      id: subId,
      tenantId: ctx.tenantId,
      planId: targetPlan.id,
      billingCycle: params.billingCycle,
      status: "active",
      provider,
      externalId,
      currentPeriodEnd: amountCents === 0 ? null : periodEnd,
    });
  }

  await db
    .update(tenants)
    .set({ planId: targetPlan.id, updatedAt: new Date() })
    .where(eq(tenants.id, ctx.tenantId));

  if (amountCents > 0) {
    await db.insert(payments).values({
      id: crypto.randomUUID(),
      tenantId: ctx.tenantId,
      subscriptionId: subId,
      amountCents,
      currency: "BRL",
      status: provider === "mercadopago_sandbox" ? "pending" : "paid",
      provider,
      externalId,
      description: `Plano ${targetPlan.name} (${params.billingCycle === "yearly" ? "Anual" : "Mensal"}) — Sandbox`,
      paidAt: provider === "sandbox_simulated" ? new Date() : null,
    });
  }

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "billing.plan_changed",
    entityType: "subscription",
    entityId: subId,
    metadata: { planId: targetPlan.id, billingCycle: params.billingCycle, provider, amountCents },
  });

  return { ok: true, initPoint, provider, subscriptionId: subId };
}

export async function cancelTenantSubscription(ctx: TenantContext) {
  if (ctx.role !== "owner") {
    throw new AppError("Apenas o proprietário pode cancelar a assinatura.", 403, "FORBIDDEN");
  }
  const db = await ensureDbReady();
  const [sub] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.tenantId, ctx.tenantId))
    .limit(1);
  if (!sub) throw new AppError("Assinatura não encontrada.", 404, "NOT_FOUND");

  await db
    .update(subscriptions)
    .set({ cancelAtPeriodEnd: true, status: "cancelled", updatedAt: new Date() })
    .where(eq(subscriptions.id, sub.id));

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "billing.cancelled",
    entityType: "subscription",
    entityId: sub.id,
  });

  return { ok: true };
}

export async function processMercadoPagoWebhookEvent(params: {
  eventId: string;
  eventType: string;
  payload: Record<string, unknown>;
  externalId?: string | null;
  paymentStatus?: "paid" | "failed" | "refunded" | "pending";
}) {
  const db = await ensureDbReady();

  // Deduplicação idempotente por event_id
  const inserted = await db
    .insert(webhookEvents)
    .values({
      id: crypto.randomUUID(),
      provider: "mercadopago_sandbox",
      eventId: params.eventId,
      eventType: params.eventType,
      payload: params.payload,
    })
    .onConflictDoNothing()
    .returning({ id: webhookEvents.id });

  if (inserted.length === 0) {
    return { duplicate: true, processed: false };
  }

  if (params.externalId && params.paymentStatus) {
    const [sub] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.externalId, params.externalId))
      .limit(1);

    if (sub) {
      const nextSubStatus =
        params.paymentStatus === "paid"
          ? "active"
          : params.paymentStatus === "failed"
            ? "past_due"
            : sub.status;
      await db
        .update(subscriptions)
        .set({ status: nextSubStatus, updatedAt: new Date() })
        .where(eq(subscriptions.id, sub.id));
    }
  }

  return { duplicate: false, processed: true };
}
