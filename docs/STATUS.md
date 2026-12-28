# Seloo V1.3.6 • Demonstração

Branch `audit/seloo-v1.3` a partir de v1.2.5. Código `1b987ad` aprovado na [CI](https://github.com/igorcastro1010/fidelidade-digital-saas/actions/runs/52357517062). Lint, typecheck, 18 testes Vitest, PostgreSQL 16, build e seis E2E. Matriz de 304 combinações em Chromium.

Sem produção, cobrança ou piloto iniciado. Consulte [auditoria](AUDITORIA_V1.3.md), [integrações](INTEGRACOES.md) e [critérios de liberação](PRONTIDAO_PRODUCAO.md).

## Arquivo histórico de V1.2.5 (superado)

<details><summary>Registro anterior</summary>

## Status do Projeto — Seloo

- **Versão atual:** `V1.2.5` (publicada no GitHub com CI 100% verde)
- **Branch:** `main`
- **Repositório remoto:** `https://github.com/igorcastro1010/fidelidade-digital-saas` (**público**, tags `v0.0.0` → `v1.2.5`)
- **CI (GitHub Actions):** aprovado (`run 52349774455` no commit `8a92094` — Lint, Typecheck, 13 testes unitários/integração, Build, Migrate/Seed e 4 suítes E2E Playwright cobrindo temas claro/escuro e 8 viewports)
- **Banco local:** PGlite (`.data/pglite` em dev/E2E; `memory://` no Vitest); compatível com Neon PostgreSQL via `DATABASE_URL`
- **Modalidades:** **Selos** ativa por padrão; **Pontos** e **Cashback em crédito interno** disponíveis atrás de feature flags (**desativadas por padrão**)
- **Graphify:** `0.9.93` — 693 nós, 2.298 arestas, 40 comunidades (AST local, sem API paga)
- **Obsidian Vault:** `Fidelidade Digital SaaS` (60 notas Markdown, fora do Git, sincronizado)

## Pendências externas (não bloqueiam o uso local)
1. Credenciais opcionais de produção: `DATABASE_URL` (Neon), `RESEND_API_KEY`, `R2_*` (Cloudflare R2), `MERCADOPAGO_ACCESS_TOKEN` / `MERCADOPAGO_WEBHOOK_SECRET`, `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` (Web Push real).
2. Verificação formal da marca **Seloo** no INPI e registro de domínio.
3. Envio do arquivo oficial da logo da **Jack Motos** (identificação textual provisória ativa).
4. Escolha de hospedagem comercial fora do plano Vercel Hobby.
5. Revisão jurídica final das páginas `/privacidade` e `/termos` (LGPD).
</details>
