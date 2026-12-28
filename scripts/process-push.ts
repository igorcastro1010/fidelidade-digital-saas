import "dotenv/config";
import { dispatchPush } from "../src/services/push-worker";
dispatchPush()
  .then((count) => {
    console.log("Processadas", count);
    process.exit(0);
  })
  .catch(() => {
    console.error("Envio desativado ou falha ao processar fila.");
    process.exit(1);
  });
