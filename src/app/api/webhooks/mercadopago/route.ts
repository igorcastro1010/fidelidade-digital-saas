import { verifyMercadoPagoWebhookSignature } from "@/lib/mercadopago";
import { processMercadoPagoWebhookEvent } from "@/services/billing-service";

export async function POST(req: Request) {
  if (process.env.MERCADOPAGO_SANDBOX !== "true" || !process.env.MERCADOPAGO_WEBHOOK_SECRET) {
    return Response.json({ error: "Integração desativada." }, { status: 503 });
  }
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET?.trim();
  const signatureHeader = req.headers.get("x-signature");
  const requestIdHeader = req.headers.get("x-request-id");

  let payload: Record<string, unknown>;
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Payload inválido" }, { status: 400 });
  }

  const dataObj = (payload.data as Record<string, unknown> | undefined) ?? {};
  const dataId = String(dataObj.id ?? payload.id ?? "");
  const eventId = String(payload.id ?? requestIdHeader ?? dataId);
  const eventType = String(payload.type ?? payload.action ?? "unknown");

  // Em produção ou quando MERCADOPAGO_WEBHOOK_SECRET estiver configurado, exige HMAC válido
  if (secret || process.env.NODE_ENV === "production") {
    const valid = verifyMercadoPagoWebhookSignature({
      signatureHeader,
      requestIdHeader,
      dataId,
      secret,
    });
    if (!valid) {
      return Response.json({ error: "Assinatura do webhook inválida" }, { status: 401 });
    }
  }

  if (!eventId) {
    return Response.json({ error: "Identificador de evento ausente" }, { status: 400 });
  }

  const rawStatus = String(dataObj.status ?? "");
  const paymentStatus =
    rawStatus === "approved" || rawStatus === "authorized" || rawStatus === "paid"
      ? "paid"
      : rawStatus === "rejected" || rawStatus === "failed"
        ? "failed"
        : rawStatus === "refunded"
          ? "refunded"
          : undefined;

  const result = await processMercadoPagoWebhookEvent({
    eventId,
    eventType,
    payload,
    externalId: dataId || null,
    paymentStatus,
  });

  return Response.json({ ok: true, ...result });
}
