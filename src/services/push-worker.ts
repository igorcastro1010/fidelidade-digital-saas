import { and, eq, isNull, lte, or } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { pushNotificationsLog as log, pushSubscriptions as subs } from "@/db/schema";
import { localDemo } from "@/lib/demo";
import { getVapidConfig } from "./push-service";

type Deliver = (subscription: typeof subs.$inferSelect, message: string) => Promise<void>;

export async function processPushBatch(deliver: Deliver) {
  const db = await ensureDbReady();
  const pending = await db
    .select()
    .from(log)
    .where(
      and(
        eq(log.status, "queued_local"),
        or(isNull(log.scheduledFor), lte(log.scheduledFor, new Date())),
      ),
    )
    .orderBy(log.createdAt)
    .limit(25);
  let processed = 0;
  for (const row of pending) {
    const [claim] = await db
      .update(log)
      .set({ status: "processing" })
      .where(and(eq(log.id, row.id), eq(log.status, "queued_local")))
      .returning({ id: log.id });
    if (!claim) continue;
    const targets = await db
      .select()
      .from(subs)
      .where(
        and(
          eq(subs.userId, row.userId),
          eq(subs.active, true),
          row.tenantId
            ? or(
                eq(subs.tenantId, row.tenantId),
                ["new_stamp", "reward_available"].includes(row.category)
                  ? isNull(subs.tenantId)
                  : undefined,
              )
            : undefined,
          row.category === "birthday" ? eq(subs.birthdayConsent, true) : undefined,
        ),
      );
    let sent = 0;
    for (const target of targets) {
      try {
        await deliver(
          target,
          JSON.stringify({ title: row.title, body: row.body, url: "/carteira" }),
        );
        sent++;
      } catch (error) {
        if (
          error &&
          typeof error === "object" &&
          "statusCode" in error &&
          (error.statusCode === 410 || error.statusCode === 404)
        ) {
          await db.update(subs).set({ active: false }).where(eq(subs.id, target.id));
        }
      }
    }
    await db
      .update(log)
      .set({
        status: !targets.length
          ? "skipped_no_consent"
          : !sent
            ? "failed"
            : sent === targets.length
              ? "sent"
              : "partial",
        sentAt: sent ? new Date() : null,
      })
      .where(eq(log.id, row.id));
    processed++;
  }
  return processed;
}

export async function dispatchPush() {
  const { publicKey, subject } = getVapidConfig();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  if (localDemo() || process.env.SELOO_PUSH_SEND !== "1" || !publicKey || !privateKey)
    throw new Error("Envio desativado");
  const { sendNotification } = await import("web-push");
  return processPushBatch(async (sub, message) => {
    const url = new URL(sub.endpoint);
    if (
      url.protocol !== "https:" ||
      url.port ||
      url.username ||
      url.password ||
      !/^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com)$/.test(
        url.hostname,
      )
    )
      throw new Error("Provedor não permitido");
    await sendNotification(
      { endpoint: url.href, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      message,
      {
        vapidDetails: { subject, publicKey, privateKey },
        timeout: 10000,
        TTL: 3600,
      },
    );
  });
}
