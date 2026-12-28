import { localDemo } from "./demo";
import crypto from "node:crypto";

export function isMercadoPagoConfigured(): boolean {
  return !localDemo() && process.env.MERCADOPAGO_SANDBOX === "true" && Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN?.trim().startsWith("TEST-"));
}

export function getBillingMode(): "mercadopago_sandbox" | "sandbox_simulated" {
  return isMercadoPagoConfigured() ? "mercadopago_sandbox" : "sandbox_simulated";
}

/**
 * Valida assinatura HMAC-SHA256 do webhook Mercado Pago (`x-signature`).
 * Formato: "ts=1700000000,v1=abcdef..."
 * Manifesto: "id:<dataId>;request-id:<requestId>;ts:<ts>;"
 */
export function verifyMercadoPagoWebhookSignature(params: {
  signatureHeader: string | null;
  requestIdHeader: string | null;
  dataId: string;
  secret?: string;
}): boolean {
  const secret = params.secret ?? process.env.MERCADOPAGO_WEBHOOK_SECRET?.trim();
  if (!secret || !params.signatureHeader) return false;

  const parts = new Map<string, string>();
  for (const seg of params.signatureHeader.split(",")) {
    const [k, v] = seg.split("=").map((s) => s.trim());
    if (k && v) parts.set(k, v);
  }
  const ts = parts.get("ts");
  const v1 = parts.get("v1");
  if (!ts || !v1) return false;

  const manifest = `id:${params.dataId};request-id:${params.requestIdHeader ?? ""};ts:${ts};`;
  const computed = crypto.createHmac("sha256", secret).update(manifest).digest("hex");

  const a = Buffer.from(computed, "hex");
  let b: Buffer;
  try {
    b = Buffer.from(v1, "hex");
  } catch {
    return false;
  }
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function createMercadoPagoSandboxPreapproval(params: {
  payerEmail: string;
  reason: string;
  amountCents: number;
  billingCycle: "monthly" | "yearly";
  externalReference: string;
}): Promise<{ id: string; initPoint: string | null; provider: "mercadopago_sandbox" | "sandbox_simulated" }> {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN?.trim();
  if (!token || !isMercadoPagoConfigured()) {
    return {
      id: `sim_pre_${crypto.randomBytes(6).toString("hex")}`,
      initPoint: null,
      provider: "sandbox_simulated",
    };
  }

  const res = await fetch("https://api.mercadopago.com/preapproval", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      reason: params.reason,
      external_reference: params.externalReference,
      payer_email: params.payerEmail,
      auto_recurring: {
        frequency: params.billingCycle === "yearly" ? 12 : 1,
        frequency_type: "months",
        transaction_amount: Number((params.amountCents / 100).toFixed(2)),
        currency_id: "BRL",
      },
      back_url: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000/painel/assinatura",
      status: "pending",
    }),
  });

  if (!res.ok) {
    throw new Error(`Mercado Pago Sandbox retornou HTTP ${res.status}`);
  }
  const data = (await res.json()) as { id: string; init_point?: string; sandbox_init_point?: string };
  return {
    id: data.id,
    initPoint: data.sandbox_init_point ?? data.init_point ?? null,
    provider: "mercadopago_sandbox",
  };
}
