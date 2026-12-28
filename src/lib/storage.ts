import { localDemo } from "./demo";

export type DetectedImageMime = "image/png" | "image/jpeg" | "image/webp";

const MAX_RAW_BYTES = 2 * 1024 * 1024; // 2 MB upload bruto
const MAX_DATA_URL_LENGTH = 360_000; // ~260 KB base64 salvo localmente

/**
 * Detecta o tipo real do arquivo pelos magic bytes (não confia apenas em Content-Type/extensão).
 */
export function detectImageMimeFromBytes(buf: Buffer): DetectedImageMime | null {
  if (buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "image/png";
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

export function validateImageUploadBytes(buf: Buffer): {
  valid: boolean;
  mime: DetectedImageMime | null;
  error?: string;
} {
  if (!buf.length) return { valid: false, mime: null, error: "Arquivo vazio." };
  if (buf.length > MAX_RAW_BYTES) {
    return { valid: false, mime: null, error: "Arquivo excede o limite de 2 MB." };
  }
  const mime = detectImageMimeFromBytes(buf);
  if (!mime) {
    return {
      valid: false,
      mime: null,
      error: "Formato inválido. Envie uma imagem PNG, JPG ou WebP real.",
    };
  }
  return { valid: true, mime };
}

export function validateLogoUrl(input: string | null | undefined): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//")) return null;
    return trimmed;
  }
  if (/^data:image\/(png|jpeg|webp);base64,/i.test(trimmed)) {
    if (trimmed.length > MAX_DATA_URL_LENGTH) return null;
    const [prefix, data] = trimmed.split(",");
    if (!data || !/^[a-z0-9+/]+=*$/i.test(data)) return null;
    const check = validateImageUploadBytes(Buffer.from(data, "base64"));
    return check.valid && prefix === `data:${check.mime};base64` ? trimmed : null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export function isR2Configured(): boolean {
  return Boolean(
    !localDemo() && process.env.R2_PUBLIC_URL && process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET_NAME,
  );
}

/**
 * Converte buffer validado em asset armazenável.
 * Quando R2_* estiver configurado, envia para bucket S3-compatível do Cloudflare R2;
 * em desenvolvimento local sem credenciais, salva como data URL validada (sem custo externo).
 */
export async function storeLogoAsset(params: {
  tenantId: string;
  bytes: Buffer;
}): Promise<{ logoUrl: string; provider: "r2" | "inline_validated"; mime: DetectedImageMime }> {
  const check = validateImageUploadBytes(params.bytes);
  if (!check.valid || !check.mime) {
    throw new Error(check.error || "Imagem inválida.");
  }

  if (isR2Configured()) {
    const { AwsClient } = await import("aws4fetch");
    const publicBase = new URL(process.env.R2_PUBLIC_URL!);
    if (publicBase.protocol !== "https:") throw new Error("R2 exige URL pública HTTPS.");
    const client = new AwsClient({
      service: "s3", region: "auto", retries: 1,
      accessKeyId: process.env.R2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    });
    const key = `logos/${encodeURIComponent(params.tenantId)}/${crypto.randomUUID()}.${check.mime.split("/")[1]}`;
    const target = `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${process.env.R2_BUCKET_NAME}/${key}`;
    const response = await client.fetch(target, {
      method: "PUT", body: new Uint8Array(params.bytes), redirect: "error",
      headers: { "Content-Type": check.mime }, signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error("Falha ao armazenar a imagem.");
    return { logoUrl: new URL(key, publicBase.href.replace(/\/?$/, "/")).href, provider: "r2", mime: check.mime };
  }

  const b64 = params.bytes.toString("base64");
  const dataUrl = `data:${check.mime};base64,${b64}`;
  if (dataUrl.length > MAX_DATA_URL_LENGTH) {
    throw new Error("A imagem processada ficou grande demais. Reduza o tamanho ou use URL HTTPS.");
  }

  return {
    logoUrl: dataUrl,
    provider: "inline_validated",
    mime: check.mime,
  };
}
