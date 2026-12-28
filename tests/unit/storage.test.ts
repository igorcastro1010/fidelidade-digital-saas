import { test, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { storeLogoAsset } from "@/lib/storage";
vi.mock("@/lib/demo", () => ({ localDemo: () => false }));

test("grava logo no destino R2 simulado e rejeita falha de armazenamento", async () => {
  for (const name of [
    "R2_ACCOUNT_ID",
    "R2_BUCKET_NAME",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
  ])
    vi.stubEnv(name, "fixture");
  vi.stubEnv("R2_PUBLIC_URL", "https://assets.example.test");
  const request = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 200 }))
    .mockResolvedValue(new Response(null, { status: 403 }));
  vi.stubGlobal("fetch", request);
  try {
    const data = { tenantId: "example", bytes: readFileSync("public/icons/icon-192.png") };
    const result = await storeLogoAsset(data);
    expect(result.provider).toBe("r2");
    expect(result.logoUrl.startsWith("https://assets.example.test/logos/example/")).toBe(true);
    expect(request.mock.calls[0][0].method).toBe("PUT");
    await expect(storeLogoAsset(data)).rejects.toThrow();
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});
