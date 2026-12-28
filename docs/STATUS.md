# Status do Projeto — Seloo

- **Versão atual:** `V1.0.0` (publicada no GitHub com CI aprovada)
- **Branch:** `main`
- **Repositório remoto:** `https://github.com/igorcastro1010/fidelidade-digital-saas` (**público**, publicado com histórico completo e tags `v0.0.0` → `v1.0.0`)
- **CI (GitHub Actions):** aprovado (`run 52343702524` — Lint, Typecheck, Testes Unitários/Integração, Build, Migrate/Seed e E2E Playwright)
- **Banco local:** PGlite (`.data/pglite` em dev/E2E; `memory://` no Vitest); compatível com Neon PostgreSQL via `DATABASE_URL`
- **Qualidade local verificada:**
  - `pnpm lint` → aprovado (0 erros, 0 warnings)
  - `pnpm typecheck` → aprovado (0 erros)
  - `pnpm test` → aprovado (7/7 testes de integração)
  - `pnpm build` → aprovado (42/42 rotas)
  - `pnpm test:e2e` → aprovado (4/4 testes, 8 viewports, axe-core, PWA e screenshots inspecionadas)
  - `pnpm audit --audit-level=high` → 0 vulnerabilidades altas/críticas (1 moderada transitiva)
- **Graphify:** `0.9.93` — 623 nós, 1.961 arestas, 44 comunidades (AST local, sem API paga)
- **Obsidian Vault:** `Fidelidade Digital SaaS` (60 notas Markdown, fora do Git, sincronizado)

## Pendências externas (não bloqueiam o uso ou desenvolvimento)
1. Credenciais opcionais para produção: `DATABASE_URL` (Neon), `RESEND_API_KEY`, `R2_*` (Cloudflare R2), `MERCADOPAGO_ACCESS_TOKEN` / `MERCADOPAGO_WEBHOOK_SECRET`.
2. Verificação formal da marca **Seloo** no INPI e registro de domínio.
3. Envio do arquivo oficial da logo da **Jack Motos** (identificação textual provisória ativa).
4. Migração de hospedagem comercial (Vercel Hobby proíbe uso comercial).
5. Revisão jurídica final dos textos LGPD (Política de Privacidade, Termos de Uso, DPO).
