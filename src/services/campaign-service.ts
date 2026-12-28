import crypto from "node:crypto";
import { and, count, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { ensureDbReady } from "@/db";
import { campaigns, plans, tenants, loyaltyCards, auditLogs } from "@/db/schema";
import { AppError, type TenantContext } from "@/lib/auth-guard";
import { recordAuditLog } from "./audit-service";
import { assertTenantActive } from "./tenant-service";

export const campaignSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome da campanha").max(80),
  description: z.string().trim().max(300).optional().nullable(),
  rewardTitle: z.string().trim().min(2, "Informe a recompensa").max(100),
  rewardDescription: z.string().trim().max(300).optional().nullable(),
  stampsRequired: z.coerce.number().int().min(3).max(20).default(10),
  cardColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default("#14161A"),
  stampColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default("#14B8A6"),
  stampIcon: z.string().trim().min(1).max(30).default("wrench"),
  rulesText: z.string().trim().max(500).optional().nullable(),
  eligibilityCriteria: z.string().trim().max(300).optional().nullable(),
  maxStampsPerDay: z.coerce.number().int().min(1).max(20).default(3),
  allowMultipleCycles: z.boolean().default(true),
  validUntil: z.string().optional().nullable(),
  active: z.boolean().default(true),
});

export async function enforcePlanCampaignLimit(
  tenantId: string,
  transaction?: Pick<Awaited<ReturnType<typeof ensureDbReady>>, "select">,
) {
  const db = transaction ?? (await ensureDbReady());
  const [row] = await db
    .select({ maxCampaigns: plans.maxCampaigns, planName: plans.name })
    .from(tenants)
    .innerJoin(plans, eq(plans.id, tenants.planId))
    .where(eq(tenants.id, tenantId))
    .limit(1);

  if (!row || row.maxCampaigns === null) return;

  const [{ total }] = await db
    .select({ total: count() })
    .from(campaigns)
    .where(and(eq(campaigns.tenantId, tenantId), eq(campaigns.active, true)));

  if (Number(total) >= row.maxCampaigns) {
    throw new AppError(
      `Limite de ${row.maxCampaigns} campanha(s) ativa(s) atingido no plano ${row.planName}.`,
      403,
      "PLAN_LIMIT_CAMPAIGNS",
    );
  }
}

export async function listCampaigns(ctx: TenantContext) {
  const db = await ensureDbReady();
  return db
    .select()
    .from(campaigns)
    .where(eq(campaigns.tenantId, ctx.tenantId))
    .orderBy(desc(campaigns.createdAt));
}

export async function createCampaign(ctx: TenantContext, rawInput: unknown) {
  if (ctx.role !== "owner") {
    throw new AppError("Apenas o proprietário pode criar campanhas.", 403, "FORBIDDEN");
  }
  assertTenantActive(ctx.tenantStatus);
  const input = campaignSchema.parse(rawInput);

  if (input.active) {
    await enforcePlanCampaignLimit(ctx.tenantId);
  }

  const db = await ensureDbReady();
  const id = crypto.randomUUID();
  const joinCode =
    crypto
      .randomBytes(6)
      .toString("base64url")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 10) || crypto.randomBytes(4).toString("hex").toUpperCase();
  const validUntil = input.validUntil ? new Date(input.validUntil) : null;
  if (validUntil && Number.isNaN(validUntil.getTime())) {
    throw new AppError("Data de validade inválida.", 400, "INVALID_DATE");
  }

  await db.insert(campaigns).values({
    id,
    tenantId: ctx.tenantId,
    name: input.name,
    description: input.description ?? null,
    rewardTitle: input.rewardTitle,
    rewardDescription: input.rewardDescription ?? null,
    stampsRequired: input.stampsRequired,
    cardColor: input.cardColor,
    stampColor: input.stampColor,
    stampIcon: input.stampIcon,
    rulesText: input.rulesText ?? null,
    eligibilityCriteria: input.eligibilityCriteria ?? null,
    maxStampsPerDay: input.maxStampsPerDay,
    allowMultipleCycles: input.allowMultipleCycles,
    validUntil,
    joinCode,
    active: input.active,
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "campaign.created",
    entityType: "campaign",
    entityId: id,
    metadata: { name: input.name, stampsRequired: input.stampsRequired },
  });

  const [created] = await db
    .select()
    .from(campaigns)
    .where(and(eq(campaigns.id, id), eq(campaigns.tenantId, ctx.tenantId)))
    .limit(1);
  return created;
}

