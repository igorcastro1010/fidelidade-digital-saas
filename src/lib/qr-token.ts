import crypto from "node:crypto";

export type QrTokenKind = "customer_qr" | "reward_qr";

export interface QrTokenPayload {
  v: 1;
  kind: QrTokenKind;
  jti: string;
  tenantId: string;
  subjectId: string; // customerId (customer_qr) ou rewardId (reward_qr)
  exp: number; // unix epoch em segundos
}

const DEFAULT_TTL_SECONDS = 300; // 5 minutos

function getSecret(): string {
  const secret = process.env.QR_TOKEN_SECRET?.trim() || process.env.BETTER_AUTH_SECRET?.trim();
  if (process.env.NODE_ENV === "production" && (!secret || secret.length < 32)) throw new Error("Configure o segredo QR.");
  if (secret && secret.length >= 16) return secret;
  return "seloo-dev-qr-secret-change-in-production";
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function encryptionKey() {
  return Buffer.from(crypto.hkdfSync("sha256", getSecret(), "", "seloo/qr/encryption/v1", 32));
}

function sign(data: string): string {
  return base64UrlEncode(crypto.createHmac("sha256", getSecret()).update(data).digest());
}

export function createQrToken(params: {
  kind: QrTokenKind;
  tenantId: string;
  subjectId: string;
  ttlSeconds?: number;
}): { token: string; payload: QrTokenPayload } {
  const exp = Math.floor(Date.now() / 1000) + (params.ttlSeconds ?? DEFAULT_TTL_SECONDS);
  const payload: QrTokenPayload = {
    v: 1,
    kind: params.kind,
    jti: crypto.randomBytes(12).toString("hex"),
    tenantId: params.tenantId,
    subjectId: params.subjectId,
    exp,
  };
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(payload)), cipher.final()]);
  const body = base64UrlEncode(Buffer.concat([iv, cipher.getAuthTag(), data]));
  const sig = sign(body);
  return { token: `seloo.${body}.${sig}`, payload };
}

export function verifyQrToken(token: string): QrTokenPayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.trim().split(".");
  if (parts.length !== 3 || parts[0] !== "seloo") return null;
  const [, body, sig] = parts;
  if (!body || !sig) return null;

  const expected = sign(body);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const data = Buffer.from(body, "base64url");
    const decipher = crypto.createDecipheriv("aes-256-gcm", encryptionKey(), data.subarray(0, 12));
    decipher.setAuthTag(data.subarray(12, 28));
    const decoded = Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]);
    const payload = JSON.parse(decoded.toString("utf8")) as QrTokenPayload;
    if (payload.v !== 1 || !payload.jti || !payload.tenantId || !payload.subjectId) {
      return null;
    }
    if (payload.kind !== "customer_qr" && payload.kind !== "reward_qr") {
      return null;
    }
    if (typeof payload.exp !== "number" || payload.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
