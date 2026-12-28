import "dotenv/config";
import { ensureDbReady } from "./index";
import { plans } from "./schema";
import { DEFAULT_PLANS, runSeed } from "./seed-data";

async function main() {
  if (process.argv.includes("--plans-only")) {
    const db = await ensureDbReady();
    await db.insert(plans).values(DEFAULT_PLANS).onConflictDoNothing();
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
