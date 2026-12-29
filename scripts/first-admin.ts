import { administrativePool } from "../src/db/operator";
import { provisionFirstAdmin } from "./provision-admin";

async function main() {
  const pool = administrativePool();
  try {
    await provisionFirstAdmin(pool, process.env.SELOO_ADMIN_ID ?? "", process.env.SELOO_ADMIN_EMAIL ?? "");
  } finally {
    await pool.end();
  }
}

main().then(() => console.log("Perfil provisionado. Entre novamente.")).catch(() => {
  console.error("Provisionamento recusado. Confira identidade, verificação e acesso administrativo.");
  process.exitCode = 1;
});
