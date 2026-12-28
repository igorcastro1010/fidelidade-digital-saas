import crypto from "node:crypto";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { ensureDbReady } from "@/db";
import { auditLogs, campaignRewards, campaigns } from "@/db/schema";
import { AppError, type TenantContext } from "@/lib/auth-guard";

export const campaignRewardTierSchema = z.object({
  campaignId: z.string().min(1),
  stampsThreshold: z.coerce.number().int().min(1).max(20),
  title: z.string().trim().min(2, "Informe o prêmio do nível").max(100),
  description: z.string().trim().max(240).optional().nullable(),
});

export async function listCampaignRewardTiers(tenantId: string, campaignId: string) {
  const db = await ensureDbReady();
  return db
    .select()
    .from(campaignRewards)
    .where(and(eq(campaignRewards.tenantId, tenantId), eq(campaignRewards.campaignId, campaignId)))
    .orderBy(asc(campaignRewards.stampsThreshold));
}

export async function upsertCampaignRewardTier(ctx: TenantContext, rawInput: unknown) {
  if (ctx.role !== "owner") {
    throw new AppError("Apenas o proprietário pode configurar recompensas.", 403, "FORBIDDEN");
  }
  const input = campaignRewardTierSchema.parse(rawInput);
  const db = await ensureDbReady();

  const [camp] = await db
    .select()
    .from(campaigns)
    .where(and(eq(campaigns.id, input.campaignId), eq(campaigns.tenantId, ctx.tenantId)))
    .limit(1);
  if (!camp) throw new AppError("Campanha não encontrada.", 404, "NOT_FOUND");
  if (input.stampsThreshold > camp.stampsRequired) {
    throw new AppError(
      `O nível (${input.stampsThreshold}) não pode ultrapassar a meta da campanha (${camp.stampsRequired}).`,
      400,
      "INVALID_THRESHOLD",
    );
  }

  const id = crypto.randomUUID();
  await db
    .insert(campaignRewards)
    .values({
      id,
      tenantId: ctx.tenantId,
      campaignId: camp.id,
      stampsThreshold: input.stampsThreshold,
      title: input.title,
      description: input.description ?? null,
      active: true,
    })
    .onConflictDoUpdate({
      target: [campaignRewards.campaignId, campaignRewards.stampsThreshold],
      set: { title: input.title, description: input.description ?? null, active: true },
    });

  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "campaign.reward_tier_saved",
    entityType: "campaign_reward",
    entityId: camp.id,
    metadata: { stampsThreshold: input.stampsThreshold, title: input.title },
  });

  return listCampaignRewardTiers(ctx.tenantId, camp.id);
}

export async function deleteCampaignRewardTier(ctx: TenantContext, tierId: string) {
  if (ctx.role !== "owner") {
    throw new AppError("Apenas o proprietário pode remover níveis.", 403, "FORBIDDEN");
  }
  const db = await ensureDbReady();
  await db
    .delete(campaignRewards)
    .where(and(eq(campaignRewards.id, tierId), eq(campaignRewards.tenantId, ctx.tenantId)));
  return { ok: true };
}
