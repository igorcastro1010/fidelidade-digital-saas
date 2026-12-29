import { isolatedDemo } from "../lib/demo";
import { connectionOptions, DatabaseUnavailable } from "./connection";
import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { Pool } from "pg";
import * as schema from "./schema";

export type AppDb = NodePgDatabase<typeof schema>;

interface GlobalDbState {
  db?: AppDb;
  driver?: "pg" | "pglite";
  pglite?: PGlite;
  pool?: Pool;
  initPromise?: Promise<void>;
}

const globalForDb = globalThis as unknown as { __selooDbState?: GlobalDbState };
const state: GlobalDbState = (globalForDb.__selooDbState ??= {});

function getPgliteTarget(): string {
  const custom = process.env.PGLITE_DATA_DIR?.trim();
  if (process.env.VITEST) return "memory://";
  if (custom) {
    if (custom === "memory://" || custom.startsWith("idb://")) return custom;
    const resolved = path.resolve(/*turbopackIgnore: true*/ process.cwd(), custom);
    fs.mkdirSync(resolved, { recursive: true });
    return resolved;
  }
  if (process.env.NODE_ENV === "test" || process.env.VITEST) return "memory://";
  const dir = path.resolve(process.cwd(), ".data", "pglite");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function getDb(): AppDb {
  if (state.db) return state.db;

  const hosted = Boolean(process.env.VERCEL);
  const persistent = hosted || (process.env.NODE_ENV === "production" && !isolatedDemo(process.env));
  const databaseUrl = !persistent && process.env.VITEST ? undefined : process.env.DATABASE_URL?.trim();
  if (persistent && (!databaseUrl || process.env.SELOO_DEMO !== "0" ||
      process.env.SELOO_PUSH_SEND !== "0" || process.env.PGLITE_DATA_DIR ||
      process.env.SELOO_MIGRATION_DATABASE_URL || process.env.SELOO_HOMOLOG_DATABASE_URL ||
      (hosted && process.env.VERCEL_ENV !== "production"))) throw new DatabaseUnavailable();
  if (databaseUrl) {
    if (process.env.SELOO_DEMO === "1") throw new DatabaseUnavailable();
    const pool = new Pool(connectionOptions(databaseUrl, persistent ? "runtime" : "local"));
    pool.on("error", () => console.error("Conexão inativa encerrada pelo PostgreSQL."));
    state.pool = pool;
    state.driver = "pg";
    state.db = drizzlePg(pool, { schema });
    return state.db;
  }

  const target = getPgliteTarget();
  const pglite = new PGlite(target);
  state.pglite = pglite;
  state.driver = "pglite";
  state.db = drizzlePglite(pglite, { schema }) as unknown as AppDb;
  return state.db;
}

export function getDbDriver(): "pg" | "pglite" {
  if (!state.driver) getDb();
  return state.driver!;
}

export function postgresPool(): Pool {
  if (!state.pool) throw new DatabaseUnavailable();
  return state.pool;
}

export async function runRawSql(sqlText: string): Promise<void> {
  getDb();
  if (state.driver === "pg" && state.pool) {
    await state.pool.query(sqlText);
    return;
  }
  if (state.driver === "pglite" && state.pglite) {
    await state.pglite.exec(sqlText);
    return;
  }
  throw new Error("Driver de banco não inicializado");
}

export async function ensureDbReady(): Promise<AppDb> {
  const db = getDb();
  if (state.driver === "pg") return db;
  if (!state.initPromise) {
    state.initPromise = (async () => {
      const { migrateSchema } = await import("./migrate-sql");
      await migrateSchema();
    })().catch((err) => {
      state.initPromise = undefined;
      throw err;
    });
  }
  await state.initPromise;
  return db;
}

export async function resetTestDb(): Promise<void> {
  if (state.pglite) {
    try {
      await state.pglite.close();
    } catch {
      // ignora erro ao fechar em reset de teste
    }
  }
  if (state.pool) {
    try {
      await state.pool.end();
    } catch {
      // ignora
    }
  }
  state.db = undefined;
  state.pglite = undefined;
  state.pool = undefined;
  state.driver = undefined;
  state.initPromise = undefined;
}
