import { test, expect } from "vitest";
import { isolatedDemo } from "@/lib/demo";

test("exige opção explícita, origem local e banco dedicado para a demo", () => {
  const local = { SELOO_DEMO:"1", BETTER_AUTH_URL:"http://127.0.0.1:3000", PGLITE_DATA_DIR:".data/seloo-demo" };
  expect(isolatedDemo(local)).toBe(true);
  for (const override of [{SELOO_DEMO:"0"}, {DATABASE_URL:"postgres://example.test"},
    {PGLITE_DATA_DIR:".data/pglite"}, {BETTER_AUTH_URL:"https://example.test"}]) {
    expect(isolatedDemo({...local,...override})).toBe(false);
  }
});
