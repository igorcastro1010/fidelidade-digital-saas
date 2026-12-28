# Status do Projeto — Seloo

- **Versão atual:** `V0.0` (em conclusão)
- **Branch:** `main`
- **Repositório remoto:** `https://github.com/igorcastro1010/fidelidade-digital-saas` (pendente autenticação no `gh` CLI para criação/push)
- **Banco local:** PGlite (configurado em `src/db/index.ts` a partir da V0.2)
- **Testes:** Vitest e Playwright configurados
- **Graphify:** CLI `0.9.93` instalado; mapeamento local sem LLM/API paga
- **Obsidian Vault:** `Fidelidade Digital SaaS` (fora do Git)

## Pendências externas
- Autenticar `gh auth login` para criar o repositório público e publicar branches/tags/CI.
- Credenciais opcionais (não bloqueiam desenvolvimento): Neon `DATABASE_URL`, `RESEND_API_KEY`, Cloudflare R2, `MERCADOPAGO_ACCESS_TOKEN` / `MERCADOPAGO_WEBHOOK_SECRET`.
- Verificação de marca "Seloo" no INPI e disponibilidade de domínio.
- Logo oficial da Jack Motos (quando fornecida; identificação textual provisória ativa).
