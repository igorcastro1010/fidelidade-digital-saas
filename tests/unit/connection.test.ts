import { expect, test, vi } from "vitest";
import { connectionOptions, DatabaseUnavailable } from "@/db/connection";
import { getDb } from "@/db";

const endpoint = "ep-test-pooler.sa-east-1.aws.neon.tech";
const uri = `postgresql://seloo_app:fixture@${endpoint}/seloo_homologacao`;

test("o pool preserva validação de certificado e limita conexões", () => {
  const options = connectionOptions(uri + "?sslmode=require&channel_binding=require", "runtime");
  expect(options).toMatchObject({ ssl: { rejectUnauthorized: true }, max: 3, host: endpoint });
  expect(options).not.toHaveProperty("connectionString");
  expect(connectionOptions(uri.replace("-pooler", "").replace("seloo_app", "owner"), "migration").max).toBe(1);
});

test("rejeita URLs ambíguas, destinos incorretos e papéis invertidos", () => {
  for (const raw of ["", uri + "?sslmode=disable", uri + "?host=localhost", uri + "_outro",
    uri.replace("-pooler", ""), uri.replace("seloo_app", "owner"), uri.replace(endpoint, "localhost")]) {
    expect(() => connectionOptions(raw, "runtime")).toThrow(DatabaseUnavailable);
  }
  expect(() => connectionOptions(uri, "migration")).toThrow(DatabaseUnavailable);
});

test("Vercel sem URL e previews falham antes de criar um driver", () => {
  try {
    vi.stubEnv("VERCEL", "1").stubEnv("VERCEL_ENV", "production").stubEnv("DATABASE_URL", "")
      .stubEnv("SELOO_DEMO", "0").stubEnv("SELOO_PUSH_SEND", "0").stubEnv("PGLITE_DATA_DIR", "");
    expect(getDb).toThrow(DatabaseUnavailable);
    vi.stubEnv("VERCEL_ENV", "preview").stubEnv("DATABASE_URL", uri);
    expect(getDb).toThrow(DatabaseUnavailable);
  } finally {
    vi.unstubAllEnvs();
  }
});
