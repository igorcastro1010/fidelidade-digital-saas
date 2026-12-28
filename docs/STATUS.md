# Status do Projeto — Seloo

- **Versão atual:** `V1.0.0-rc.1` (implementada e validada localmente; publicação remota pendente de login no GitHub CLI)
- **Branch:** `main`
- **Repositório remoto:** `https://github.com/igorcastro1010/fidelidade-digital-saas` (configurado localmente; **pendente** `gh auth login` para criar o repo público e publicar `main` + tags + rodar CI no GitHub)
- **Banco local:** PGlite (`.data/pglite` em dev/E2E; `memory://` no Vitest); compatível com Neon PostgreSQL via `DATABASE_URL`
- **Qualidade local verificada:**
  - `pnpm lint` → aprovado (0 erros, 0 warnings)
  - `pnpm typecheck` → aprovado (0 erros)
  - `pnpm test` → aprovado (7/7 testes de integração)
  - `pnpm build` → aprovado (42/42 rotas)
  - `pnpm test:e2e` → aprovado (4/4 testes, 8 viewports, axe-core, PWA e screenshots inspecionadas)
  - `pnpm audit --audit-level=high` → 0 vulnerabilidades altas/críticas (1 moderada transitiva)
- **Graphify:** `0.9.93` — 514 nós, 1.868 arestas, 31 comunidades (AST local, sem API paga)
- **Obsidian Vault:** `Fidelidade Digital SaaS` (60 notas Markdown, fora do Git, sincronizado)

## Pendências externas (não bloqueiam execução local)
1. Executar `gh auth login` e criar/publicar o repositório público `igorcastro1010/fidelidade-digital-saas` + `git push origin --tags` para validar a GitHub Actions na nuvem e promover `v1.0.0-rc.1` → `v1.0.0`.
2. Credenciais opcionais para produção: `DATABASE_URL` (Neon), `RESEND_API_KEY`, `R2_*` (Cloudflare R2), `MERCADOPAGO_ACCESS_TOKEN` / `MERCADOPAGO_WEBHOOK_SECRET`.
3. Verificação formal da marca **Seloo** no INPI e registro de domínio.
4. Envio do arquivo oficial da logo da **Jack Motos** (identificação textual provisória ativa).
5. Migração de hospedagem comercial (Vercel Hobby proíbe uso comercial).
6. Revisão jurídica final dos textos LGPD (Política de Privacidade, Termos de Uso, DPO).
