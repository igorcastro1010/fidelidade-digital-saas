import "dotenv/config";
import { ensureDbReady, getDbDriver } from "./index";

async function main() {
  await ensureDbReady();
  console.log(`Migrações aplicadas com sucesso (driver: ${getDbDriver()}).`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Erro ao aplicar migrações:", err);
  process.exit(1);
});
