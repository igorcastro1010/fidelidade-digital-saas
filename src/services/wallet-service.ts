import crypto from "node:crypto";
import { and, count, desc, eq, ne } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import {
  campaigns,
  customers,
  loyaltyCards,
  plans,
  rewards,
  stamps,
  tenants,
  user,
} from "@/db/schema";
import { AppError } from "@/lib/auth-guard";
import { createQrToken } from "@/lib/qr-token";
import { auditLogs, session, account, memberships, pushSubscriptions } from "@/db/schema";
import { assertTenantActive } from "./tenant-service";

export async function joinCampaignByCode(params: {
  userId: string;
  joinCode: string;
  phone?: string;
  marketingConsent?: boolean;
}) {
  const connection = await ensureDbReady();
  return connection.transaction(async (db) => {
    const code = params.joinCode.trim().toUpperCase();

    const [camp] = await db
      .select()
      .from(campaigns)
      .where(and(eq(campaigns.joinCode, code), eq(campaigns.active, true)))
      .limit(1)
      .for("update");

    if (!camp) {
      throw new AppError("Campanha não encontrada ou encerrada.", 404, "CAMPAIGN_NOT_FOUND");
    }

    if (camp.validUntil && camp.validUntil.getTime() <= Date.now()) {
      throw new AppError("Campanha expirada.", 400, "CAMPAIGN_EXPIRED");
    }
    const [tenant] = await db.select().from(tenants).where(eq(tenants.id, camp.tenantId)).limit(1);

    if (!tenant) throw new AppError("Estabelecimento não encontrado.", 404, "NOT_FOUND");
    assertTenantActive(tenant.status);

    const [u] = await db.select().from(user).where(eq(user.id, params.userId)).limit(1);
    if (!u) throw new AppError("Usuário não encontrado.", 404, "NOT_FOUND");

    // Cria ou reutiliza customer para este tenant
    let [cust] = await db
      .select()
      .from(customers)
      .where(and(eq(customers.tenantId, tenant.id), eq(customers.userId, u.id)))
      .limit(1);

    if (!cust) {
      // Verifica limite de clientes do plano
      const [plan] = await db.select().from(plans).where(eq(plans.id, tenant.planId)).limit(1);
      if (plan?.maxCustomers !== null && plan?.maxCustomers !== undefined) {
        const [{ total }] = await db
          .select({ total: count() })
          .from(customers)
          .where(eq(customers.tenantId, tenant.id));
        if (Number(total) >= plan.maxCustomers) {
          throw new AppError(
            `Este estabelecimento atingiu o limite de clientes do plano atual.`,
            403,
            "PLAN_LIMIT_CUSTOMERS",
          );
        }
      }

      const custId = crypto.randomUUID();
      const publicCode = `${tenant.slug.slice(0, 3).toUpperCase()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
      await db.insert(customers).values({
        id: custId,
        tenantId: tenant.id,
        userId: u.id,
        publicCode,
        displayName: u.name,
        email: u.email,
        phone: params.phone ?? null,
        marketingConsent: Boolean(params.marketingConsent),
      });
      [cust] = await db.select().from(customers).where(eq(customers.id, custId)).limit(1);
    }

    // Busca último ciclo existente ou cria ciclo 1
    const existingCards = await db
      .select()
      .from(loyaltyCards)
      .where(and(eq(loyaltyCards.campaignId, camp.id), eq(loyaltyCards.customerId, cust.id)))
      .orderBy(desc(loyaltyCards.cycleNumber));

    let card = existingCards[0];
    if (!card) {
      const cardId = crypto.randomUUID();
      await db.insert(loyaltyCards).values({
        id: cardId,
        tenantId: tenant.id,
        campaignId: camp.id,
        customerId: cust.id,
        cycleNumber: 1,
        stampsCount: 0,
        status: "active",
      });
      [card] = await db.select().from(loyaltyCards).where(eq(loyaltyCards.id, cardId)).limit(1);

      await db.insert(auditLogs).values({
        id: crypto.randomUUID(),
        tenantId: tenant.id,
        actorUserId: u.id,
        action: "card.joined",
        entityType: "loyalty_card",
        entityId: cardId,
        metadata: { campaignId: camp.id, customerId: cust.id },
      });
    }

    return { card, customer: cust, campaign: camp, tenantSlug: tenant.slug };
  });
}

export async function getCustomerWallet(userId: string) {
  const db = await ensureDbReady();

  const myCustomers = await db.select().from(customers).where(eq(customers.userId, userId));

  if (myCustomers.length === 0) {
    return { cards: [], rewards: [], history: [], profile: null };
  }

  const custIds = new Set(myCustomers.map((c) => c.id));

  const allCards = await db
    .select({
      cardId: loyaltyCards.id,
      tenantId: loyaltyCards.tenantId,
      tenantName: tenants.name,
      tenantSlug: tenants.slug,
      tenantLogoUrl: tenants.logoUrl,
      campaignId: campaigns.id,
      campaignName: campaigns.name,
      rewardTitle: campaigns.rewardTitle,
      stampsRequired: campaigns.stampsRequired,
      cardColor: campaigns.cardColor,
      stampColor: campaigns.stampColor,
      stampIcon: campaigns.stampIcon,
      rulesText: campaigns.rulesText,
      validUntil: campaigns.validUntil,
      cycleNumber: loyaltyCards.cycleNumber,
      stampsCount: loyaltyCards.stampsCount,
      status: loyaltyCards.status,
      customerId: loyaltyCards.customerId,
      customerName: customers.displayName,
      customerPublicCode: customers.publicCode,
    })
    .from(loyaltyCards)
    .innerJoin(customers, eq(customers.id, loyaltyCards.customerId))
    .innerJoin(campaigns, eq(campaigns.id, loyaltyCards.campaignId))
    .innerJoin(tenants, eq(tenants.id, loyaltyCards.tenantId))
    .where(and(eq(customers.userId, userId), ne(loyaltyCards.status, "closed")))
    .orderBy(desc(loyaltyCards.updatedAt));

  // Gera token QR efêmero por cartão (vinculado ao tenant e customer)
  const cardsWithQr = allCards.map((c) => {
    const qr = createQrToken({
      kind: "customer_qr",
      tenantId: c.tenantId,
      subjectId: c.customerId,
    });
    return {
      ...c,
      qrToken: qr.token,
      qrExp: qr.payload.exp,
    };
  });

  const allRewards = await db
    .select({
      id: rewards.id,
      tenantId: rewards.tenantId,
      tenantName: tenants.name,
      campaignName: campaigns.name,
      title: rewards.title,
      redeemCode: rewards.redeemCode,
      status: rewards.status,
      validUntil: campaigns.validUntil,
      unlockedAt: rewards.unlockedAt,
      redeemedAt: rewards.redeemedAt,
      customerId: rewards.customerId,
    })
    .from(rewards)
    .innerJoin(customers, eq(customers.id, rewards.customerId))
    .innerJoin(campaigns, eq(campaigns.id, rewards.campaignId))
    .innerJoin(tenants, eq(tenants.id, rewards.tenantId))
    .where(eq(customers.userId, userId))
    .orderBy(desc(rewards.unlockedAt));

  const rewardsWithQr = allRewards.map((r) => {
    const status =
      r.status === "available" && r.validUntil && r.validUntil.getTime() <= Date.now()
        ? "expired"
        : r.status;
    const qr =
      status === "available"
        ? createQrToken({ kind: "reward_qr", tenantId: r.tenantId, subjectId: r.id })
        : null;
    return {
      ...r,
      status,
      qrToken: qr?.token ?? null,
    };
  });

  const historyRows = await db
    .select({
      id: stamps.id,
      tenantName: tenants.name,
      campaignName: campaigns.name,
      note: stamps.note,
      source: stamps.source,
      reversedAt: stamps.reversedAt,
      reversalReason: stamps.reversalReason,
      createdAt: stamps.createdAt,
      customerId: stamps.customerId,
    })
    .from(stamps)
    .innerJoin(customers, eq(customers.id, stamps.customerId))
    .innerJoin(campaigns, eq(campaigns.id, stamps.campaignId))
    .innerJoin(tenants, eq(tenants.id, stamps.tenantId))
    .where(eq(customers.userId, userId))
    .orderBy(desc(stamps.createdAt))
    .limit(50);

  const [profile] = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      lgpdAcceptedAt: user.lgpdAcceptedAt,
      createdAt: user.createdAt,
    })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);

  return {
    cards: cardsWithQr,
    rewards: rewardsWithQr,
    history: historyRows.filter((h) => custIds.has(h.customerId)),
    profile: profile ?? null,
  };
}

export async function exportCustomerData(userId: string) {
  const wallet = await getCustomerWallet(userId);
  return {
    exportedAt: new Date().toISOString(),
    profile: wallet.profile,
    cards: wallet.cards.map((c) => {
      const copy: Record<string, unknown> = { ...c };
      delete copy.qrToken;
      return copy;
    }),
    rewards: wallet.rewards.map((r) => {
      const copy: Record<string, unknown> = { ...r };
      delete copy.qrToken;
      return copy;
    }),
    history: wallet.history,
  };
}

export async function deleteAndAnonymizeCustomerAccount(userId: string) {
  const connection = await ensureDbReady();
  return connection.transaction(async (db) => {
    const [linked] = await db
      .select({ id: memberships.id })
      .from(memberships)
      .where(and(eq(memberships.userId, userId), eq(memberships.active, true)))
      .limit(1);
    const [profile] = await db.select({ role: user.role }).from(user).where(eq(user.id, userId));
    if (linked || profile?.role !== "user")
      throw new AppError(
        "Transfira ou encerre seus vínculos administrativos antes da exclusão.",
        409,
        "ACTIVE_MEMBERSHIP",
      );
    await db.delete(session).where(eq(session.userId, userId));
    await db.delete(account).where(eq(account.userId, userId));
    await db.delete(pushSubscriptions).where(eq(pushSubscriptions.userId, userId));
    const anonSuffix = crypto.randomBytes(6).toString("hex");
    const anonEmail = `anonimizado+${anonSuffix}@seloo.invalid`;

    await db
      .update(customers)
      .set({
        displayName: "Cliente excluído (LGPD)",
        email: anonEmail,
        phone: null,
        marketingConsent: false,
      })
      .where(eq(customers.userId, userId));

    await db
      .update(user)
      .set({
        name: "Conta excluída",
        email: anonEmail,
        updatedAt: new Date(),
      })
      .where(eq(user.id, userId));

    await db.insert(auditLogs).values({
      id: crypto.randomUUID(),
      actorUserId: userId,
      action: "lgpd.account_anonymized",
      entityType: "user",
      entityId: userId,
    });

    return { ok: true };
  });
}
