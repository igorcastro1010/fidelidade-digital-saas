import { beforeEach, describe, expect, it } from "vitest";
import { ensureDbReady, resetTestDb } from "@/db";
import { runSeed } from "@/db/seed-data";
import { resetAuthInstance } from "@/lib/auth";
import { resolveTenantContext } from "@/lib/auth-guard";
import { createQrToken, verifyQrToken } from "@/lib/qr-token";
import { createCampaign } from "@/services/campaign-service";
import { issueStamp, reverseStamp } from "@/services/stamp-service";
import { redeemReward } from "@/services/reward-service";
import { createTenantForUser } from "@/services/tenant-service";
import { joinCampaignByCode } from "@/services/wallet-service";
import { getTenantAnalytics, exportTenantReportCsv } from "@/services/analytics-service";
import { toggleTenantStatus } from "@/services/admin-service";
import { escapeCsvCell } from "@/lib/utils";
import { verifyMercadoPagoWebhookSignature } from "@/lib/mercadopago";
import { processMercadoPagoWebhookEvent } from "@/services/billing-service";
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { user, loyaltyCards, rewards } from "@/db/schema";

describe("Seloo — Suite de Integração Multi-Tenant, Antifraude e Negócio", () => {
  beforeEach(async () => {
    process.env.PGLITE_DATA_DIR = "memory://";
    process.env.QR_TOKEN_SECRET = "test-qr-secret-key-with-at-least-32-chars";
    await resetTestDb();
    resetAuthInstance();
    await ensureDbReady();
  });

  async function setupTwoTenants() {
    const seeded = await runSeed();
    const db = await ensureDbReady();
    const [ownerA] = await db.select().from(user).where(eq(user.email, seeded.ownerEmail));
    const [staffA] = await db.select().from(user).where(eq(user.email, seeded.staffEmail));
    const [managerA] = await db.select().from(user).where(eq(user.email, seeded.managerEmail));
    const [customer1] = await db.select().from(user).where(eq(user.email, seeded.customerEmail));
    const [superAdmin] = await db.select().from(user).where(eq(user.email, seeded.superAdminEmail));

    // Cria Empresa B pertencente ao mesmo ou outro usuário (testa isolamento)
    const tenantB = await createTenantForUser(customer1.id, {
      name: "Barbearia B Teste",
      segment: "barbearia",
    });

    const ctxOwnerA = await resolveTenantContext({
      userId: ownerA.id,
      requestedTenantId: seeded.tenantId,
    });
    const ctxManagerA = await resolveTenantContext({
      userId: managerA.id,
      requestedTenantId: seeded.tenantId,
    });
    const ctxStaffA = await resolveTenantContext({
      userId: staffA.id,
      requestedTenantId: seeded.tenantId,
    });
    const ctxOwnerB = await resolveTenantContext({
      userId: customer1.id,
      requestedTenantId: tenantB.id,
    });

    return {
      db,
      seeded,
      ownerA,
      staffA,
      managerA,
      customer1,
      superAdmin,
      tenantB,
      ctxOwnerA,
      ctxManagerA,
      ctxStaffA,
      ctxOwnerB,
    };
  }

  it("isola completamente dados entre Empresa A e Empresa B", async () => {
    const { ctxOwnerA, ctxOwnerB, customer1 } = await setupTwoTenants();

    // Owner B NÃO pode acessar contexto da Empresa A
    await expect(
      resolveTenantContext({
        userId: customer1.id,
        requestedTenantId: ctxOwnerA.tenantId,
      }),
    ).rejects.toThrow(/Acesso negado/);

    // Owner B tenta carimbar cartão da Empresa A — deve falhar com CARD_NOT_FOUND (filtrado por tenantId)
    await expect(
      issueStamp(ctxOwnerB, {
        cardId: "card-cust-jm-1-c1",
        idempotencyKey: "cross-tenant-attempt-1",
      }),
    ).rejects.toThrow(/não encontrado/i);

    // Owner A cria QR da Empresa A e Empresa B tenta usar — deve falhar com TENANT_ISOLATION_DENIED
    const qrA = createQrToken({
      kind: "customer_qr",
      tenantId: ctxOwnerA.tenantId,
      subjectId: "cust-jm-1",
    });
    await expect(
      issueStamp(ctxOwnerB, {
        qrToken: qrA.token,
        idempotencyKey: "cross-tenant-qr-1",
      }),
    ).rejects.toThrow(/outro estabelecimento/);
  });

  it("valida assinatura e expiração de QR Token HMAC", () => {
    const valid = createQrToken({
      kind: "customer_qr",
      tenantId: "t1",
      subjectId: "c1",
      ttlSeconds: 60,
    });
    expect(verifyQrToken(valid.token)?.subjectId).toBe("c1");

    // Token adulterado
    const tampered = valid.token.slice(0, -2) + (valid.token.endsWith("aa") ? "bb" : "aa");
    expect(verifyQrToken(tampered)).toBeNull();

    // Token expirado
    const expired = createQrToken({
      kind: "customer_qr",
      tenantId: "t1",
      subjectId: "c1",
      ttlSeconds: -10,
    });
    expect(verifyQrToken(expired.token)).toBeNull();
  });

  it("previne selos duplicados, auto-carimbo, replay de QR e aplica limite diário", async () => {
    const { ctxOwnerA, ctxStaffA, ctxManagerA } = await setupTwoTenants();

    // 1. Idempotência: mesma chave retorna duplicate=true e não adiciona segundo selo
    const first = await issueStamp(ctxStaffA, {
      cardId: "card-cust-jm-1-c1",
      idempotencyKey: "idem-stamp-001",
    });
    const second = await issueStamp(ctxStaffA, {
      cardId: "card-cust-jm-1-c1",
      idempotencyKey: "idem-stamp-001",
    });
    expect(first.duplicate).toBe(false);
    expect(first.card?.stampsCount).toBe(8);
    expect(second.duplicate).toBe(true);
    expect(second.card?.stampsCount).toBe(8);

    // 2. Replay de QR Token: segundo uso do mesmo token deve ser rejeitado
    const qr = createQrToken({
      kind: "customer_qr",
      tenantId: ctxOwnerA.tenantId,
      subjectId: "cust-jm-1",
    });
    const qrRes = await issueStamp(ctxStaffA, {
      qrToken: qr.token,
      idempotencyKey: "idem-qr-use-1",
    });
    expect(qrRes.card?.stampsCount).toBe(9);
    await expect(
      issueStamp(ctxStaffA, {
        qrToken: qr.token,
        idempotencyKey: "idem-qr-use-2",
      }),
    ).rejects.toThrow(/já foi utilizado/);

    // 3. Limite diário (campanha Jack Motos tem maxStampsPerDay = 2)
    await expect(
      issueStamp(ctxStaffA, {
        cardId: "card-cust-jm-1-c1",
        idempotencyKey: "idem-daily-limit-3",
      }),
    ).rejects.toThrow(/Limite diário/);

    // 4. RBAC: funcionário comum NÃO pode estornar selo
    await expect(
      reverseStamp(ctxStaffA, first.stamp!.id, { reason: "Tentativa indevida staff" }),
    ).rejects.toThrow(/gerente|proprietário/i);

    // 5. Gerente pode estornar com justificativa
    const rev = await reverseStamp(ctxManagerA, first.stamp!.id, {
      reason: "Cliente errado informado",
    });
    expect(rev.reversedAt).not.toBeNull();
  });

  it("bloqueia auto-carimbo quando funcionário é o próprio cliente", async () => {
    const { ctxOwnerA, ownerA, ctxStaffA } = await setupTwoTenants();
    const join = await joinCampaignByCode({
      userId: ownerA.id,
      joinCode: "JACK-OLEO-DEMO",
    });

    await expect(
      issueStamp(ctxOwnerA, {
        cardId: join.card.id,
        idempotencyKey: "self-stamp-attempt-1",
      }),
    ).rejects.toThrow(/próprio cartão/);

    // Outro funcionário pode carimbar normalmente
    const ok = await issueStamp(ctxStaffA, {
      cardId: join.card.id,
      idempotencyKey: "other-staff-stamp-1",
    });
    expect(ok.card?.stampsCount).toBe(1);
  });

  it("garante resgate atômico contra concorrência e abre próximo ciclo", async () => {
    const { db, ctxStaffA } = await setupTwoTenants();

    // Dispara 3 resgates simultâneos para a mesma recompensa do seed
    const attempts = await Promise.allSettled([
      redeemReward(ctxStaffA, { rewardId: "rew-cust-jm-2-c1", idempotencyKey: "conc-r-1" }),
      redeemReward(ctxStaffA, { rewardId: "rew-cust-jm-2-c1", idempotencyKey: "conc-r-2" }),
      redeemReward(ctxStaffA, { rewardId: "rew-cust-jm-2-c1", idempotencyKey: "conc-r-3" }),
    ]);

    const fulfilled = attempts.filter((a) => a.status === "fulfilled");
    const rejected = attempts.filter((a) => a.status === "rejected");
    expect(fulfilled.length).toBe(1);
    expect(rejected.length).toBe(2);

    const [rew] = await db.select().from(rewards).where(eq(rewards.id, "rew-cust-jm-2-c1"));
    expect(rew.status).toBe("redeemed");

    // Deve ter criado ciclo 2 para o cliente
    const cards = await db
      .select()
      .from(loyaltyCards)
      .where(eq(loyaltyCards.customerId, "cust-jm-2"));
    expect(cards.some((c) => c.cycleNumber === 2 && c.status === "active")).toBe(true);
  });

  it("aplica RBAC, bloqueia tenant suspenso e calcula relatórios/CSV seguros", async () => {
    const { ctxOwnerA, ctxStaffA, superAdmin } = await setupTwoTenants();

    // Staff não cria campanha
    await expect(
      createCampaign(ctxStaffA, { name: "Teste", rewardTitle: "Grátis" }),
    ).rejects.toThrow(/proprietário/);

    // Relatórios e CSV injection
    const report = await getTenantAnalytics(ctxOwnerA, "all");
    expect(report.kpis.totalCustomers).toBeGreaterThanOrEqual(2);
    expect(report.kpis.stampsIssued).toBeGreaterThanOrEqual(17);

    const csv = await exportTenantReportCsv(ctxOwnerA, "all");
    expect(csv).toContain("Total de clientes");
    expect(escapeCsvCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");

    // Suspender empresa bloqueia emissão de selos
    await toggleTenantStatus(superAdmin.id, ctxOwnerA.tenantId, "suspended", "Teste");
    const suspendedCtx = { ...ctxStaffA, tenantStatus: "suspended" };
    await expect(
      issueStamp(suspendedCtx, { cardId: "card-cust-jm-1-c1", idempotencyKey: "susp-stamp-1" }),
    ).rejects.toThrow(/suspenso/);
  });

  it("valida assinatura HMAC e deduplicação de webhooks Mercado Pago", async () => {
    await setupTwoTenants();
    const secret = "mp-webhook-secret-test";
    const ts = "1700000000";
    const dataId = "pre_12345";
    const requestId = "req_987";
    const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
    const v1 = crypto.createHmac("sha256", secret).update(manifest).digest("hex");

    expect(
      verifyMercadoPagoWebhookSignature({
        signatureHeader: `ts=${ts},v1=${v1}`,
        requestIdHeader: requestId,
        dataId,
        secret,
      }),
    ).toBe(true);

    expect(
      verifyMercadoPagoWebhookSignature({
        signatureHeader: `ts=${ts},v1=0000000000000000000000000000000000000000000000000000000000000000`,
        requestIdHeader: requestId,
        dataId,
        secret,
      }),
    ).toBe(false);

    const ev1 = await processMercadoPagoWebhookEvent({
      eventId: "evt-unique-001",
      eventType: "payment",
      payload: { test: true },
    });
    const ev2 = await processMercadoPagoWebhookEvent({
      eventId: "evt-unique-001",
      eventType: "payment",
      payload: { test: true },
    });
    expect(ev1.duplicate).toBe(false);
    expect(ev2.duplicate).toBe(true);
  });
});
