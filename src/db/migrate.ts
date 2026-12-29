import "dotenv/config";
import { administrativePool } from "./operator";
import { SCHEMA_SQL } from "./migrate-sql";

async function main() {
  const pool = administrativePool();
  try {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SET LOCAL lock_timeout = '5s'");
      await client.query("SELECT pg_advisory_xact_lock(734101)");
      await client.query(SCHEMA_SQL);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}

main().then(() => console.log("Migração concluída.")).catch(() => {
  console.error("Migração interrompida. Confira o acesso direto de migração e o esquema.");
  process.exitCode = 1;
});
