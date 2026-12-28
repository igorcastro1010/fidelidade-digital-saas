import { and, desc, eq, ilike, or, inArray, ne } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { campaigns, customers, loyaltyCards, rewards } from "@/db/schema";
import { jsonError, requireTenantAccess } from "@/lib/auth-guard";
import { verifyQrToken } from "@/lib/qr-token";

export async function GET(req: Request) {
  try {
    const ctx = await requireTenantAccess();
    const db = await ensureDbReady();
    const url = new URL(req.url);
    const q = (url.searchParams.get("q") || "").trim();
    const qrToken = req.headers.get("x-seloo-qr")?.trim() ?? "";

    let targetCustomerId: string | null = null;
    let targetRewardId: string | null = null;

    if (qrToken) {
      const payload = verifyQrToken(qrToken);
      if (!payload) {
        return Response.json(
          { error: "QR Code inválido ou expirado.", code: "INVALID_QR" },
          { status: 400 },
        );
      }
      if (payload.tenantId !== ctx.tenantId) {
        return Response.json(
          { error: "QR Code pertence a outro estabelecimento.", code: "TENANT_ISOLATION_DENIED" },
          { status: 403 },
        );
      }
      if (payload.kind === "customer_qr") targetCustomerId = payload.subjectId;
      if (payload.kind === "reward_qr") targetRewardId = payload.subjectId;
    }

    if (targetRewardId) {
      const [rew] = await db
        .select({
          id: rewards.id,
          title: rewards.title,
          redeemCode: rewards.redeemCode,
          status: rewards.status,
          customerName: customers.displayName,
          campaignName: campaigns.name,
        })
        .from(rewards)
        .innerJoin(customers, eq(customers.id, rewards.customerId))
        .innerJoin(campaigns, eq(campaigns.id, rewards.campaignId))
        .where(and(eq(rewards.id, targetRewardId), eq(rewards.tenantId, ctx.tenantId)))
        .limit(1);
      return Response.json({ kind: "reward", reward: rew ?? null, customers: [] });
    }

    const baseCond = targetCustomerId
      ? and(eq(customers.tenantId, ctx.tenantId), eq(customers.id, targetCustomerId))
      : q
        ? and(
            eq(customers.tenantId, ctx.tenantId),
            or(
              ilike(customers.displayName, `%${q}%`),
              ilike(customers.email, `%${q}%`),
              ilike(customers.publicCode, `%${q}%`),
            ),
          )
        : eq(customers.tenantId, ctx.tenantId);

    const custList = await db
      .select({
        id: customers.id,
        publicCode: customers.publicCode,
        displayName: customers.displayName,
        email: customers.email,
        phone: customers.phone,
        createdAt: customers.createdAt,
      })
      .from(customers)
      .where(baseCond)
      .orderBy(desc(customers.createdAt))
      .limit(50);

    const ids = custList.map((c) => c.id);
    if (!ids.length) return Response.json({ kind: "customers", customers: [] });
    const cards = await db
      .select({
        cardId: loyaltyCards.id,
        customerId: loyaltyCards.customerId,
        campaignId: loyaltyCards.campaignId,
        campaignName: campaigns.name,
        rewardTitle: campaigns.rewardTitle,
        stampsCount: loyaltyCards.stampsCount,
        stampsRequired: campaigns.stampsRequired,
        cycleNumber: loyaltyCards.cycleNumber,
        status: loyaltyCards.status,
      })
      .from(loyaltyCards)
      .innerJoin(campaigns, eq(campaigns.id, loyaltyCards.campaignId))
      .where(
        and(
          eq(loyaltyCards.tenantId, ctx.tenantId),
          inArray(loyaltyCards.customerId, ids),
          ne(loyaltyCards.status, "closed"),
        ),
      );

    const availRewards = await db
      .select({
        id: rewards.id,
        customerId: rewards.customerId,
        title: rewards.title,
        redeemCode: rewards.redeemCode,
        status: rewards.status,
      })
      .from(rewards)
      .where(
        and(
          eq(rewards.tenantId, ctx.tenantId),
          eq(rewards.status, "available"),
          inArray(rewards.customerId, ids),
        ),
      );

    const enriched = custList.map((c) => ({
      ...c,
      cards: cards.filter((card) => card.customerId === c.id),
      availableRewards: availRewards.filter((r) => r.customerId === c.id),
    }));

    return Response.json({ kind: "customers", customers: enriched });
  } catch (err) {
    return jsonError(err);
  }
}
