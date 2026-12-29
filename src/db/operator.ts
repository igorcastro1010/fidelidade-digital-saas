import { Pool } from "pg";
import { connectionOptions, DatabaseUnavailable } from "./connection";

export function administrativePool() {
  const raw = process.env.SELOO_MIGRATION_DATABASE_URL;
  if (!raw || process.env.VERCEL || process.env.SELOO_DEMO === "1" || process.env.VITEST ||
      process.env.DATABASE_URL) throw new DatabaseUnavailable();
  return new Pool(connectionOptions(raw, "migration"));
}
