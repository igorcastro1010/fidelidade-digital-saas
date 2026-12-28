import crypto from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { ensureDbReady } from "@/db";
import { auditLogs, customers, tenants, walletAccounts, walletLedger } from "@/db/schema";
import { AppError, type TenantContext } from "@/lib/auth-guard";
import { assertTenantActive } from "./tenant-service";

export const modalityConfigSchema = z.object({
  enablePoints: z.boolean().optional(),
  enableCashback: z.boolean().optional(),
  pointsPerReal: z.coerce.number().int().min(1).max(100).optional(),
  cashbackPercentBps: z.coerce.number().int().min(0).max(5000).optional(), // máx. 50% (5000 bps)
  creditValidityDays: z.coerce.number().int().min(7).max(730).optional(),
});

export const walletMoveSchema = z.object({
  customerId: z.string().min(1),
  modality: z.enum(["points", "cashback"]),
  operation: z.enum(["earn", "redeem", "reverse"]),
  /**
   * Em `earn`: para cashback representa o valor da compra em centavos (ou usa `amount` direto).
   * Para `points` em `earn`: pontos inteiros (ou calculados de `purchaseAmountCents`).
   * Em `redeem` / `reverse`: quantidade positiva de pontos ou centavos BRL a movimentar.
   */
  amount: z.coerce.number().int().min(0).max(2147483647).optional(),
  purchaseAmountCents: z.coerce.number().int().min(0).max(2147483647).optional(),
  idempotencyKey: z.string().trim().min(6).max(120),
  note: z.string().trim().max(200).optional(),
});

export async function getTenantModalitySettings(ctx: TenantContext) {
  const db = await ensureDbReady();
  const [t] = await db
    .select({
      enablePoints: tenants.enablePoints,
      enableCashback: tenants.enableCashback,
      pointsPerReal: tenants.pointsPerReal,
      cashbackPercentBps: tenants.cashbackPercentBps,
      creditValidityDays: tenants.creditValidityDays,
    })
    .from(tenants)
    .where(eq(tenants.id, ctx.tenantId))
    .limit(1);
  if (!t) throw new AppError("Estabelecimento não encontrado.", 404, "NOT_FOUND");
  return t;
}

export async function updateTenantModalitySettings(ctx: TenantContext, rawInput: unknown) {
  if (ctx.role !== "owner") {
    throw new AppError("Apenas o proprietário pode configurar modalidades.", 403, "FORBIDDEN");
  }
  const input = modalityConfigSchema.parse(rawInput);
  const db = await ensureDbReady();
  const current = await getTenantModalitySettings(ctx);

  await db
    .update(tenants)
    .set({
      enablePoints: input.enablePoints ?? current.enablePoints,
      enableCashback: input.enableCashback ?? current.enableCashback,
      pointsPerReal: input.pointsPerReal ?? current.pointsPerReal,
      cashbackPercentBps: input.cashbackPercentBps ?? current.cashbackPercentBps,
      creditValidityDays: input.creditValidityDays ?? current.creditValidityDays,
      updatedAt: new Date(),
    })
    .where(eq(tenants.id, ctx.tenantId));

  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "tenant.modalities_updated",
    entityType: "tenant",
    entityId: ctx.tenantId,
    metadata: input,
  });

  return getTenantModalitySettings(ctx);
}

/**
 * Movimentação atômica e idempotente de Pontos ou Cashback interno (NUNCA sacável / sem valor bancário).
 * - Pontos e cashback exigem feature flag ativa no tenant.
 * - Precisão monetária em inteiros (centavos BRL e basis points).
 */
