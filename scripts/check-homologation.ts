import { SCHEMA_SQL } from "../src/db/migrate-sql";
import { connectionOptions } from "../src/db/connection";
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
    const tables = await tx.execute(sql`select tablename from pg_tables where schemaname='public'`);
    const expectedTables = Array.from(SCHEMA_SQL.matchAll(/CREATE TABLE IF NOT EXISTS "([^"]+)"/g), m => m[1]);
    assert.equal(expectedTables.length, 24);
    assert.deepEqual(tables.rows.map(row => row.tablename).sort(), expectedTables.sort());
    const indexes = await tx.execute(sql`select indexname from pg_indexes where schemaname='public'`);
    for (const [, name] of SCHEMA_SQL.matchAll(/INDEX IF NOT EXISTS "([^"]+)"/g)) {
      assert(indexes.rows.some(row => row.indexname === name));
    }
    const keys = await tx.execute(sql`select count(*)::int as total, bool_and(convalidated) as valid
      from pg_constraint where connamespace='public'::regnamespace and contype='f'`);
    assert.equal(keys.rows[0].total, SCHEMA_SQL.match(/REFERENCES /g)?.length);
    assert.equal(keys.rows[0].valid, true);
    if (database === "seloo_homologacao") {
      const check = await tx.execute(sql`select current_user = 'seloo_app'
        and current_setting('server_version_num')::int / 10000 = 16
        and not has_schema_privilege('public','CREATE')
        and not has_column_privilege('public."user"','role','UPDATE')
        and not exists(select from public."user" where email ~* '[.]demo$')
        and exists(select from pg_trigger where tgrelid='public."user"'::regclass
          and tgname='seloo_signup_guard' and tgenabled='O') as ok`);
      assert.equal(check.rows[0].ok, true);
    }
    const rows = await tx.select({ slug: plans.slug }).from(plans).orderBy(plans.slug);
    return rows.map((row) => row.slug);
  }, { accessMode: "read only" });
}

export async function checkNeon() {
  if (process.env.VITEST || process.env.SELOO_DEMO === "1") throw Error("Modo incompatível");
  const raw = process.env.SELOO_HOMOLOG_DATABASE_URL ?? "";
  connectionOptions(raw, "runtime");
  process.env.DATABASE_URL = raw;
  const expected = ["essencial", "gratuito", "premium", "profissional"];
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      assert.deepEqual(await readCatalog("seloo_homologacao"), expected);
    } finally {
      await resetTestDb();
    }
  }
}
