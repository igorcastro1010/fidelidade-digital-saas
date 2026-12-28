import { localDemo } from "@/lib/demo";
import crypto from "node:crypto";
import { eq, and } from "drizzle-orm";
import { ensureDbReady } from "./index";
import {
  campaignRewards,
  campaigns,
  customers,
  loyaltyCards,
  memberships,
  plans,
  rewards,
  stamps,
  subscriptions,
  tenants,
  user,
} from "./schema";
import { getAuth } from "@/lib/auth";

export const DEFAULT_PLANS = [
  {
    id: "plan-free",
    slug: "gratuito",
    name: "Gratuito",
    description: "Ideal para testar a fidelização digital no balcão.",
    priceMonthlyCents: 0,
    priceYearlyCents: 0,
    maxCustomers: 50,
    maxStaff: 1,
    maxCampaigns: 1,
    allowCustomBranding: true,
    allowAdvancedReports: false,
    allowCsvExport: false,
    trialDays: 0,
    sortOrder: 1,
  },
  {
    id: "plan-essential",
    slug: "essencial",
    name: "Essencial",
    description: "Para negócios locais em crescimento constante.",
    priceMonthlyCents: 3900,
    priceYearlyCents: 39000,
    maxCustomers: 500,
    maxStaff: 3,
    maxCampaigns: 3,
    allowCustomBranding: true,
    allowAdvancedReports: false,
    allowCsvExport: false,
    trialDays: 14,
    sortOrder: 2,
  },
  {
    id: "plan-pro",
    slug: "profissional",
    name: "Profissional",
    description: "Relatórios completos, exportação CSV e equipe ampliada.",
    priceMonthlyCents: 7900,
    priceYearlyCents: 79000,
    maxCustomers: 2000,
    maxStaff: 10,
    maxCampaigns: 10,
    allowCustomBranding: true,
    allowAdvancedReports: true,
    allowCsvExport: true,
    trialDays: 14,
    sortOrder: 3,
  },
  {
    id: "plan-premium",
    slug: "premium",
    name: "Premium",
    description: "Clientes, funcionários e campanhas ilimitados.",
    priceMonthlyCents: 14900,
    priceYearlyCents: 149000,
    maxCustomers: null,
    maxStaff: null,
    maxCampaigns: null,
    allowCustomBranding: true,
    allowAdvancedReports: true,
    allowCsvExport: true,
    trialDays: 14,
    sortOrder: 4,
  },
];

async function ensureUser(params: {
  email: string;
  name: string;
  password: string;
  role?: "user" | "superadmin";
}) {
  const db = await ensureDbReady();
  const [existing] = await db.select().from(user).where(eq(user.email, params.email)).limit(1);
  if (existing) {
    if (params.role && existing.role !== params.role) {
      await db.update(user).set({ role: params.role }).where(eq(user.id, existing.id));
    }
    return existing;
  }

  const auth = await getAuth();
  const created = await auth.api.signUpEmail({
    body: {
      email: params.email,
      password: params.password,
      name: params.name,
    },
  });

  if (params.role === "superadmin") {
    await db
      .update(user)
      .set({ role: "superadmin", lgpdAcceptedAt: new Date() })
      .where(eq(user.id, created.user.id));
  } else {
    await db
      .update(user)
      .set({ lgpdAcceptedAt: new Date() })
      .where(eq(user.id, created.user.id));
  }

  const [fresh] = await db.select().from(user).where(eq(user.id, created.user.id)).limit(1);
  return fresh;
}

