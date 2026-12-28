import crypto from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { ensureDbReady, resetTestDb } from "@/db";
import { runSeed } from "@/db/seed-data";
import { localOutboxEmails, loyaltyCards, rewards, user } from "@/db/schema";
import { processPushBatch } from "@/services/push-worker";
import { getAuth, resetAuthInstance } from "@/lib/auth";
import { resolveTenantContext } from "@/lib/auth-guard";
import { validateImageUploadBytes } from "@/lib/storage";
import { updateCampaign } from "@/services/campaign-service";
import { upsertCampaignRewardTier } from "@/services/campaign-rewards-service";
import { lookupRewardByCode, redeemReward } from "@/services/reward-service";
import { issueStamp, reverseStamp } from "@/services/stamp-service";
import { createTenantForUser } from "@/services/tenant-service";
import { queuePushNotification, subscribeUserPush } from "@/services/push-service";
import {
  recordWalletMovement,
  updateTenantModalitySettings,
} from "@/services/loyalty-modes-service";

describe("Seloo V1.1 & V1.2 — Regras Operacionais, Push, Níveis e Cashback", () => {
  beforeEach(async () => {
    process.env.PGLITE_DATA_DIR = "memory://";
    process.env.QR_TOKEN_SECRET = "test-qr-secret-key-with-at-least-32-chars";
    await resetTestDb();
    resetAuthInstance();
    await ensureDbReady();
  });

  async function setup() {
    const seeded = await runSeed();
    const db = await ensureDbReady();
    const [ownerA] = await db.select().from(user).where(eq(user.email, seeded.ownerEmail));
    const [staffA] = await db.select().from(user).where(eq(user.email, seeded.staffEmail));
    const [managerA] = await db.select().from(user).where(eq(user.email, seeded.managerEmail));
    const [custUser] = await db.select().from(user).where(eq(user.email, seeded.customerEmail));
    const tenantB = await createTenantForUser(custUser.id, {
      name: "Café B Teste",
      segment: "cafeteria",
    });

    return {
      db,
      seeded,
      ownerA,
      staffA,
      managerA,
      custUser,
      ctxOwnerA: await resolveTenantContext({
        userId: ownerA.id,
        requestedTenantId: seeded.tenantId,
      }),
      ctxStaffA: await resolveTenantContext({
        userId: staffA.id,
        requestedTenantId: seeded.tenantId,
      }),
      ctxManagerA: await resolveTenantContext({
        userId: managerA.id,
        requestedTenantId: seeded.tenantId,
      }),
      ctxOwnerB: await resolveTenantContext({ userId: custUser.id, requestedTenantId: tenantB.id }),
    };
  }

  it("revalida cada perfil e o vínculo na empresa solicitada", async () => {
    const { ctxOwnerA, ctxManagerA, ctxStaffA, custUser, seeded } = await setup();
    for (const ctx of [ctxOwnerA, ctxManagerA, ctxStaffA]) {
      const args = { userId: ctx.userId, requestedTenantId: seeded.tenantId };
      expect((await resolveTenantContext(args)).role).toBe(ctx.role);
      if (ctx.role !== "owner") {
        await expect(
          resolveTenantContext({ ...args, allowedRoles: ["owner"] }),
        ).rejects.toMatchObject({ code: "FORBIDDEN" });
      }
    }
    await expect(
      resolveTenantContext({ userId: custUser.id, requestedTenantId: seeded.tenantId }),
    ).rejects.toMatchObject({ code: "TENANT_ISOLATION_DENIED" });
  });

  it("valida magic bytes de upload de imagem e rejeita arquivos falsificados", () => {
    const validPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    expect(validateImageUploadBytes(validPng)).toEqual({ valid: true, mime: "image/png" });

    const fakePng = Buffer.from("<?php echo 'evil'; ?>");
    expect(validateImageUploadBytes(fakePng).valid).toBe(false);

    const tooBig = Buffer.alloc(2 * 1024 * 1024 + 10);
    expect(validateImageUploadBytes(tooBig).valid).toBe(false);
  });

  it("preserva progresso dos clientes ao editar/pausar campanha e bloqueia selo em pausada", async () => {
    const { db, ctxOwnerA, ctxStaffA, seeded } = await setup();

    await updateCampaign(ctxOwnerA, seeded.campaignId, {
      name: "Fidelidade Jack Motos Atualizada",
      active: false,
    });

    // Cartão do cliente permanece intacto com 7 selos
    const [card] = await db
      .select()
      .from(loyaltyCards)
      .where(eq(loyaltyCards.id, "card-cust-jm-1-c1"));
    expect(card.stampsCount).toBe(7);

    // Pausada impede novo selo
    await expect(
      issueStamp(ctxStaffA, { cardId: card.id, idempotencyKey: "paused-camp-stamp" }),
    ).rejects.toThrow(/inativa/i);

    await updateCampaign(ctxOwnerA, seeded.campaignId, { active: true });
    const ok = await issueStamp(ctxStaffA, {
      cardId: card.id,
      idempotencyKey: "reactivated-stamp",
    });
    expect(ok.card?.stampsCount).toBe(8);
  });

  it("valida lookup manual de redeemCode com isolamento entre empresas e status já utilizado", async () => {
    const { ctxStaffA, ctxOwnerB } = await setup();

    // Lookup válido
    const preview = await lookupRewardByCode(ctxStaffA, "jm-free-demo");
    expect(preview.status).toBe("available");
    expect(preview.title).toContain("troca de óleo");

    // Isolamento: Empresa B NÃO pode consultar código da Empresa A
    await expect(lookupRewardByCode(ctxOwnerB, "JM-FREE-DEMO")).rejects.toThrow(
      /outro estabelecimento/,
    );

    // Resgata e confirma que preview passa a mostrar redeemed
    await redeemReward(ctxStaffA, {
      redeemCode: "JM-FREE-DEMO",
      idempotencyKey: "manual-code-redeem-1",
    });
    const after = await lookupRewardByCode(ctxStaffA, "JM-FREE-DEMO");
    expect(after.status).toBe("redeemed");
  });

  it("desbloqueia recompensa intermediária (múltiplas recompensas por campanha)", async () => {
    const { db, ctxOwnerA, ctxStaffA, seeded } = await setup();

    await upsertCampaignRewardTier(ctxOwnerA, {
      campaignId: seeded.campaignId,
      stampsThreshold: 8,
      title: "Revisão rápida grátis",
    });

    const res = await issueStamp(ctxStaffA, {
      cardId: "card-cust-jm-1-c1",
      idempotencyKey: "tier-8-stamp",
    });
    expect(res.card?.stampsCount).toBe(8);
    expect(res.bonusRewardsUnlocked.length).toBe(1);
    expect(res.bonusRewardsUnlocked[0].title).toBe("Revisão rápida grátis");

    const allRews = await db.select().from(rewards).where(eq(rewards.cardId, "card-cust-jm-1-c1"));
    expect(allRews.some((r) => r.title === "Revisão rápida grátis")).toBe(true);
  });

  it("serializa operações, preserva níveis e não fecha o cartão por bônus", async () => {
    const { db, ctxOwnerA, ctxStaffA, seeded } = await setup();
    const cardId = "card-cust-jm-1-c1";
    await expect(
      updateCampaign(ctxOwnerA, seeded.campaignId, { stampsRequired: 12 }),
    ).rejects.toMatchObject({ code: "ACQUIRED_RIGHTS" });
    await upsertCampaignRewardTier(ctxOwnerA, {
      campaignId: seeded.campaignId,
      stampsThreshold: 8,
      title: "Bônus de teste",
    });
    const issue = () => issueStamp(ctxStaffA, { cardId, idempotencyKey: "race-stamp" });
    const stamps = await Promise.all([issue(), issue()]);
    const bonuses = stamps.flatMap((r) => r.bonusRewardsUnlocked);
    expect(bonuses).toHaveLength(1);
    const ninth = await issueStamp(ctxStaffA, { cardId, idempotencyKey: "ninth-stamp" });
    await reverseStamp(ctxOwnerA, ninth.stamp.id, { reason: "Lançamento incorreto" });
    const redeem = (key: string) =>
      redeemReward(ctxStaffA, { rewardId: bonuses[0].id, idempotencyKey: key });
    const attempts = await Promise.allSettled([redeem("first-attempt"), redeem("second-attempt")]);
    expect(attempts.filter((a) => a.status === "fulfilled")).toHaveLength(1);
    const [current] = await db.select().from(loyaltyCards).where(eq(loyaltyCards.id, cardId));
    expect(current).toMatchObject({ status: "active", stampsCount: 8 });
    await expect(
      reverseStamp(ctxOwnerA, stamps[0].stamp.id, { reason: "Estorno indevido" }),
    ).rejects.toMatchObject({ code: "REWARD_ALREADY_REDEEMED" });
  });

  it("aplica consentimento, deduplicação e limite de frequência no Web Push VAPID", async () => {
    const { custUser, seeded } = await setup();

    // Sem consentimento → skipped_no_consent
    const noConsent = await queuePushNotification({
      userId: custUser.id,
      tenantId: seeded.tenantId,
      category: "new_stamp",
      dedupKey: "push-no-consent-1",
      title: "Selo",
      body: "Você ganhou 1 selo",
    });
    expect(noConsent.status).toBe("skipped_no_consent");

    // Inscreve sem consentimento de aniversário
    await subscribeUserPush(custUser.id, {
      endpoint: "https://push.example.test/sub-1",
      keys: { p256dh: "p256dh-test-key", auth: "auth-key" },
      tenantId: seeded.tenantId,
      birthdayConsent: false,
    });

    const bdayDenied = await queuePushNotification({
      userId: custUser.id,
      category: "birthday",
      dedupKey: "push-bday-denied",
      title: "Parabéns!",
      body: "Feliz aniversário",
    });
    expect(bdayDenied.status).toBe("skipped_no_consent");

    // Deduplicação idempotente
    const q1 = await queuePushNotification({
      userId: custUser.id,
      category: "new_stamp",
      dedupKey: "push-dup-1",
      title: "Selo!",
      body: "+1 selo",
    });
    const q2 = await queuePushNotification({
      userId: custUser.id,
      category: "new_stamp",
      dedupKey: "push-dup-1",
      title: "Selo!",
      body: "+1 selo",
    });
    expect(q1.status).toBe("queued_local");
    expect(q2.duplicate).toBe(true);
    const delivered: string[] = [];
    const dispatch = () => processPushBatch(async (target) => { delivered.push(target.endpoint); });
    await Promise.all([dispatch(), dispatch()]);
    expect(delivered).toEqual(["https://push.example.test/sub-1"]);
  });

  it("redefine senha via caixa local e valida novo login", async () => {
    const { seeded, db } = await setup();
    const auth = await getAuth();
    const email = seeded.customerEmail;
    await auth.api.requestPasswordReset({ body: { email } });
    const [emailRow] = await db.select().from(localOutboxEmails).where(eq(localOutboxEmails.toEmail,email));
    const token = emailRow.textBody.match(/reset-password\/([^?\s]+)/)?.[1];
    if (!token) throw new Error("Link de recuperação ausente");
    const newPassword = crypto.randomUUID();
    await auth.api.resetPassword({body: { token, newPassword }});
    expect((await auth.api.signInEmail({body:{email,password:newPassword}})).user.email).toBe(email);
    await expect(auth.api.resetPassword({body:{token,newPassword:crypto.randomUUID()}})).rejects.toThrow();
  });

  it("mantém pontos e cashback desativados por padrão e garante precisão/idempotência ao ativar", async () => {
    const { ctxOwnerA, ctxStaffA, ctxManagerA, ctxOwnerB } = await setup();

    // Padrão: desligado → deve bloquear
    await expect(
      recordWalletMovement(ctxStaffA, {
        customerId: "cust-jm-1",
        modality: "cashback",
        operation: "earn",
        purchaseAmountCents: 10000,
        idempotencyKey: "cb-disabled-1",
      }),
    ).rejects.toThrow(/desativada/i);

    // Ativa pontos (2 pts/R$) e cashback (5% = 500 bps)
    await updateTenantModalitySettings(ctxOwnerA, {
      enablePoints: true,
      enableCashback: true,
      pointsPerReal: 2,
      cashbackPercentBps: 500,
      creditValidityDays: 90,
    });

    // R$ 100,00 -> 500 centavos (R$ 5,00) exatos
    const cb1 = await recordWalletMovement(ctxStaffA, {
      customerId: "cust-jm-1",
      modality: "cashback",
      operation: "earn",
      purchaseAmountCents: 10000,
      idempotencyKey: "cb-earn-100",
    });
    const cbDup = await recordWalletMovement(ctxStaffA, {
      customerId: "cust-jm-1",
      modality: "cashback",
      operation: "earn",
      purchaseAmountCents: 10000,
      idempotencyKey: "cb-earn-100",
    });
    expect(cb1.account?.cashbackBalanceCents).toBe(500);
    expect(cbDup.duplicate).toBe(true);

    // Isolamento: Empresa B não acessa cliente da Empresa A
    await expect(
      recordWalletMovement(ctxOwnerB, {
        customerId: "cust-jm-1",
        modality: "points",
        operation: "earn",
        amount: 10,
        idempotencyKey: `cross-wallet-${crypto.randomUUID()}`,
      }),
    ).rejects.toThrow();

    // Saldo insuficiente bloqueia resgate maior que R$ 5,00
    await expect(
      recordWalletMovement(ctxStaffA, {
        customerId: "cust-jm-1",
        modality: "cashback",
        operation: "redeem",
        amount: 600,
        idempotencyKey: "cb-redeem-over",
      }),
    ).rejects.toThrow(/Saldo insuficiente/);

    // Estorno por staff comum é bloqueado; gerente consegue estornar
    await expect(
      recordWalletMovement(ctxStaffA, {
        customerId: "cust-jm-1",
        modality: "cashback",
        operation: "reverse",
        amount: 200,
        idempotencyKey: "cb-rev-staff",
      }),
    ).rejects.toThrow(/gerente|proprietário/i);

    const rev = await recordWalletMovement(ctxManagerA, {
      customerId: "cust-jm-1",
      modality: "cashback",
      operation: "reverse",
      amount: 200,
      idempotencyKey: "cb-rev-mgr",
    });
    expect(rev.account?.cashbackBalanceCents).toBe(300);
  });
});
