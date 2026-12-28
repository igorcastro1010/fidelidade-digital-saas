import { localDemo } from "@/lib/demo";
import crypto from "node:crypto";
import { and, count, desc, eq, gte } from "drizzle-orm";
import { z } from "zod";
import { ensureDbReady } from "@/db";
import { AppError } from "@/lib/auth-guard";
import { customers, pushNotificationsLog, pushSubscriptions } from "@/db/schema";

export type PushCategory =
  "new_stamp" | "reward_available" | "reward_expiring" | "inactive_customer" | "birthday";

export const subscribePushSchema = z.object({
  endpoint: z.string().url("Endpoint inválido"),
  keys: z.object({
    p256dh: z.string().min(8),
    auth: z.string().min(4),
  }),
  tenantId: z.string().optional().nullable(),
  birthdayConsent: z.boolean().optional().default(false),
  birthdayMonthDay: z
    .string()
    .regex(/^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/, "Formato esperado MM-DD")
    .optional()
    .nullable(),
});

export function getVapidConfig() {
  const publicKey =
    process.env.VAPID_PUBLIC_KEY?.trim() || process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() || "";
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim() || "";
  const subject = process.env.VAPID_SUBJECT?.trim() || "mailto:contato@seloo.local";
  return {
    configured: Boolean(publicKey && privateKey),
    publicKey: publicKey || null,
    subject,
  };
}

export async function subscribeUserPush(userId: string, rawInput: unknown) {
  const input = subscribePushSchema.parse(rawInput);
  const db = await ensureDbReady();
  if (input.tenantId) {
    const [member] = await db
      .select({ id: customers.id })
      .from(customers)
      .where(and(eq(customers.tenantId, input.tenantId), eq(customers.userId, userId)));
    if (!member) throw new AppError("Sem vínculo com a loja.", 403, "TENANT_ISOLATION_DENIED");
  }
  const id = crypto.randomUUID();

  const [stored] = await db
    .insert(pushSubscriptions)
    .values({
      id,
      userId,
      tenantId: input.tenantId ?? null,
      endpoint: input.endpoint,
      p256dh: input.keys.p256dh,
      auth: input.keys.auth,
      active: true,
      birthdayConsent: input.birthdayConsent,
      birthdayMonthDay: input.birthdayConsent ? (input.birthdayMonthDay ?? null) : null,
      consentGrantedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      setWhere: eq(pushSubscriptions.userId, userId),
      set: {
        tenantId: input.tenantId ?? null,
        consentGrantedAt: new Date(),
        active: true,
        p256dh: input.keys.p256dh,
        auth: input.keys.auth,
        birthdayConsent: input.birthdayConsent,
        birthdayMonthDay: input.birthdayConsent ? (input.birthdayMonthDay ?? null) : null,
      },
    })
    .returning({ id: pushSubscriptions.id });
  if (!stored) throw new AppError("Inscrição indisponível.", 409, "PUSH_CONFLICT");

  return { ok: true, mode: getVapidConfig().configured ? "vapid_ready" : "local_queue" };
}

export async function unsubscribeUserPush(userId: string, endpoint?: string) {
  const db = await ensureDbReady();
  if (endpoint) {
    await db
      .update(pushSubscriptions)
      .set({ active: false })
      .where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.endpoint, endpoint)));
  } else {
    await db
      .update(pushSubscriptions)
      .set({ active: false })
      .where(eq(pushSubscriptions.userId, userId));
  }
  return { ok: true };
}

export async function getUserPushStatus(userId: string) {
  const db = await ensureDbReady();
  const subs = await db
    .select({
      id: pushSubscriptions.id,
      active: pushSubscriptions.active,
      birthdayConsent: pushSubscriptions.birthdayConsent,
      birthdayMonthDay: pushSubscriptions.birthdayMonthDay,
    })
    .from(pushSubscriptions)
    .where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.active, true)));

  const recentLogs = await db
    .select({
      id: pushNotificationsLog.id,
      category: pushNotificationsLog.category,
      title: pushNotificationsLog.title,
      status: pushNotificationsLog.status,
      createdAt: pushNotificationsLog.createdAt,
    })
    .from(pushNotificationsLog)
    .where(eq(pushNotificationsLog.userId, userId))
    .orderBy(desc(pushNotificationsLog.createdAt))
    .limit(10);

  return {
    vapidConfigured:
      !localDemo() && getVapidConfig().configured && process.env.SELOO_PUSH_SEND === "1",
    vapidPublicKey: getVapidConfig().publicKey,
    enabled: subs.length > 0,
    birthdayConsent: subs.some((s) => s.birthdayConsent),
    birthdayMonthDay: subs.find((s) => s.birthdayMonthDay)?.birthdayMonthDay ?? null,
    recentNotifications: recentLogs,
  };
}

/**
 * Enfileira/agenda notificação Web Push com:
 * - verificação de consentimento ativo (e birthday_consent para aniversário)
 * - deduplicação por dedupKey
 * - limite de frequência (máx. 3 notificações promocionais/lembretes a cada 24h)
 * - zero envio real em testes/dev sem chaves VAPID explícitas
 */
export async function queuePushNotification(params: {
  userId: string;
  tenantId?: string | null;
  category: PushCategory;
  dedupKey: string;
  title: string;
  body: string;
  scheduledFor?: Date | null;
}) {
  const db = await ensureDbReady();

  // Deduplicação idempotente
  const [exists] = await db
    .select({ id: pushNotificationsLog.id })
    .from(pushNotificationsLog)
    .where(eq(pushNotificationsLog.dedupKey, params.dedupKey))
    .limit(1);

  if (exists) return { duplicate: true, status: "duplicate" as const };

  const subscriptions = await db
    .select()
    .from(pushSubscriptions)
    .where(and(eq(pushSubscriptions.userId, params.userId), eq(pushSubscriptions.active, true)));

  const activeSubs = subscriptions.filter(
    (s) => !params.tenantId || s.tenantId === params.tenantId,
  );
  const hasConsent =
    activeSubs.length > 0 &&
    (params.category !== "birthday" || activeSubs.some((s) => s.birthdayConsent));

  let status: "queued_local" | "skipped_no_consent" | "skipped_rate_limit" = "queued_local";

  if (!hasConsent) {
    status = "skipped_no_consent";
  } else if (
    params.category === "inactive_customer" ||
    params.category === "reward_expiring" ||
    params.category === "birthday"
  ) {
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [{ sentToday }] = await db
      .select({ sentToday: count() })
      .from(pushNotificationsLog)
      .where(
        and(
          eq(pushNotificationsLog.userId, params.userId),
          gte(pushNotificationsLog.createdAt, since24h),
        ),
      );
    if (Number(sentToday) >= 3) {
      status = "skipped_rate_limit";
    }
  }

  const id = crypto.randomUUID();
  const [queued] = await db
    .insert(pushNotificationsLog)
    .values({
      id,
      userId: params.userId,
      tenantId: params.tenantId ?? null,
      category: params.category,
      dedupKey: params.dedupKey,
      title: params.title,
      body: params.body,
      status,
      scheduledFor: params.scheduledFor ?? null,
      sentAt: null,
    })
    .onConflictDoNothing()
    .returning({ id: pushNotificationsLog.id });
  if (!queued) return { duplicate: true, status: "duplicate" as const };

  return { duplicate: false, status, id };
}
