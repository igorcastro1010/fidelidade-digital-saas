import "dotenv/config";
import { runSeed } from "./seed-data";

async function main() {
  const result = await runSeed();
  console.log("Seed concluído com sucesso:", result);
  process.exit(0);
}

main().catch((err) => {
  console.error("Erro ao executar seed:", err);
  process.exit(1);
});
