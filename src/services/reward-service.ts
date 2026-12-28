import crypto from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { ensureDbReady } from "@/db";
import { auditLogs, campaigns, customers, loyaltyCards, rewards, user } from "@/db/schema";
import { AppError, type TenantContext } from "@/lib/auth-guard";
import { verifyQrToken } from "@/lib/qr-token";
import { checkRateLimit } from "@/lib/rate-limit";
import { assertTenantActive } from "./tenant-service";

export async function lookupRewardByCode(ctx: TenantContext, rawCode: string) {
  assertTenantActive(ctx.tenantStatus);
  const rl = checkRateLimit(`reward-lookup:${ctx.tenantId}:${ctx.userId}`, 30, 60_000);
  if (!rl.allowed) {
    throw new AppError(
      "Muitas tentativas em sequência. Aguarde 1 minuto antes de tentar novamente.",
      429,
      "RATE_LIMITED",
    );
  }

  const code = rawCode.trim().toUpperCase();
  if (code.length < 4) {
    throw new AppError("Código de resgate inválido.", 400, "INVALID_CODE");
  }

  const db = await ensureDbReady();
  const [found] = await db
    .select({
      id: rewards.id,
      tenantId: rewards.tenantId,
      title: rewards.title,
      redeemCode: rewards.redeemCode,
      status: rewards.status,
      unlockedAt: rewards.unlockedAt,
      redeemedAt: rewards.redeemedAt,
      customerName: customers.displayName,
      campaignName: campaigns.name,
      campaignValidUntil: campaigns.validUntil,
    })
    .from(rewards)
    .innerJoin(customers, eq(customers.id, rewards.customerId))
    .innerJoin(campaigns, eq(campaigns.id, rewards.campaignId))
    .where(eq(rewards.redeemCode, code))
    .limit(1);

  if (!found) {
    throw new AppError("Código de recompensa não encontrado.", 404, "NOT_FOUND");
  }
  if (found.tenantId !== ctx.tenantId) {
    await db.insert(auditLogs).values({
      id: crypto.randomUUID(),
      tenantId: ctx.tenantId,
      actorUserId: ctx.userId,
      action: "reward.cross_tenant_lookup_denied",
      entityType: "reward",
      metadata: { denied: true },
    });
    throw new AppError(
      "Este código pertence a outro estabelecimento.",
      403,
      "TENANT_ISOLATION_DENIED",
    );
  }

  const expired =
    found.campaignValidUntil !== null && found.campaignValidUntil.getTime() < Date.now();

  return {
    id: found.id,
    title: found.title,
    redeemCode: found.redeemCode,
    status: expired && found.status === "available" ? "expired" : found.status,
    unlockedAt: found.unlockedAt,
    redeemedAt: found.redeemedAt,
    customerName: found.customerName,
    campaignName: found.campaignName,
    expired,
  };
}

export const redeemRewardSchema = z.object({
  rewardId: z.string().min(1).optional(),
  redeemCode: z.string().trim().min(4).optional(),
  qrToken: z.string().min(1).optional(),
  idempotencyKey: z.string().trim().min(6).max(120),
  note: z.string().trim().max(200).optional(),
});

