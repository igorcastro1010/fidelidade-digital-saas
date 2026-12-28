import crypto from "node:crypto";
import { eq, and, ne } from "drizzle-orm";
import { z } from "zod";
import { ensureDbReady } from "@/db";
import { memberships, plans, subscriptions, tenants } from "@/db/schema";
import { AppError, type TenantContext } from "@/lib/auth-guard";
import { validateLogoUrl } from "@/lib/storage";
import { slugify } from "@/lib/utils";
import { recordAuditLog } from "./audit-service";

export const createTenantSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do estabelecimento").max(80),
  slug: z.string().trim().min(2).max(60).optional(),
  segment: z
    .enum([
      "oficina",
      "barbearia",
      "restaurante",
      "cafeteria",
      "pizzaria",
      "lava_jato",
      "salao",
      "pet_shop",
      "loja",
      "outro",
    ])
    .default("oficina"),
  description: z.string().trim().max(300).optional(),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(200).optional(),
  logoUrl: z.string().trim().max(360_000).optional().nullable(),
  primaryColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida")
    .default("#14161A"),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida")
    .default("#14B8A6"),
  timezone: z.string().trim().min(3).max(60).default("America/Fortaleza"),
});

export const updateTenantSchema = createTenantSchema.partial();

export async function createTenantForUser(userId: string, rawInput: unknown) {
  const input = createTenantSchema.parse(rawInput);
  const db = await ensureDbReady();

  // Garante que exista o plano gratuito
  const [freePlan] = await db
    .select()
    .from(plans)
    .where(eq(plans.slug, "gratuito"))
    .limit(1);

  if (!freePlan) {
    throw new AppError("Planos não inicializados. Execute pnpm db:plans.", 500, "PLANS_MISSING");
  }

  let slug = slugify(input.slug || input.name);
  if (slug.length < 2) slug = `loja-${crypto.randomBytes(3).toString("hex")}`;

  const [conflict] = await db.select({ id: tenants.id }).from(tenants).where(eq(tenants.slug, slug)).limit(1);
  if (conflict) {
    slug = `${slug}-${crypto.randomBytes(2).toString("hex")}`;
  }

  const safeLogo = validateLogoUrl(input.logoUrl);
  const tenantId = crypto.randomUUID();

  await db.insert(tenants).values({
    id: tenantId,
    slug,
    name: input.name,
    segment: input.segment,
    description: input.description ?? null,
    phone: input.phone ?? null,
    address: input.address ?? null,
    logoUrl: safeLogo,
    primaryColor: input.primaryColor,
    accentColor: input.accentColor,
    timezone: input.timezone,
    status: "active",
    planId: freePlan.id,
  });

  await db.insert(memberships).values({
    id: crypto.randomUUID(),
    tenantId,
    userId,
    role: "owner",
    active: true,
  });

  await db.insert(subscriptions).values({
    id: crypto.randomUUID(),
    tenantId,
    planId: freePlan.id,
    billingCycle: "monthly",
    status: "active",
    provider: "sandbox_simulated",
    currentPeriodEnd: null,
  });

  await recordAuditLog({
    tenantId,
    actorUserId: userId,
    action: "tenant.created",
    entityType: "tenant",
    entityId: tenantId,
    metadata: { name: input.name, slug },
  });

  const [created] = await db.select().from(tenants).where(eq(tenants.id, tenantId)).limit(1);
  return created;
}

export async function getTenantDetails(ctx: TenantContext) {
  const db = await ensureDbReady();
  const [tenant] = await db
    .select()
    .from(tenants)
    .where(eq(tenants.id, ctx.tenantId))
    .limit(1);
  if (!tenant) {
    throw new AppError("Estabelecimento não encontrado.", 404, "NOT_FOUND");
  }
  return tenant;
}

export async function updateTenantSettings(ctx: TenantContext, rawInput: unknown) {
  if (ctx.role !== "owner") {
    throw new AppError("Apenas o proprietário pode alterar as configurações.", 403, "FORBIDDEN");
  }
  const input = updateTenantSchema.parse(rawInput);
  const db = await ensureDbReady();

  const patch: Record<string, unknown> = { updatedAt: new Date() };
  if (input.name !== undefined) patch.name = input.name;
  if (input.segment !== undefined) patch.segment = input.segment;
  if (input.description !== undefined) patch.description = input.description || null;
  if (input.phone !== undefined) patch.phone = input.phone || null;
  if (input.address !== undefined) patch.address = input.address || null;
  if (input.primaryColor !== undefined) patch.primaryColor = input.primaryColor;
  if (input.accentColor !== undefined) patch.accentColor = input.accentColor;
  if (input.timezone !== undefined) patch.timezone = input.timezone;
  if (input.logoUrl !== undefined) {
    if (input.logoUrl && !validateLogoUrl(input.logoUrl)) {
      throw new AppError("URL de logo inválida ou tamanho excedido.", 400, "INVALID_LOGO");
    }
    patch.logoUrl = validateLogoUrl(input.logoUrl);
  }
  if (input.slug !== undefined) {
    const nextSlug = slugify(input.slug);
    if (nextSlug.length < 2) throw new AppError("URL personalizada inválida.", 400, "INVALID_SLUG");
    const [exists] = await db
      .select({ id: tenants.id })
      .from(tenants)
      .where(and(eq(tenants.slug, nextSlug), ne(tenants.id, ctx.tenantId)))
      .limit(1);
    if (exists) {
      throw new AppError("Esta URL personalizada já está em uso.", 409, "SLUG_TAKEN");
    }
    patch.slug = nextSlug;
  }

  await db.update(tenants).set(patch).where(eq(tenants.id, ctx.tenantId));

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "tenant.updated",
    entityType: "tenant",
    entityId: ctx.tenantId,
    metadata: { keys: Object.keys(patch) },
  });

  return getTenantDetails(ctx);
}

export async function getPublicTenantBySlug(slug: string) {
  const db = await ensureDbReady();
  const [tenant] = await db
    .select({
      id: tenants.id,
      slug: tenants.slug,
      name: tenants.name,
      segment: tenants.segment,
      description: tenants.description,
      phone: tenants.phone,
      address: tenants.address,
      logoUrl: tenants.logoUrl,
      primaryColor: tenants.primaryColor,
      accentColor: tenants.accentColor,
      timezone: tenants.timezone,
      status: tenants.status,
    })
    .from(tenants)
    .where(eq(tenants.slug, slug))
    .limit(1);
  return tenant ?? null;
}

export function assertTenantActive(status: string) {
  if (status !== "active") {
    throw new AppError(
      "Este estabelecimento está temporariamente suspenso. Operações bloqueadas.",
      403,
      "TENANT_SUSPENDED",
    );
  }
}