export async function recordWalletMovement(ctx: TenantContext, rawInput: unknown) {
  assertTenantActive(ctx.tenantStatus);
  const input = walletMoveSchema.parse(rawInput);
  if (input.operation === "reverse" && ctx.role !== "owner" && ctx.role !== "manager") {
    throw new AppError("Apenas proprietário ou gerente pode estornar créditos.", 403, "FORBIDDEN");
  }

  const db = await ensureDbReady();

  // Deduplicação idempotente prévia
  const [dup] = await db
    .select()
    .from(walletLedger)
    .where(eq(walletLedger.idempotencyKey, input.idempotencyKey))
    .limit(1);
  if (dup) {
    if (dup.tenantId !== ctx.tenantId || dup.customerId !== input.customerId || dup.kind !== `${input.modality}_${input.operation}`) {
      throw new AppError("Chave de idempotência inválida.", 409, "CONFLICT");
    }
    const [acc] = await db
      .select()
      .from(walletAccounts)
      .where(eq(walletAccounts.id, dup.accountId))
      .limit(1);
    return { entry: dup, account: acc, duplicate: true };
  }

  return db.transaction(async (tx) => {
    const [tenant] = await tx
      .select()
      .from(tenants)
      .where(eq(tenants.id, ctx.tenantId))
      .limit(1);
    if (!tenant) throw new AppError("Estabelecimento não encontrado.", 404, "NOT_FOUND");

    if (input.modality === "points" && !tenant.enablePoints) {
      throw new AppError(
        "A modalidade Pontos está desativada para este estabelecimento.",
        403,
        "FEATURE_DISABLED",
      );
    }
    if (input.modality === "cashback" && !tenant.enableCashback) {
      throw new AppError(
        "A modalidade Cashback interno está desativada para este estabelecimento.",
        403,
        "FEATURE_DISABLED",
      );
    }

    const [cust] = await tx
      .select()
      .from(customers)
      .where(and(eq(customers.id, input.customerId), eq(customers.tenantId, ctx.tenantId)))
      .limit(1);
    if (!cust) {
      throw new AppError("Cliente não encontrado neste estabelecimento.", 404, "NOT_FOUND");
    }
    if (cust.userId === ctx.userId) {
      throw new AppError(
        "Operação bloqueada: você não pode lançar créditos na própria conta.",
        403,
        "SELF_CREDIT_FORBIDDEN",
      );
    }

    // Garante conta do cliente no tenant
    await tx
      .insert(walletAccounts)
      .values({
        id: crypto.randomUUID(),
        tenantId: ctx.tenantId,
        customerId: cust.id,
        pointsBalance: 0,
        cashbackBalanceCents: 0,
      })
      .onConflictDoNothing();

    const [account] = await tx
      .select()
      .from(walletAccounts)
      .where(and(eq(walletAccounts.tenantId, ctx.tenantId), eq(walletAccounts.customerId, cust.id)))
      .limit(1);

    let delta = 0;
    if (input.modality === "points") {
      if (input.operation === "earn") {
        delta =
          input.amount !== undefined && input.amount > 0
            ? input.amount
            : Math.floor(((input.purchaseAmountCents ?? 0) * tenant.pointsPerReal) / 100);
      } else {
        delta = -Math.abs(input.amount ?? 0);
      }
    } else {
      // Cashback em centavos usando basis points inteiros (ex.: 500 bps = 5%)
      if (input.operation === "earn") {
        delta =
          input.amount !== undefined && input.amount > 0
            ? input.amount
            : Math.round(((input.purchaseAmountCents ?? 0) * tenant.cashbackPercentBps) / 10_000);
      } else {
        delta = -Math.abs(input.amount ?? 0);
      }
    }

    if (delta === 0) {
      throw new AppError("Valor da movimentação deve ser maior que zero.", 400, "INVALID_AMOUNT");
    }

    const kind = `${input.modality}_${input.operation}`;
    const expiresAt =
      delta > 0
        ? new Date(Date.now() + tenant.creditValidityDays * 24 * 60 * 60 * 1000)
        : null;

    // Débito condicional atômico impede saldo negativo mesmo em concorrência
    const updatedRows =
      input.modality === "points"
        ? await tx
            .update(walletAccounts)
            .set({
              pointsBalance: sql`${walletAccounts.pointsBalance} + ${delta}`,
              updatedAt: new Date(),
            })
            .where(
              delta < 0
                ? and(
                    eq(walletAccounts.id, account.id),
                    sql`${walletAccounts.pointsBalance} >= ${Math.abs(delta)}`,
                  )
                : eq(walletAccounts.id, account.id),
            )
            .returning()
        : await tx
            .update(walletAccounts)
            .set({
              cashbackBalanceCents: sql`${walletAccounts.cashbackBalanceCents} + ${delta}`,
              updatedAt: new Date(),
            })
            .where(
              delta < 0
                ? and(
                    eq(walletAccounts.id, account.id),
                    sql`${walletAccounts.cashbackBalanceCents} >= ${Math.abs(delta)}`,
                  )
                : eq(walletAccounts.id, account.id),
            )
            .returning();

    if (updatedRows.length === 0) {
      throw new AppError("Saldo insuficiente para este resgate ou estorno.", 409, "INSUFFICIENT_BALANCE");
    }

    const [entry] = await tx
      .insert(walletLedger)
      .values({
        id: crypto.randomUUID(),
        tenantId: ctx.tenantId,
        customerId: cust.id,
        accountId: account.id,
        kind,
        amount: delta,
        purchaseAmountCents: input.purchaseAmountCents ?? null,
        idempotencyKey: input.idempotencyKey,
        note: input.note ?? null,
        expiresAt,
        actorUserId: ctx.userId,
      })
      .returning();

    await tx.insert(auditLogs).values({
      id: crypto.randomUUID(),
      tenantId: ctx.tenantId,
      actorUserId: ctx.userId,
      action: `wallet.${kind}`,
      entityType: "wallet_ledger",
      entityId: entry.id,
      metadata: { customerId: cust.id, delta, purchaseAmountCents: input.purchaseAmountCents ?? null },
    });

    return { entry, account: updatedRows[0], duplicate: false };
  });
}

export async function getCustomerWalletLedger(ctx: TenantContext, customerId: string) {
  const db = await ensureDbReady();
  const [account] = await db
    .select()
    .from(walletAccounts)
    .where(and(eq(walletAccounts.tenantId, ctx.tenantId), eq(walletAccounts.customerId, customerId)))
    .limit(1);

  const entries = await db
    .select()
    .from(walletLedger)
    .where(and(eq(walletLedger.tenantId, ctx.tenantId), eq(walletLedger.customerId, customerId)))
    .orderBy(desc(walletLedger.createdAt))
    .limit(50);

  return {
    account: account ?? { pointsBalance: 0, cashbackBalanceCents: 0 },
    entries,
  };
}
