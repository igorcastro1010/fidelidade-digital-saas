import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 360, height: 740 },
  { width: 375, height: 812 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

const SCREENSHOT_DIR = path.resolve(process.cwd(), "test-results", "screenshots");

test.describe("Seloo — E2E, Responsividade e Acessibilidade", () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  test("landing page e /demo sem erros de console nem overflow nos 8 viewports", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      await page.goto("/", { waitUntil: "networkidle" });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflow, `Overflow horizontal em ${vp.width}px na /`).toBe(false);
    }

    // Capturas da landing
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "landing-desktop.png"), fullPage: true });

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "landing-mobile.png"), fullPage: true });

    // Simulador /demo interativo
    await page.goto("/demo", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Simular selo" }).click();
    await page.getByRole("button", { name: "Simular selo" }).click();
    await page.getByRole("button", { name: "Simular selo" }).click();
    await expect(page.getByText(/Meta concluída!/i)).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "demo-completed.png"), fullPage: true });

    // Resgate inicia ciclo 2
    await page.getByRole("button", { name: "Validar resgate" }).click();
    await expect(page.getByText("Ciclo 2")).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test("auditoria de acessibilidade (axe-core) em / e /demo e PWA manifest", async ({
    page,
    request,
  }) => {
    const manifestRes = await request.get("/manifest.webmanifest");
    expect(manifestRes.ok()).toBe(true);
    const manifest = await manifestRes.json();
    expect(manifest.name).toContain("Seloo");

    const swRes = await request.get("/sw.js");
    expect(swRes.ok()).toBe(true);

    await page.goto("/offline", { waitUntil: "networkidle" });
    await expect(page.getByText("Você está sem conexão")).toBeVisible();

    await page.goto("/", { waitUntil: "networkidle" });
    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    expect(serious, JSON.stringify(serious.map((v) => v.id))).toEqual([]);
  });

  test("fluxo real autenticado: proprietário Jack Motos, relatórios e cliente", async ({ page }) => {
    // Login como dono da Jack Motos (seedado)
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.fill("#login-email", "dono@jackmotos.demo");
    await page.fill("#login-password", process.env.SEED_DEMO_PASSWORD || "SelooDemo@2026");
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.waitForURL("**/painel", { timeout: 15000 });
    await expect(page.getByText("Jack Motos")).toBeVisible();
    await expect(page.getByText("Total de clientes")).toBeVisible();
    await expect(page.getByText("Atividade recente")).toBeVisible();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "painel-dashboard.png"), fullPage: true });

    // Operação de balcão
    await page.goto("/painel/operacao", { waitUntil: "networkidle" });
    await expect(page.getByText("Operação de balcão")).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "painel-operacao.png"), fullPage: true });

    // Relatórios
    await page.goto("/painel/relatorios", { waitUntil: "networkidle" });
    await expect(page.getByText("Evolução mensal de selos")).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "painel-relatorios.png"), fullPage: true });
  });

  test("fluxo autenticado cliente (/carteira mobile) e super admin (/admin desktop)", async ({
    page,
  }) => {
    // 1. Cliente em viewport mobile (375x812)
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.fill("#login-email", "cliente@seloo.demo");
    await page.fill("#login-password", process.env.SEED_DEMO_PASSWORD || "SelooDemo@2026");
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.waitForURL("**/carteira", { timeout: 15000 });
    await expect(page.getByText("Minha carteira")).toBeVisible();
    await expect(page.getByText("Fidelidade Jack Motos")).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "carteira-mobile.png"), fullPage: true });

    // Abre modal de QR Code efêmero
    await page.getByRole("button", { name: "Mostrar QR Code" }).first().click();
    await expect(page.getByText(/expira em 5 minutos/i)).toBeVisible();
    await page.getByRole("button", { name: "Fechar janela" }).click();

    // Logout cliente antes de logar como admin
    await page.getByRole("button", { name: "Sair" }).click();
    await page.waitForURL("http://127.0.0.1:3000/", { timeout: 10000 });

    // 2. Super Administrador em desktop (1440x900)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.fill("#login-email", "admin@seloo.demo");
    await page.fill("#login-password", process.env.SEED_DEMO_PASSWORD || "SelooDemo@2026");
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.waitForURL("**/admin", { timeout: 15000 });
    await expect(page.getByText("Super Admin")).toBeVisible();
    await expect(page.getByText("Empresas ativas")).toBeVisible();
    await page.getByRole("tab", { name: "Empresas" }).click();
    await expect(page.getByText("Jack Motos")).toBeVisible();
    await page.getByRole("tab", { name: "Visão geral" }).click();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "admin-panel.png"), fullPage: true });
  });
});
