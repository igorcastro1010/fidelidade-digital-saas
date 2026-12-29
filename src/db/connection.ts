import type { PoolConfig } from "pg";

export class DatabaseUnavailable extends Error {
  constructor() {
    super("Banco indisponível. Verifique a configuração do servidor.");
  }
}

export function connectionOptions(raw: string, mode: "runtime" | "migration" | "local"): PoolConfig {
  try {
    const url = new URL(raw);
    const host = url.hostname;
    const user = decodeURIComponent(url.username);
    const password = decodeURIComponent(url.password);
    const database = decodeURIComponent(url.pathname.slice(1));
    const local = mode === "local" && ["127.0.0.1", "localhost"].includes(host);
    if (!["postgres:", "postgresql:"].includes(url.protocol) || !user || !database || url.hash ||
        [user, database, password].some(value => value.includes("\0"))) throw Error();
    if (!local) {
      const direct = mode === "migration";
      if (!/^ep-[a-z0-9-]+\.((c-\d+)\.)?sa-east-1\.aws\.neon\.tech$/.test(host) ||
          host.split(".")[0].endsWith("-pooler") === direct ||
          (user === "seloo_app") === direct || !password ||
          database !== "seloo_homologacao" || (url.port && url.port !== "5432")) throw Error();
      for (const [key, value] of url.searchParams) {
        if (key === "sslmode" && ["require", "verify-full"].includes(value)) continue;
        if (key === "channel_binding" && value === "require") continue;
        throw Error();
      }
    }
    // Never pass the URI to pg. Its query options can override TLS settings.
    return {
      host, database, user, password, port: Number(url.port || 5432),
      ssl: local ? false : { rejectUnauthorized: true },
      enableChannelBinding: !local,
      max: mode === "migration" ? 1 : 3,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 5000,
      maxLifetimeSeconds: 300,
      allowExitOnIdle: true,
    };
  } catch {
    throw new DatabaseUnavailable();
  }
}