export async function redeemReward(ctx: TenantContext, rawInput: unknown) {
  assertTenantActive(ctx.tenantStatus);
  const rl = checkRateLimit(`reward-redeem:${ctx.tenantId}:${ctx.userId}`, 30, 60_000);
  if (!rl.allowed) {
    throw new AppError(
      "Muitas tentativas de resgate. Aguarde 1 minuto.",
      429,
      "RATE_LIMITED",
    );
  }
  const input = redeemRewardSchema.parse(rawInput);
  const db = await ensureDbReady();

  // Verifica idempotência prévia
  const [dup] = await db
    .select()
    .from(rewards)
    .where(eq(rewards.idempotencyKey, input.idempotencyKey))
    .limit(1);

  if (dup) {
    if (dup.tenantId !== ctx.tenantId || (input.rewardId && dup.id !== input.rewardId) || (input.redeemCode && input.redeemCode.trim().toUpperCase() !== dup.redeemCode)) {
      throw new AppError("Chave de idempotência inválida.", 409, "CONFLICT");
    }
    return { reward: dup, nextCard: null, duplicate: true };
  }

  let resolvedRewardId = input.rewardId ?? null;
  if (input.qrToken) {
    const payload = verifyQrToken(input.qrToken);
    if (!payload || payload.kind !== "reward_qr") {
      throw new AppError("QR Code de recompensa inválido ou expirado.", 400, "INVALID_QR");
    }
    if (payload.tenantId !== ctx.tenantId) {
      throw new AppError(
        "Esta recompensa pertence a outro estabelecimento.",
        403,
        "TENANT_ISOLATION_DENIED",
      );
    }
    resolvedRewardId = payload.subjectId;
  }

  return db.transaction(async (tx) => {
    let target;
    if (resolvedRewardId) {
      const [found] = await tx
        .select()
        .from(rewards)
        .where(and(eq(rewards.id, resolvedRewardId), eq(rewards.tenantId, ctx.tenantId)))
        .limit(1);
      target = found;
    } else if (input.redeemCode) {
      const [found] = await tx
        .select()
        .from(rewards)
        .where(
          and(
            eq(rewards.redeemCode, input.redeemCode.trim().toUpperCase()),
            eq(rewards.tenantId, ctx.tenantId),
          ),
        )
        .limit(1);
      target = found;
    }

    if (!target) {
      throw new AppError("Recompensa não encontrada neste estabelecimento.", 404, "NOT_FOUND");
    }

    // Mesma ordem de bloqueio do estorno.
    await tx.select({ id: loyaltyCards.id }).from(loyaltyCards)
      .where(eq(loyaltyCards.id, target.cardId)).for("update");
    // Valida expiração da campanha quando houver validade configurada
    const [campCheck] = await tx
      .select({ validUntil: campaigns.validUntil })
      .from(campaigns)
      .where(eq(campaigns.id, target.campaignId))
      .limit(1);

    if (campCheck?.validUntil && campCheck.validUntil.getTime() < Date.now()) {
      throw new AppError(
        "O prazo desta recompensa expirou conforme a validade da campanha.",
        400,
        "REWARD_EXPIRED",
      );
    }

    // UPDATE condicional atômico: impede resgates duplicados mesmo em concorrência extrema
    const [redeemed] = await tx
      .update(rewards)
      .set({
        status: "redeemed",
        redeemedAt: new Date(),
        redeemedByUserId: ctx.userId,
        idempotencyKey: input.idempotencyKey,
        note: input.note ?? null,
      })
      .where(
        and(
          eq(rewards.id, target.id),
          eq(rewards.tenantId, ctx.tenantId),
          eq(rewards.status, "available"),
        ),
      )
      .returning();

    if (!redeemed) {
      throw new AppError(
        "Esta recompensa já foi resgatada ou cancelada.",
        409,
        "REWARD_ALREADY_REDEEMED",
      );
    }

    // Fecha o cartão atual e inicia próximo ciclo se campanha permitir
    const [oldCard] = await tx
      .select()
      .from(loyaltyCards)
      .where(eq(loyaltyCards.id, redeemed.cardId))
      .limit(1);

    let nextCard = null;
    if (oldCard && redeemed.tierThreshold === null) {
      await tx
        .update(loyaltyCards)
        .set({ status: "closed", updatedAt: new Date() })
        .where(eq(loyaltyCards.id, oldCard.id));

      const [camp] = await tx
        .select()
        .from(campaigns)
        .where(eq(campaigns.id, oldCard.campaignId))
        .limit(1);

      if (camp?.allowMultipleCycles && camp.active) {
        const nextCycle = oldCard.cycleNumber + 1;
        const [created] = await tx
          .insert(loyaltyCards)
          .values({
            id: crypto.randomUUID(),
            tenantId: ctx.tenantId,
            campaignId: oldCard.campaignId,
            customerId: oldCard.customerId,
            cycleNumber: nextCycle,
            stampsCount: 0,
            status: "active",
          })
          .onConflictDoNothing()
          .returning();
        nextCard = created ?? null;
      }
    }

    await tx.insert(auditLogs).values({
      id: crypto.randomUUID(),
      tenantId: ctx.tenantId,
      actorUserId: ctx.userId,
      action: "reward.redeemed",
      entityType: "reward",
      entityId: redeemed.id,
      metadata: {
        title: redeemed.title,
        customerId: redeemed.customerId,
        nextCycleCardId: nextCard?.id ?? null,
      },
    });

    return { reward: redeemed, nextCard, duplicate: false };
  });
}

export async function listTenantRewards(ctx: TenantContext) {
  const db = await ensureDbReady();
  return db
    .select({
      id: rewards.id,
      title: rewards.title,
      redeemCode: rewards.redeemCode,
      status: rewards.status,
      unlockedAt: rewards.unlockedAt,
      redeemedAt: rewards.redeemedAt,
      customerName: customers.displayName,
      campaignName: campaigns.name,
      redeemedByName: user.name,
    })
    .from(rewards)
    .innerJoin(customers, eq(customers.id, rewards.customerId))
    .innerJoin(campaigns, eq(campaigns.id, rewards.campaignId))
    .leftJoin(user, eq(user.id, rewards.redeemedByUserId))
    .where(eq(rewards.tenantId, ctx.tenantId))
    .orderBy(desc(rewards.unlockedAt))
    .limit(100);
}
