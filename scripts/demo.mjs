import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";

import { mkdirSync, mkdtempSync } from "node:fs";
const disposable = process.argv.includes("--disposable");
if (disposable) mkdirSync(".data", { recursive: true });
const origin = "http://127.0.0.1:3000";
const env = {
  ...process.env,
  DATABASE_URL: "",
  SELOO_DEMO: "1",
  PGLITE_DATA_DIR: disposable ? mkdtempSync(".data/seloo-e2e-") : ".data/seloo-demo",
  BETTER_AUTH_URL: origin,
  NEXT_PUBLIC_APP_URL: origin,
  BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
  QR_TOKEN_SECRET: randomBytes(32).toString("hex"),
  MERCADOPAGO_ACCESS_TOKEN: "",
  MERCADOPAGO_WEBHOOK_SECRET: "",
  RESEND_API_KEY: "",
  SELOO_PUSH_SEND: "0",
  SEED_DEMO_PASSWORD: "",
};
for (const args of [
  ["--import", "tsx", "src/db/seed.ts"],
  ["--liftoff-only", "node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3000"],
]) {
  const result = spawnSync(process.execPath, args, { env, stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
