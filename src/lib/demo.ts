// A demonstração autenticada usa exclusivamente uma base local dedicada.
export function localDemo() {
  return !process.env.VERCEL && (Boolean(process.env.VITEST) || isolatedDemo(process.env));
}

export function isolatedDemo(env: Record<string, string | undefined>) {
  return (
    !env.VERCEL &&
    env.SELOO_DEMO === "1" &&
    !env.DATABASE_URL?.trim() &&
    /^\.data\/seloo-(demo|e2e-[a-zA-Z0-9]{6})$/.test(env.PGLITE_DATA_DIR ?? "") &&
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(env.BETTER_AUTH_URL ?? "")
  );
}