export async function updateCampaign(ctx: TenantContext, campaignId: string, rawInput: unknown) {
  if (ctx.role !== "owner") {
    throw new AppError("Apenas o proprietário pode editar campanhas.", 403, "FORBIDDEN");
  }
  assertTenantActive(ctx.tenantStatus);
  // Zod 4 aplica defaults em campos opcionais. Um PATCH só altera as chaves enviadas.
  const parsed = campaignSchema.partial().parse(rawInput);
  const input = Object.fromEntries(
    Object.entries(parsed).filter(([key]) => Object.hasOwn(rawInput as object, key)),
  ) as typeof parsed;
  const connection = await ensureDbReady();
  return connection.transaction(async (db) => {
    const [existing] = await db
      .select()
      .from(campaigns)
      .where(and(eq(campaigns.id, campaignId), eq(campaigns.tenantId, ctx.tenantId)))
      .limit(1)
      .for("update");

    if (!existing) {
      throw new AppError("Campanha não encontrada neste estabelecimento.", 404, "NOT_FOUND");
    }

    if (input.active === true && !existing.active) {
      await enforcePlanCampaignLimit(ctx.tenantId, db);
    }

    const validUntil =
      input.validUntil === undefined
        ? existing.validUntil
        : input.validUntil
          ? new Date(input.validUntil)
          : null;

    if (validUntil && Number.isNaN(validUntil.getTime())) {
      throw new AppError("Data de validade inválida.", 400, "INVALID_DATE");
    }

    if (
      (input.stampsRequired !== undefined && input.stampsRequired !== existing.stampsRequired) ||
      (input.rewardTitle !== undefined && input.rewardTitle !== existing.rewardTitle) ||
      (validUntil && (!existing.validUntil || validUntil < existing.validUntil))
    ) {
      const [joined] = await db
        .select({ id: loyaltyCards.id })
        .from(loyaltyCards)
        .where(eq(loyaltyCards.campaignId, campaignId))
        .limit(1);
      if (joined)
        throw new AppError(
          "Há adesões. Crie outra campanha para mudar a meta, o prêmio ou encurtar a validade.",
          409,
          "ACQUIRED_RIGHTS",
        );
    }
    // Preserva histórico e cartões já concluídos: não altera retroativamente o progresso dos clientes.
    // Regras alteradas (ex.: meta de selos) são registradas em auditoria para rastreabilidade.
    const changedFields: Record<string, { from: unknown; to: unknown }> = {};
    if (input.name !== undefined && input.name !== existing.name) {
      changedFields.name = { from: existing.name, to: input.name };
    }
    if (input.rewardTitle !== undefined && input.rewardTitle !== existing.rewardTitle) {
      changedFields.rewardTitle = { from: existing.rewardTitle, to: input.rewardTitle };
    }
    if (input.stampsRequired !== undefined && input.stampsRequired !== existing.stampsRequired) {
      changedFields.stampsRequired = { from: existing.stampsRequired, to: input.stampsRequired };
    }
    if (input.maxStampsPerDay !== undefined && input.maxStampsPerDay !== existing.maxStampsPerDay) {
      changedFields.maxStampsPerDay = { from: existing.maxStampsPerDay, to: input.maxStampsPerDay };
    }
    if (input.active !== undefined && input.active !== existing.active) {
      changedFields.active = { from: existing.active, to: input.active };
    }

    await db
      .update(campaigns)
      .set({
        name: input.name ?? existing.name,
        description: input.description === undefined ? existing.description : input.description,
        rewardTitle: input.rewardTitle ?? existing.rewardTitle,
        rewardDescription:
          input.rewardDescription === undefined
            ? existing.rewardDescription
            : input.rewardDescription,
        stampsRequired: input.stampsRequired ?? existing.stampsRequired,
        cardColor: input.cardColor ?? existing.cardColor,
        stampColor: input.stampColor ?? existing.stampColor,
        stampIcon: input.stampIcon ?? existing.stampIcon,
        rulesText: input.rulesText === undefined ? existing.rulesText : input.rulesText,
        eligibilityCriteria:
          input.eligibilityCriteria === undefined
            ? existing.eligibilityCriteria
            : input.eligibilityCriteria,
        maxStampsPerDay: input.maxStampsPerDay ?? existing.maxStampsPerDay,
        allowMultipleCycles: input.allowMultipleCycles ?? existing.allowMultipleCycles,
        validUntil,
        active: input.active ?? existing.active,
        updatedAt: new Date(),
      })
      .where(and(eq(campaigns.id, campaignId), eq(campaigns.tenantId, ctx.tenantId)));

    await db.insert(auditLogs).values({
      id: crypto.randomUUID(),
      tenantId: ctx.tenantId,
      actorUserId: ctx.userId,
      action:
        input.active === false && existing.active
          ? "campaign.paused"
          : input.active === true && !existing.active
            ? "campaign.activated"
            : "campaign.updated",
      entityType: "campaign",
      entityId: campaignId,
      metadata: {
        changedFields,
        note: "Progresso e histórico dos cartões existentes preservados.",
      },
    });

    const [updated] = await db
      .select()
      .from(campaigns)
      .where(and(eq(campaigns.id, campaignId), eq(campaigns.tenantId, ctx.tenantId)))
      .limit(1);
    return updated;
  });
}

export async function listPublicCampaignsForTenant(tenantId: string) {
  const db = await ensureDbReady();
  return db
    .select({
      id: campaigns.id,
      name: campaigns.name,
      description: campaigns.description,
      rewardTitle: campaigns.rewardTitle,
      stampsRequired: campaigns.stampsRequired,
      cardColor: campaigns.cardColor,
      stampColor: campaigns.stampColor,
      stampIcon: campaigns.stampIcon,
      rulesText: campaigns.rulesText,
      validUntil: campaigns.validUntil,
      joinCode: campaigns.joinCode,
    })
    .from(campaigns)
    .where(and(eq(campaigns.tenantId, tenantId), eq(campaigns.active, true)))
    .orderBy(desc(campaigns.createdAt));
}