export async function runSeed() {
  if (!localDemo()) throw new Error("Seed permitido somente na demonstração local isolada.");
  const db = await ensureDbReady();
  const demoPassword = process.env.SEED_DEMO_PASSWORD?.trim() || "SelooDemo@2026";

  // 1. Planos
  for (const p of DEFAULT_PLANS) {
    await db
      .insert(plans)
      .values(p)
      .onConflictDoUpdate({
        target: plans.id,
        set: {
          name: p.name,
          description: p.description,
          priceMonthlyCents: p.priceMonthlyCents,
          priceYearlyCents: p.priceYearlyCents,
          maxCustomers: p.maxCustomers,
          maxStaff: p.maxStaff,
          maxCampaigns: p.maxCampaigns,
          allowAdvancedReports: p.allowAdvancedReports,
          allowCsvExport: p.allowCsvExport,
          sortOrder: p.sortOrder,
        },
      });
  }

  // 2. Usuários fictícios (piloto Jack Motos + Super Admin)
  const superAdmin = await ensureUser({
    email: "admin@seloo.demo",
    name: "Admin Seloo",
    password: demoPassword,
    role: "superadmin",
  });
  const owner = await ensureUser({
    email: "dono@jackmotos.demo",
    name: "Jack (Demo)",
    password: demoPassword,
  });
  const manager = await ensureUser({
    email: "gerente@jackmotos.demo",
    name: "Marcos Gerente (Demo)",
    password: demoPassword,
  });
  const staff = await ensureUser({
    email: "atendente@jackmotos.demo",
    name: "Lucas Atendente (Demo)",
    password: demoPassword,
  });
  const customer1 = await ensureUser({
    email: "cliente@seloo.demo",
    name: "Rafael Motoboy (Demo)",
    password: demoPassword,
  });
  const customer2 = await ensureUser({
    email: "ana@seloo.demo",
    name: "Ana Paula (Demo)",
    password: demoPassword,
  });

  // 3. Tenant piloto Jack Motos (fictício)
  const tenantId = "tenant-jack-motos";
  await db
    .insert(tenants)
    .values({
      id: tenantId,
      slug: "jack-motos",
      name: "Jack Motos",
      segment: "oficina",
      description: "Oficina piloto de demonstração — identificação textual provisória.",
      primaryColor: "#14161A",
      accentColor: "#14B8A6",
      timezone: "America/Fortaleza",
      status: "active",
      planId: "plan-pro",
    })
    .onConflictDoNothing();

  // Assinatura trial/ativa sandbox do piloto
  await db
    .insert(subscriptions)
    .values({
      id: "sub-jack-motos",
      tenantId,
      planId: "plan-pro",
      billingCycle: "monthly",
      status: "trialing",
      provider: "sandbox_simulated",
      currentPeriodEnd: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    })
    .onConflictDoNothing();

  // 4. Equipe
  const team = [
    { id: "mem-jm-owner", userId: owner.id, role: "owner" },
    { id: "mem-jm-manager", userId: manager.id, role: "manager" },
    { id: "mem-jm-staff", userId: staff.id, role: "staff" },
  ];
  for (const m of team) {
    await db
      .insert(memberships)
      .values({ ...m, tenantId, active: true })
      .onConflictDoNothing();
  }

  // 5. Campanha exemplo
  const campaignId = "camp-jack-oleo";
  await db
    .insert(campaigns)
    .values({
      id: campaignId,
      tenantId,
      name: "Fidelidade Jack Motos",
      description: "A cada troca de óleo realizada na oficina, ganhe 1 selo.",
      rewardTitle: "1 troca de óleo grátis",
      rewardDescription: "Válido para troca de óleo padrão conforme regulamento da oficina.",
      stampsRequired: 10,
      cardColor: "#14161A",
      stampColor: "#14B8A6",
      stampIcon: "wrench",
      rulesText: "1 selo por troca de óleo elegível. Não acumulável com outras promoções.",
      eligibilityCriteria: "Qualquer cliente cadastrado na campanha.",
      maxStampsPerDay: 2,
      allowMultipleCycles: true,
      validUntil: new Date("2027-12-31T23:59:59.000Z"),
      joinCode: "JACK-OLEO-DEMO",
      active: true,
    })
    .onConflictDoNothing();

  // 6. Clientes fictícios e cartões
  const custSpecs = [
    {
      id: "cust-jm-1",
      userId: customer1.id,
      publicCode: "JM-DEMO-001",
      displayName: customer1.name,
      email: customer1.email,
      stampsCount: 7,
      hasReward: false,
    },
    {
      id: "cust-jm-2",
      userId: customer2.id,
      publicCode: "JM-DEMO-002",
      displayName: customer2.name,
      email: customer2.email,
      stampsCount: 10,
      hasReward: true,
    },
  ];

  for (const cs of custSpecs) {
    await db
      .insert(customers)
      .values({
        id: cs.id,
        tenantId,
        userId: cs.userId,
        publicCode: cs.publicCode,
        displayName: cs.displayName,
        email: cs.email,
        marketingConsent: true,
      })
      .onConflictDoNothing();

    const cardId = `card-${cs.id}-c1`;
    await db
      .insert(loyaltyCards)
      .values({
        id: cardId,
        tenantId,
        campaignId,
        customerId: cs.id,
        cycleNumber: 1,
        stampsCount: cs.stampsCount,
        status: cs.hasReward ? "completed" : "active",
        completedAt: cs.hasReward ? new Date() : null,
      })
      .onConflictDoNothing();

    // Selos históricos idempotentes
    const existingStamps = await db
      .select({ id: stamps.id })
      .from(stamps)
      .where(and(eq(stamps.cardId, cardId), eq(stamps.tenantId, tenantId)));

    if (existingStamps.length === 0) {
      for (let i = 1; i <= cs.stampsCount; i++) {
        const createdAt = new Date(Date.now() - (cs.stampsCount - i + 1) * 7 * 24 * 60 * 60 * 1000);
        await db
          .insert(stamps)
          .values({
            id: crypto.randomUUID(),
            tenantId,
            campaignId,
            cardId,
            customerId: cs.id,
            issuedByUserId: i % 2 === 0 ? staff.id : owner.id,
            idempotencyKey: `seed-${cardId}-s${i}`,
            note: "Troca de óleo (seed fictício)",
            source: "manual",
            createdAt,
          })
          .onConflictDoNothing();
      }
    }

    if (cs.hasReward) {
      await db
        .insert(rewards)
        .values({
          id: `rew-${cs.id}-c1`,
          tenantId,
          campaignId,
          cardId,
          customerId: cs.id,
          title: "1 troca de óleo grátis",
          redeemCode: "JM-FREE-DEMO",
          status: "available",
        })
        .onConflictDoNothing();
    }
  }

  // O quinto selo histórico já rendeu um benefício intermediário.
  await db.insert(campaignRewards).values({
    id: "tier-jm-5", tenantId, campaignId, stampsThreshold: 5, title: "Calibragem de demonstração",
  }).onConflictDoNothing();
  const fifth = new Date(Date.now() - 21 * 86400000);
  await db.insert(rewards).values({
    id: "rew-jm-history", tenantId, campaignId, cardId: "card-cust-jm-1-c1",
    customerId: "cust-jm-1", title: "Calibragem de demonstração", tierThreshold: 5,
    redeemCode: "JM-HISTORY-DEMO", status: "redeemed", unlockedAt: fifth, redeemedAt: fifth,
    redeemedByUserId: staff.id, idempotencyKey: "seed-history-jm-5",
  }).onConflictDoNothing();

  return {
    superAdminEmail: superAdmin.email,
    ownerEmail: owner.email,
    managerEmail: manager.email,
    staffEmail: staff.email,
    customerEmail: customer1.email,
    tenantId,
    campaignId,
  };
}
