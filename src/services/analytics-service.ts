import { and, count, eq, gte, isNull } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { campaigns, customers, rewards, stamps, user } from "@/db/schema";
import { AppError, type TenantContext } from "@/lib/auth-guard";
import { escapeCsvCell } from "@/lib/utils";

export type ReportPeriod = "7d" | "30d" | "90d" | "365d" | "all";

function getPeriodStart(period: ReportPeriod): Date | null {
  const now = Date.now();
  switch (period) {
    case "7d":
      return new Date(now - 7 * 24 * 60 * 60 * 1000);
    case "30d":
      return new Date(now - 30 * 24 * 60 * 60 * 1000);
    case "90d":
      return new Date(now - 90 * 24 * 60 * 60 * 1000);
    case "365d":
      return new Date(now - 365 * 24 * 60 * 60 * 1000);
    case "all":
      return null;
  }
}

export async function getTenantAnalytics(ctx: TenantContext, period: ReportPeriod = "30d") {
  if (ctx.role !== "owner" && ctx.role !== "manager") {
    throw new AppError("Permissão insuficiente para acessar relatórios.", 403, "FORBIDDEN");
  }
  const db = await ensureDbReady();
  const since = getPeriodStart(period);

  const allCustomers = await db
    .select({
      id: customers.id,
      displayName: customers.displayName,
      email: customers.email,
      createdAt: customers.createdAt,
    })
    .from(customers)
    .where(eq(customers.tenantId, ctx.tenantId));

  const validStamps = await db
    .select({
      id: stamps.id,
      customerId: stamps.customerId,
      campaignId: stamps.campaignId,
      issuedByUserId: stamps.issuedByUserId,
      createdAt: stamps.createdAt,
    })
    .from(stamps)
    .where(and(eq(stamps.tenantId, ctx.tenantId), isNull(stamps.reversedAt)));

  const allRewards = await db
    .select({
      id: rewards.id,
      customerId: rewards.customerId,
      status: rewards.status,
      unlockedAt: rewards.unlockedAt,
      redeemedAt: rewards.redeemedAt,
    })
    .from(rewards)
    .where(eq(rewards.tenantId, ctx.tenantId));

  const allCampaigns = await db
    .select({ id: campaigns.id, name: campaigns.name })
    .from(campaigns)
    .where(eq(campaigns.tenantId, ctx.tenantId));

  const allUsers = await db.select({ id: user.id, name: user.name }).from(user);
  const userNames = new Map(allUsers.map((u) => [u.id, u.name]));
  const campNames = new Map(allCampaigns.map((c) => [c.id, c.name]));
  const custNames = new Map(allCustomers.map((c) => [c.id, c.displayName]));

  const periodStamps = since ? validStamps.filter((s) => s.createdAt >= since) : validStamps;
  const periodNewCustomers = since
    ? allCustomers.filter((c) => c.createdAt >= since)
    : allCustomers;
  const periodRedeemed = allRewards.filter(
    (r) => r.status === "redeemed" && (!since || (r.redeemedAt && r.redeemedAt >= since)),
  );
  const availableRewardsCount = allRewards.filter((r) => r.status === "available").length;

  const stampsByCustomer = new Map<string, number>();
  const stampsByCampaign = new Map<string, number>();
  const stampsByStaff = new Map<string, number>();
  const stampsByMonth = new Map<string, number>();
  const activeCustomerIds = new Set<string>();

  for (const s of periodStamps) {
    activeCustomerIds.add(s.customerId);
    stampsByCustomer.set(s.customerId, (stampsByCustomer.get(s.customerId) ?? 0) + 1);
    stampsByCampaign.set(s.campaignId, (stampsByCampaign.get(s.campaignId) ?? 0) + 1);
    stampsByStaff.set(s.issuedByUserId, (stampsByStaff.get(s.issuedByUserId) ?? 0) + 1);
    const monthKey = s.createdAt.toISOString().slice(0, 7);
    stampsByMonth.set(monthKey, (stampsByMonth.get(monthKey) ?? 0) + 1);
  }
  for (const r of periodRedeemed) {
    activeCustomerIds.add(r.customerId);
  }

  const totalCustomers = allCustomers.length;
  const activeCustomers = activeCustomerIds.size;
  const inactiveCustomers = Math.max(0, totalCustomers - activeCustomers);
  const returningCustomers = [...stampsByCustomer.values()].filter((v) => v >= 2).length;

  const returnFrequency =
    activeCustomers > 0 ? Number((periodStamps.length / activeCustomers).toFixed(2)) : null;
  const retentionRatePct =
    activeCustomers > 0 ? Number(((returningCustomers / activeCustomers) * 100).toFixed(1)) : null;

  const topCampaigns = [...stampsByCampaign.entries()]
    .map(([id, total]) => ({ id, name: campNames.get(id) ?? "Campanha", total }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 6);

  const topCustomers = [...stampsByCustomer.entries()]
    .map(([id, total]) => ({ id, name: custNames.get(id) ?? "Cliente", total }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 8);

  const staffPerformance = [...stampsByStaff.entries()]
    .map(([id, total]) => ({ id, name: userNames.get(id) ?? "Equipe", total }))
    .sort((a, b) => b.total - a.total);

  const monthlyEvolution = [...stampsByMonth.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, total]) => ({ month, total }));

  return {
    period,
    kpis: {
      totalCustomers,
      newCustomers: periodNewCustomers.length,
      activeCustomers,
      inactiveCustomers,
      stampsIssued: periodStamps.length,
      rewardsAvailable: availableRewardsCount,
      rewardsRedeemed: periodRedeemed.length,
      returnFrequency,
      retentionRatePct,
    },
    topCampaigns,
    topCustomers,
    staffPerformance,
    monthlyEvolution,
  };
}

