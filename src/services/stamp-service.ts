import crypto from "node:crypto";
import { and, count, desc, eq, gte, isNull, or, sql } from "drizzle-orm";
import { z } from "zod";
import { ensureDbReady } from "@/db";
import {
  auditLogs,
  campaignRewards,
  campaigns,
  customers,
  ephemeralTokens,
  loyaltyCards,
  pushNotificationsLog,
  pushSubscriptions,
  rewards,
  stamps,
  user,
} from "@/db/schema";
import { AppError, type TenantContext } from "@/lib/auth-guard";
import { verifyQrToken } from "@/lib/qr-token";
import { checkRateLimit } from "@/lib/rate-limit";
import { assertTenantActive } from "./tenant-service";

export const issueStampSchema = z.object({
  cardId: z.string().min(1).optional(),
  qrToken: z.string().min(1).optional(),
  campaignId: z.string().min(1).optional(),
  customerId: z.string().min(1).optional(),
  idempotencyKey: z.string().trim().min(6, "idempotencyKey obrigatória").max(120),
  note: z.string().trim().max(200).optional(),
  source: z.enum(["qr", "manual"]).default("manual"),
});

export const reverseStampSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Informe uma justificativa com pelo menos 5 caracteres")
    .max(240),
});

function startOfDayUtcForTimezone(date: Date): Date {
  // Simplificação conservadora de janela de 24h corridas ou início do dia UTC-3 (America/Fortaleza)
  const copy = new Date(date.getTime());
  copy.setUTCHours(3, 0, 0, 0);
  if (copy.getTime() > date.getTime()) {
    copy.setUTCDate(copy.getUTCDate() - 1);
  }
  return copy;
}

