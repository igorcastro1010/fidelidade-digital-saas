import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

test("Matriz visual local", async ({ browser }) => {
  test.setTimeout(240000);
  const baseURL = "http://127.0.0.1:3000";
  const dir = "test-results/visual";
  mkdirSync(dir, { recursive: true });

  const results = [];
  try {
    for (const [account, routes] of [
      [-1, ["/", "/login", "/cadastro", "/demo", "/privacidade", "/termos", "/c/jack-motos"]],
      [
        0,
        [
          "/painel",
          ...[
            "campanhas",
            "operacao",
            "clientes",
            "equipe",
            "relatorios",
            "configuracoes",
            "assinatura",
          ].map((x) => "/painel/" + x),
        ],
      ],
      [2, ["/carteira", "qr", "premios"]],
      [3, ["/admin"]],
    ]) {
      const page = await browser.newPage({ baseURL, reducedMotion: "reduce" });
      page.on("pageerror", (e) => console.error(e.name));
      if (account >= 0) {
        await page.goto("/demo");
        await page.getByText("Entrar neste perfil").nth(account).click();
        await page.waitForURL("**" + routes[0]);
      }
      for (const route of routes) {
        const slug = route.replaceAll("/", "-") || "home";
        if (route.startsWith("/")) {
          await page.goto(route, { waitUntil: "networkidle" });
          if (new URL(page.url()).pathname !== route) throw Error("Redirecionamento " + route);
        } else if (route === "qr") {
          await page.getByText("Mostrar QR Code").first().click();
          await page.getByRole("dialog").waitFor();
        } else {
          await page.getByRole("button", { name: "Fechar janela" }).click();
          await page.getByRole("tab", { name: "Prêmios" }).click();
        }
        for (const theme of ["light", "dark"]) {
          await page.emulateMedia({ colorScheme: theme });
          await page.waitForFunction((t) => document.documentElement.classList.contains(t), theme);
          for (const width of [320, 360, 375, 390, 430, 768, 1024, 1440]) {
            await page.setViewportSize({ width, height: width < 768 ? 780 : 900 });
            const metrics = await page.evaluate(async () => {
              await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
              return {
                overflow: document.documentElement.scrollWidth - innerWidth,
                clipped: [...document.querySelectorAll("button,a,h1,h2,label")]
                  .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 2)
                  .map((e) => e.textContent.slice(0, 30)),
              };
            });
            results.push({ route, theme, width, ...metrics });
            if (width === 320 || (theme === "dark" && width === 1440))
              await page.screenshot({
                path: dir + "/" + slug + "-" + width + "-" + theme + ".png",
                fullPage: true,
                animations: "disabled",
              });
          }
        }
        console.log(route, results.length);
      }
      await page.close();
    }
  } finally {
    writeFileSync(dir + "/matrix.json", JSON.stringify(results, null, 2));
  }
  expect(results.filter((r) => r.overflow > 1 || r.clipped.length)).toEqual([]);
});
