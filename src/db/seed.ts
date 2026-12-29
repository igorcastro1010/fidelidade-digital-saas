import "dotenv/config";
import { administrativePool } from "./operator";
import { drizzle } from "drizzle-orm/node-postgres";
import { plans } from "./schema";
import { DEFAULT_PLANS, runSeed } from "./seed-data";

async function main() {
  if (process.argv.includes("--plans-only")) {
    const pool = administrativePool();
    try {
      await drizzle(pool).insert(plans).values(DEFAULT_PLANS).onConflictDoNothing();
    } finally {
      await pool.end();
    }
  } else {
    await runSeed();
  }
  console.log("Seed concluído com sucesso.");
  process.exit(0);
}

main().catch(() => {
  console.error("Falha no seed. Confira a configuração do ambiente.");
  process.exit(1);
});
