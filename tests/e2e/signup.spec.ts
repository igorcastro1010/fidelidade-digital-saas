import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("cliente cria conta, adere sem marketing e só acessa sua carteira", async ({ page }) => {
  await page.goto("/cadastro");
  await page.fill("#signup-name", "Cliente de teste");
  await page.fill("#signup-email", randomUUID() + "@example.test");
  await page.fill("#signup-password", randomUUID());
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Criar conta", exact: true }).click();
  await page.waitForURL("**/carteira");
  const response = page.waitForResponse((r) => r.url().endsWith("/api/join"));
  await page.getByLabel("Código de adesão").fill("JACK-OLEO-DEMO");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  const joined = await response;
  expect(joined.status()).toBe(201);
  expect((await joined.json()).customer.marketingConsent).toBe(false);
  await expect(page.getByText("Mostrar QR Code").first()).toBeVisible();
  expect((await page.request.get("/api/admin")).status()).toBe(403);
  expect((await page.request.get("/api/customers")).status()).toBe(403);
  expect((await page.request.get("/api/wallet")).status()).toBe(200);
  expect((await page.request.delete("/api/customer/delete")).status()).toBe(200);
  expect((await page.request.get("/api/wallet")).status()).toBe(401);
});
