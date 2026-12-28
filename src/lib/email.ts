import { localDemo } from "@/lib/demo";
import crypto from "node:crypto";
import { ensureDbReady } from "@/db";
import { localOutboxEmails } from "@/db/schema";

export interface EmailPayload {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export async function sendEmail(payload: EmailPayload): Promise<{ mode: "resend" | "local_outbox"; id: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() || "Seloo <nao-responda@seloo.local>";

  if (apiKey && !localDemo()) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [payload.to],
        subject: payload.subject,
        text: payload.text,
        html: payload.html,
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as { id?: string };
      return { mode: "resend", id: data.id ?? crypto.randomUUID() };
    }
    console.warn("Falha na entrega Resend:", res.status);
  }

  if (process.env.NODE_ENV === "production" && !localDemo()) {
    throw new Error("Entrega de e-mail indisponível.");
  }
  const db = await ensureDbReady();
  const id = crypto.randomUUID();
  await db.insert(localOutboxEmails).values({
    id,
    toEmail: payload.to,
    subject: payload.subject,
    textBody: payload.text,
    htmlBody: payload.html ?? null,
    status: "queued_local",
  });

  return { mode: "local_outbox", id };
}
