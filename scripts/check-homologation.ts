import assert from "node:assert/strict";
import { sql } from "drizzle-orm";
import { getDb, getDbDriver, resetTestDb } from "../src/db";
import { plans } from "../src/db/schema";

// Não usar ensureDbReady aqui. A verificação não pode aplicar migrações.
export async function readCatalog(database: string) {
  assert.equal(getDbDriver(), "pg");
  return getDb().transaction(async (tx) => {
    const result = await tx.execute(sql`SELECT current_database() AS db`);
    assert.equal(result.rows[0]?.db, database);
    const rows = await tx.select({ slug: plans.slug }).from(plans).orderBy(plans.slug);
    return rows.map((row) => row.slug);
  }, { accessMode: "read only" });
}

export async function checkNeon() {
  if (process.env.VITEST || process.env.SELOO_DEMO === "1") throw Error("Modo incompatível");
  const url = new URL(process.env.SELOO_HOMOLOG_DATABASE_URL ?? "");
  assert(["postgres:", "postgresql:"].includes(url.protocol));
  assert(url.hostname.endsWith(".neon.tech"));
  assert.equal(url.pathname, "/seloo_homologacao");
  // Verificação completa do certificado mesmo com URLs que trazem sslmode=require.
  url.search = "?sslmode=verify-full";
  process.env.DATABASE_URL = url.toString();
  const expected = ["essencial", "gratuito", "premium", "profissional"];
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      assert.deepEqual(await readCatalog("seloo_homologacao"), expected);
    } finally {
      await resetTestDb();
    }
  }
}