export async function issueStamp(ctx: TenantContext, rawInput: unknown) {
  assertTenantActive(ctx.tenantStatus);
  const input = issueStampSchema.parse(rawInput);

  const rl = checkRateLimit(`stamp:${ctx.tenantId}:${ctx.userId}`, 60, 60_000);
  if (!rl.allowed) {
    throw new AppError(
      "Muitas requisições em sequência. Aguarde um instante.",
      429,
      "RATE_LIMITED",
    );
  }

  const db = await ensureDbReady();

  // 1. Checagem rápida de idempotência: se a mesma chave já foi processada neste tenant, retorna o resultado original
  const [existingStamp] = await db
    .select()
    .from(stamps)
    .where(eq(stamps.idempotencyKey, input.idempotencyKey))
    .limit(1);

  if (existingStamp) {
    if (
      existingStamp.tenantId !== ctx.tenantId ||
      (input.cardId && existingStamp.cardId !== input.cardId)
    ) {
      throw new AppError("Chave de idempotência inválida.", 409, "IDEMPOTENCY_CONFLICT");
    }
    const [existingCard] = await db
      .select()
      .from(loyaltyCards)
      .where(eq(loyaltyCards.id, existingStamp.cardId))
      .limit(1);
    return {
      stamp: existingStamp,
      card: existingCard,
      rewardUnlocked: null,
      bonusRewardsUnlocked: [],
      duplicate: true,
    };
  }

  return db.transaction(async (tx) => {
    // 2. Se veio QR Token assinado, valida assinatura, expiração, tenant e proteção contra replay
    let resolvedCustomerId = input.customerId ?? null;
    let source = input.source;

    if (input.qrToken) {
      const payload = verifyQrToken(input.qrToken);
      if (!payload || payload.kind !== "customer_qr") {
        throw new AppError(
          "QR Code inválido ou expirado. Peça ao cliente para atualizar.",
          400,
          "INVALID_QR",
        );
      }
      if (payload.tenantId !== ctx.tenantId) {
        throw new AppError(
          "Este QR Code pertence a outro estabelecimento.",
          403,
          "TENANT_ISOLATION_DENIED",
        );
      }

      // Registra uso único (replay protection)
      const inserted = await tx
        .insert(ephemeralTokens)
        .values({
          jti: payload.jti,
          tenantId: payload.tenantId,
          kind: payload.kind,
          subjectId: payload.subjectId,
          expiresAt: new Date(payload.exp * 1000),
          usedAt: new Date(),
        })
        .onConflictDoNothing()
        .returning({ jti: ephemeralTokens.jti });

      if (inserted.length === 0) {
        throw new AppError(
          "Este QR Code já foi utilizado. Peça ao cliente para gerar um novo.",
          409,
          "QR_ALREADY_USED",
        );
      }

      resolvedCustomerId = payload.subjectId;
      source = "qr";
    }

    // 3. Executa toda a operação em transação atômica
    let cardRow;
    if (input.cardId) {
      const [found] = await tx
        .select()
        .from(loyaltyCards)
        .where(and(eq(loyaltyCards.id, input.cardId), eq(loyaltyCards.tenantId, ctx.tenantId)))
        .limit(1)
        .for("update");
      cardRow = found;
    } else if (resolvedCustomerId) {
      const conds = [
        eq(loyaltyCards.tenantId, ctx.tenantId),
        eq(loyaltyCards.customerId, resolvedCustomerId),
        eq(loyaltyCards.status, "active"),
      ];
      if (input.campaignId) conds.push(eq(loyaltyCards.campaignId, input.campaignId));
      const [found] = await tx
        .select()
        .from(loyaltyCards)
        .where(and(...conds))
        .orderBy(desc(loyaltyCards.cycleNumber))
        .limit(1)
        .for("update");
      cardRow = found;
    }

    if (!cardRow) {
      throw new AppError(
        "Cartão ativo não encontrado para este cliente neste estabelecimento.",
        404,
        "CARD_NOT_FOUND",
      );
    }

    if (
      (resolvedCustomerId && resolvedCustomerId !== cardRow.customerId) ||
      (input.campaignId && input.campaignId !== cardRow.campaignId)
    ) {
      throw new AppError("Cartão incompatível com a operação.", 409, "CARD_MISMATCH");
    }
    const [cust] = await tx
      .select()
      .from(customers)
      .where(and(eq(customers.id, cardRow.customerId), eq(customers.tenantId, ctx.tenantId)))
      .limit(1);

    if (!cust) {
      throw new AppError(
        "Cliente não encontrado neste estabelecimento.",
        404,
        "CUSTOMER_NOT_FOUND",
      );
    }

    // Antifraude: cliente/funcionário nunca carimba o próprio cartão
    if (cust.userId === ctx.userId) {
      throw new AppError(
        "Operação bloqueada: você não pode adicionar selos ao próprio cartão.",
        403,
        "SELF_STAMP_FORBIDDEN",
      );
    }

    const [camp] = await tx
      .select()
      .from(campaigns)
      .where(and(eq(campaigns.id, cardRow.campaignId), eq(campaigns.tenantId, ctx.tenantId)))
      .limit(1);

    if (!camp || !camp.active) {
      throw new AppError("Campanha inativa ou encerrada.", 400, "CAMPAIGN_INACTIVE");
    }

    if (camp.validUntil && camp.validUntil.getTime() < Date.now()) {
      throw new AppError("Esta campanha já expirou.", 400, "CAMPAIGN_EXPIRED");
    }

    if (cardRow.status !== "active" || cardRow.stampsCount >= camp.stampsRequired) {
      throw new AppError(
        "Este cartão já atingiu a meta. Valide o resgate para iniciar novo ciclo.",
        409,
        "CARD_COMPLETED",
      );
    }

    // Limite diário de selos
    const dayStart = startOfDayUtcForTimezone(new Date());
    const [{ todayCount }] = await tx
      .select({ todayCount: count() })
      .from(stamps)
      .where(
        and(
          eq(stamps.cardId, cardRow.id),
          isNull(stamps.reversedAt),
          gte(stamps.createdAt, dayStart),
        ),
      );

    if (Number(todayCount) >= camp.maxStampsPerDay) {
      throw new AppError(
        `Limite diário de ${camp.maxStampsPerDay} selo(s) atingido para este cartão.`,
        429,
        "DAILY_STAMP_LIMIT",
      );
    }

    // Insere selo com proteção de chave única (idempotency_key)
    const stampId = crypto.randomUUID();
    const insertedStamps = await tx
      .insert(stamps)
      .values({
        id: stampId,
        tenantId: ctx.tenantId,
        campaignId: camp.id,
        cardId: cardRow.id,
        customerId: cust.id,
        issuedByUserId: ctx.userId,
        idempotencyKey: input.idempotencyKey,
        note: input.note ?? null,
        source,
      })
      .onConflictDoNothing()
      .returning();

    if (insertedStamps.length === 0) {
      const [dup] = await tx
        .select()
        .from(stamps)
        .where(eq(stamps.idempotencyKey, input.idempotencyKey))
        .limit(1);
      if (!dup || dup.tenantId !== ctx.tenantId || dup.cardId !== cardRow.id) {
        throw new AppError("Chave incompatível.", 409, "IDEMPOTENCY_CONFLICT");
      }
      return {
        stamp: dup,
        card: cardRow,
        rewardUnlocked: null,
        bonusRewardsUnlocked: [],
        duplicate: true,
      };
    }

    // Atualização atômica condicional respeitando stampsRequired
    const [updatedCard] = await tx
      .update(loyaltyCards)
      .set({
        stampsCount: sql`${loyaltyCards.stampsCount} + 1`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(loyaltyCards.id, cardRow.id),
          eq(loyaltyCards.tenantId, ctx.tenantId),
          eq(loyaltyCards.status, "active"),
          sql`${loyaltyCards.stampsCount} < ${camp.stampsRequired}`,
        ),
      )
      .returning();

    if (!updatedCard) {
      throw new AppError("Cartão já completado por outra operação simultânea.", 409, "CONFLICT");
    }

    let rewardUnlocked = null;
    const bonusRewardsUnlocked: (typeof rewards.$inferSelect)[] = [];

    // V1.2.2 — Verifica níveis intermediários (múltiplas recompensas) atingidos exatamente neste selo
    const tierMatches = await tx
      .select()
      .from(campaignRewards)
      .where(
        and(
          eq(campaignRewards.campaignId, camp.id),
          eq(campaignRewards.tenantId, ctx.tenantId),
          eq(campaignRewards.stampsThreshold, updatedCard.stampsCount),
          eq(campaignRewards.active, true),
        ),
      );

    for (const tier of tierMatches) {
      if (tier.stampsThreshold < camp.stampsRequired) {
        const [bonus] = await tx
          .insert(rewards)
          .values({
            id: crypto.randomUUID(),
            tenantId: ctx.tenantId,
            campaignId: camp.id,
            cardId: updatedCard.id,
            customerId: cust.id,
            title: tier.title,
            tierThreshold: tier.stampsThreshold,
            redeemCode: `SL-${crypto.randomBytes(3).toString("hex").toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`,
            status: "available",
            note: `Nível intermediário: ${tier.stampsThreshold} selos`,
          })
          .returning();
        bonusRewardsUnlocked.push(bonus);
      }
    }

    if (updatedCard.stampsCount >= camp.stampsRequired) {
      await tx
        .update(loyaltyCards)
        .set({ status: "completed", completedAt: new Date(), updatedAt: new Date() })
        .where(eq(loyaltyCards.id, updatedCard.id));

      updatedCard.status = "completed";

      const rewardId = crypto.randomUUID();
      const redeemCode = `SL-${crypto.randomBytes(3).toString("hex").toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
      const [createdReward] = await tx
        .insert(rewards)
        .values({
          id: rewardId,
          tenantId: ctx.tenantId,
          campaignId: camp.id,
          cardId: updatedCard.id,
          customerId: cust.id,
          title: camp.rewardTitle,
          redeemCode,
          status: "available",
        })
        .returning();
      rewardUnlocked = createdReward;
    }

    const [consent] = await tx.select({ id: pushSubscriptions.id }).from(pushSubscriptions)
      .where(and(eq(pushSubscriptions.userId, cust.userId), eq(pushSubscriptions.tenantId, ctx.tenantId),
        eq(pushSubscriptions.active, true))).limit(1);
    if (consent) {
      const prize = rewardUnlocked || bonusRewardsUnlocked.length > 0;
      await tx.insert(pushNotificationsLog).values({
        id: crypto.randomUUID(), tenantId: ctx.tenantId, userId: cust.userId,
        category: prize ? "reward_available" : "new_stamp",
        dedupKey: `stamp:${stampId}`, title: "Seloo",
        body: prize ? "Confira seu prêmio na carteira." : "Sua carteira recebeu um selo.",
      }).onConflictDoNothing();
    }

    await tx.insert(auditLogs).values({
      id: crypto.randomUUID(),
      tenantId: ctx.tenantId,
      actorUserId: ctx.userId,
      action: rewardUnlocked ? "stamp.issued_reward_unlocked" : "stamp.issued",
      entityType: "stamp",
      entityId: stampId,
      metadata: {
        cardId: updatedCard.id,
        customerId: cust.id,
        stampsCount: updatedCard.stampsCount,
        stampsRequired: camp.stampsRequired,
        bonusRewardsUnlocked: bonusRewardsUnlocked.length,
        source,
      },
    });

    return {
      stamp: insertedStamps[0],
      card: updatedCard,
      rewardUnlocked,
      bonusRewardsUnlocked,
      duplicate: false,
    };
  });
}

export async function reverseStamp(ctx: TenantContext, stampId: string, rawInput: unknown) {
  if (ctx.role !== "owner" && ctx.role !== "manager") {
    throw new AppError("Apenas proprietário ou gerente pode estornar selos.", 403, "FORBIDDEN");
  }
  assertTenantActive(ctx.tenantStatus);
  const input = reverseStampSchema.parse(rawInput);
  const db = await ensureDbReady();

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(stamps)
      .where(and(eq(stamps.id, stampId), eq(stamps.tenantId, ctx.tenantId)))
      .limit(1);

    if (!existing) {
      throw new AppError("Selo não encontrado neste estabelecimento.", 404, "NOT_FOUND");
    }
    if (existing.reversedAt) {
      throw new AppError("Este selo já foi estornado.", 409, "ALREADY_REVERSED");
    }

    const [card] = await tx
      .select()
      .from(loyaltyCards)
      .where(and(eq(loyaltyCards.id, existing.cardId), eq(loyaltyCards.tenantId, ctx.tenantId)))
      .for("update");
    if (!card || card.status === "closed")
      throw new AppError("Ciclo encerrado.", 409, "REWARD_ALREADY_REDEEMED");
    const affected = or(
      isNull(rewards.tierThreshold),
      gte(rewards.tierThreshold, card.stampsCount),
    );
    const [redeemed] = await tx
      .select({ id: rewards.id })
      .from(rewards)
      .where(and(eq(rewards.cardId, existing.cardId), eq(rewards.status, "redeemed"), affected))
      .limit(1);

    if (redeemed) {
      throw new AppError(
        "Não é possível estornar um selo após o resgate da recompensa.",
        409,
        "REWARD_ALREADY_REDEEMED",
      );
    }

    const [reversed] = await tx
      .update(stamps)
      .set({
        reversedAt: new Date(),
        reversedByUserId: ctx.userId,
        reversalReason: input.reason,
      })
      .where(and(eq(stamps.id, stampId), isNull(stamps.reversedAt)))
      .returning();

    if (!reversed) {
      throw new AppError("Este selo já foi estornado simultaneamente.", 409, "ALREADY_REVERSED");
    }

    // Cancela recompensa ainda não resgatada se o cartão voltar abaixo da meta
    await tx
      .update(rewards)
      .set({ status: "cancelled" })
      .where(and(eq(rewards.cardId, existing.cardId), eq(rewards.status, "available"), affected));

    await tx
      .update(loyaltyCards)
      .set({
        stampsCount: sql`GREATEST(0, ${loyaltyCards.stampsCount} - 1)`,
        status: "active",
        completedAt: null,
        updatedAt: new Date(),
      })
      .where(eq(loyaltyCards.id, existing.cardId));

    await tx.insert(auditLogs).values({
      id: crypto.randomUUID(),
      tenantId: ctx.tenantId,
      actorUserId: ctx.userId,
      action: "stamp.reversed",
      entityType: "stamp",
      entityId: stampId,
      metadata: { reason: input.reason, cardId: existing.cardId },
    });

    return reversed;
  });
}

export async function listRecentStamps(ctx: TenantContext, limit = 25) {
  const db = await ensureDbReady();
  return db
    .select({
      id: stamps.id,
      cardId: stamps.cardId,
      customerName: customers.displayName,
      campaignName: campaigns.name,
      issuedByName: user.name,
      source: stamps.source,
      note: stamps.note,
      reversedAt: stamps.reversedAt,
      reversalReason: stamps.reversalReason,
      createdAt: stamps.createdAt,
    })
    .from(stamps)
    .innerJoin(customers, eq(customers.id, stamps.customerId))
    .innerJoin(campaigns, eq(campaigns.id, stamps.campaignId))
    .innerJoin(user, eq(user.id, stamps.issuedByUserId))
    .where(eq(stamps.tenantId, ctx.tenantId))
    .orderBy(desc(stamps.createdAt))
    .limit(limit);
}
