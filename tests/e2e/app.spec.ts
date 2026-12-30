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

test.describe("Seloo — E2E, Responsividade, Temas e Acessibilidade", () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  test("landing page e /demo nos 8 viewports (claro e escuro) + páginas legais + /c/jack-motos", async ({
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

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "landing-desktop.png"), fullPage: true });

    // Valida tema escuro
    await page.getByRole("button", { name: /tema escuro/i }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "landing-dark.png"), fullPage: true });
    await page.getByRole("button", { name: /tema claro/i }).click();

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "landing-mobile.png"), fullPage: true });

    for (const route of ["/recuperar-senha", "/redefinir-senha", "/privacidade", "/termos"]) {
      await page.goto(route);
      const brand = page.getByRole("link", { name: "Seloo", exact: true });
      await expect(brand).toBeVisible();
      expect(await brand.evaluate(el => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
    }

    // Páginas legais e página pública Jack Motos
    await page.goto("/privacidade", { waitUntil: "networkidle" });
    await expect(page.getByText("Política de Privacidade — Seloo")).toBeVisible();
    expect(await page.getByRole("link", { name: "Início" }).evaluate(el => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
    await expect(page.getByText(/revisão jurídica pendente/i)).toBeVisible();

    await page.goto("/termos", { waitUntil: "networkidle" });
    await expect(page.getByText("Termos de Uso — Seloo")).toBeVisible();
    expect(await page.getByRole("link", { name: "Política de Privacidade" }).evaluate(el => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);

    await page.goto("/c/jack-motos", { waitUntil: "networkidle" });
    await expect(page.getByText("Fidelidade Jack Motos")).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "public-jack-motos.png"), fullPage: true });

    // Simulador /demo interativo
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/demo", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Simular selo" }).click();
    await page.getByRole("button", { name: "Simular selo" }).click();
    await page.getByRole("button", { name: "Simular selo" }).click();
    await expect(page.getByText(/Meta concluída!/i)).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "demo-completed.png"), fullPage: true });
    await page.getByRole("button", { name: "Validar resgate" }).click();
    await expect(page.getByText("Ciclo 2")).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test("auditoria de acessibilidade (axe-core) e PWA manifest/SW/offline", async ({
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
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await expect(page.getByText("Nova versão disponível")).toHaveCount(0);

    await page.goto("/", { waitUntil: "networkidle" });
    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    expect(serious, JSON.stringify(serious.map((v) => v.id))).toEqual([]);
  });

  test("fluxo proprietário: painel, campanhas + cartaz A4/A5, equipe, assinatura, config e resgate por código", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.fill("#login-email", "dono@jackmotos.demo");
    await page.fill("#login-password", process.env.SEED_DEMO_PASSWORD || "SelooDemo@2026");
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.waitForURL("**/painel", { timeout: 15000 });
    await expect(page.getByText("Total de clientes")).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "painel-dashboard.png"), fullPage: true });

    await page.goto("/painel/clientes");
    const search = page.getByRole("textbox", { name: "Buscar cliente por nome, e-mail ou código" });
    await expect(search).toBeVisible();
    await page.locator('label[for="clientes-busca"]').click();
    await expect(search).toBeFocused();
    await search.fill("Ana");
    await expect(page.getByText("Ana Paula (Demo)", { exact: true }).first()).toBeVisible();

    // Campanhas + Cartaz A4/A5
    await page.goto("/painel/campanhas", { waitUntil: "networkidle" });
    await expect(page.getByText("Fidelidade Jack Motos")).toBeVisible();
    await page.getByRole("button", { name: /Cartaz QR/i }).first().click();
    await expect(page.getByText(/Imprimir cartaz A4/i)).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "painel-cartaz-a4.png"), fullPage: true });
    await page.getByRole("button", { name: "Fechar janela" }).click();

    // Operação de balcão: consulta manual por redeemCode com prévia
    await page.goto("/painel/operacao", { waitUntil: "networkidle" });
    await page.fill("#op-redeem-code", "JM-FREE-DEMO");
    await page.getByRole("button", { name: "Consultar" }).click();
    await expect(page.getByText("Recompensa localizada!")).toBeVisible();
    await expect(page.getByText("Confirmar resgate")).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "painel-operacao-preview.png"), fullPage: true });

    // Equipe, Assinatura, Configurações
    await page.goto("/painel/equipe", { waitUntil: "networkidle" });
    await expect(page.getByText("Membros da equipe")).toBeVisible();

    await page.goto("/painel/assinatura", { waitUntil: "networkidle" });
    await expect(page.getByText("Consumo do plano")).toBeVisible();

    await page.goto("/painel/configuracoes", { waitUntil: "networkidle" });
    await expect(page.getByText("Modalidades de fidelidade")).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "painel-configuracoes.png"), fullPage: true });

    // Menu mobile "Mais" bottom sheet
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/painel", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Abrir mais opções" }).click();
    await expect(page.getByRole("dialog", { name: /Mais opções/i })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "painel-mobile-more.png"), fullPage: true });
  });

  test("fluxo cliente (/carteira mobile) e super admin (/admin 6 abas)", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.fill("#login-email", "cliente@seloo.demo");
    await page.fill("#login-password", process.env.SEED_DEMO_PASSWORD || "SelooDemo@2026");
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.waitForURL("**/carteira", { timeout: 15000 });
    await expect(page.getByText("Fidelidade Jack Motos")).toBeVisible();
    await expect(page.getByRole("button", { name: "Instalar aplicativo" })).toBeVisible();
    await expect(page.getByText(/Faltam 3 selos/i)).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "carteira-mobile.png"), fullPage: true });

    // Guia de instalação
    await page.getByRole("button", { name: "Instalar aplicativo" }).click();
    await expect(page.getByText(/iPhone \/ iPad/i)).toBeVisible();
    await page.getByRole("button", { name: "Fechar janela" }).click();

    await page.getByRole("button", { name: "Sair" }).click();
    await page.waitForURL("http://127.0.0.1:3000/", { timeout: 10000 });

    // Super Admin com 6 abas + modal editar plano
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.fill("#login-email", "admin@seloo.demo");
    await page.fill("#login-password", process.env.SEED_DEMO_PASSWORD || "SelooDemo@2026");
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.waitForURL("**/admin", { timeout: 15000 });
    await page.setViewportSize({ width: 320, height: 720 });
    const sections = page.getByRole("tablist");
    const tabs = sections.getByRole("tab");
    await expect(tabs).toHaveCount(6);
    for (const tab of await tabs.all()) {
      await expect(tab).toBeInViewport({ ratio: 1 });
      await tab.click();
      await expect(tab).toHaveAttribute("aria-selected", "true");
      expect(await tab.evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.clientHeight >= 40)).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await page.keyboard.press("Home");
    await expect(tabs.first()).toBeFocused();
    await page.keyboard.press("End");
    await expect(tabs.last()).toBeFocused();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole("tab", { name: "Planos" }).click();
    await expect(page.getByRole("button", { name: "Editar plano" }).first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "admin-planos.png"), fullPage: true });
    await page.getByRole("tab", { name: "Assinaturas" }).click();
    await page.getByRole("tab", { name: "Pagamentos" }).click();
    await page.getByRole("tab", { name: "Estabelecimentos" }).click();
    await expect(page.getByText("Jack Motos")).toBeVisible();
  });
});