export async function exportTenantReportCsv(ctx: TenantContext, period: ReportPeriod = "30d") {
  const analytics = await getTenantAnalytics(ctx, period);
  const lines = [
    ["Indicador", "Valor", "Periodo"].map(escapeCsvCell).join(";"),
    ["Total de clientes", analytics.kpis.totalCustomers, period].map(escapeCsvCell).join(";"),
    ["Novos clientes", analytics.kpis.newCustomers, period].map(escapeCsvCell).join(";"),
    ["Clientes ativos", analytics.kpis.activeCustomers, period].map(escapeCsvCell).join(";"),
    ["Clientes inativos", analytics.kpis.inactiveCustomers, period].map(escapeCsvCell).join(";"),
    ["Selos distribuidos", analytics.kpis.stampsIssued, period].map(escapeCsvCell).join(";"),
    ["Recompensas disponiveis", analytics.kpis.rewardsAvailable, period].map(escapeCsvCell).join(";"),
    ["Recompensas resgatadas", analytics.kpis.rewardsRedeemed, period].map(escapeCsvCell).join(";"),
    [
      "Frequencia media de retorno",
      analytics.kpis.returnFrequency ?? "N/A",
      period,
    ]
      .map(escapeCsvCell)
      .join(";"),
    [
      "Taxa de retencao (%)",
      analytics.kpis.retentionRatePct ?? "N/A",
      period,
    ]
      .map(escapeCsvCell)
      .join(";"),
    "",
    ["Cliente mais frequente", "Selos no periodo"].map(escapeCsvCell).join(";"),
    ...analytics.topCustomers.map((c) => [c.name, c.total].map(escapeCsvCell).join(";")),
  ];
  return lines.join("\n");
}

export async function countTenantActiveCustomers(tenantId: string) {
  const db = await ensureDbReady();
  const [{ total }] = await db
    .select({ total: count() })
    .from(customers)
    .where(eq(customers.tenantId, tenantId));
  return Number(total);
}

export async function countTenantStampsSince(tenantId: string, since: Date) {
  const db = await ensureDbReady();
  const [{ total }] = await db
    .select({ total: count() })
    .from(stamps)
    .where(and(eq(stamps.tenantId, tenantId), isNull(stamps.reversedAt), gte(stamps.createdAt, since)));
  return Number(total);
}
