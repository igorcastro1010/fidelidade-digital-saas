// A demonstração autenticada usa exclusivamente uma base local dedicada.
export function localDemo() {
  if (process.env.VITEST) return true;
  return (
    process.env.SELOO_DEMO === "1" &&
    !process.env.DATABASE_URL?.trim() &&
    process.env.PGLITE_DATA_DIR === ".data/seloo-demo" &&
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(process.env.BETTER_AUTH_URL ?? "")
  );
}
