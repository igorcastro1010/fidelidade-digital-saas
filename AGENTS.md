# AGENTS.md — Instruções Compartilhadas (Antigravity + Codex)

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Projeto: Seloo (`fidelidade-digital-saas`)
Plataforma SaaS multiempresa de fidelização digital (cartões de selos, QR Code, recompensas, relatórios, planos e PWA), mobile-first, pt-BR, BRL, fuso configurável (`America/Fortaleza` padrão do piloto Jack Motos).

## Protocolo de Economia de Tokens (Início de Sessão)
1. Leia este `AGENTS.md`.
2. Leia `docs/STATUS.md`.
3. Leia `docs/HANDOFF.md`.
4. Leia apenas a tarefa atual em `docs/TASKS.md`.
5. Consulte o Vault Obsidian (quando configurado em `.knowledge.local.json`) apenas para histórico/decisões.
6. Consulte o grafo Graphify (`graphify-out/`) para mapear dependências antes de varrer o repo.
7. Leia somente os arquivos necessários para a alteração.

## Regras Arquiteturais Obrigatórias
- **Multi-tenant**: nunca confie em `tenantId`, `role` ou `cardId` vindos do cliente sem revalidar sessão + `membership` no servidor (`src/lib/auth-guard.ts`).
- **Antifraude**: cliente nunca carimba o próprio cartão. Selos e resgates usam transações atômicas + `idempotencyKey` + `auditLogs`.
- **QR Code**: sempre tokens efêmeros assinados (HMAC-SHA256) sem expor IDs internos.
- **Banco** — PGlite somente em desenvolvimento, demo isolada e testes. PostgreSQL online exige pool TLS e usuário seloo_app. Nunca aplicar DDL na inicialização de funções.
- **Ambientes** — seloo é homologação pessoal. Preservar seloo-v136-demo. Nunca fornecer DATABASE_URL aos previews. Ler docs/DEPLOY.md antes de operar o Neon ou a Vercel.
- **Integrações opcionais**: Resend (fallback: `local_outbox_emails`), Cloudflare R2 (fallback: upload validado/data URL), Mercado Pago Sandbox (fallback: sandbox simulado), Web Push VAPID (fallback: `push_notifications_log` local). Nunca faça cobranças ou envios reais em testes.
- **Modalidades**: **Selos** é padrão. **Pontos** e **Cashback interno** ficam atrás de feature flags desativadas por padrão (`tenants.enable_points`, `tenants.enable_cashback`).
- **Next.js 16**: use `src/proxy.ts` em vez de `middleware.ts`. Consulte `node_modules/next/dist/docs/` ao usar APIs do Next.js.
- **Idioma e moeda**: pt-BR, BRL, sem emojis como ícones (use Lucide React).

## Comandos Principais
- `pnpm dev` — servidor de desenvolvimento
- `pnpm lint` — ESLint
- `pnpm typecheck` — `tsc --noEmit`
- `pnpm test` — Vitest (unitários + integração)
- `pnpm test:e2e` — Playwright
- `pnpm build` — build de produção
- `pnpm db:plans` — inserir planos ausentes sem usuários fictícios
- `pnpm build:low` e `pnpm demo:local` — ensaio local em loopback, PGlite separado. Nunca ligar a demonstração a banco externo.
- `pnpm verify:low` seguido de `pnpm test:e2e` — porta 3000 livre e sem outro processo na base. Manter o PostgreSQL descartável da CI.
- V1.3.6 — consultar docs/AUDITORIA_V1.3.md e docs/PRONTIDAO_PRODUCAO.md. Preservar direitos adquiridos e consentimento explícito. O projeto pessoal acompanha main quando integrado. Nunca autorizar uso comercial, pagamentos ou disparos por esse vínculo.
- `pnpm knowledge:init` / `update` / `status` / `sync` — integração local Graphify + Obsidian

## Segurança & Git
- Conventional Commits, commits pequenos e atômicos.
- Nunca commitar `.env`, `.data/`, `graphify-out/`, `.knowledge.local.json`, `.agents/skills/`, dumps ou dados pessoais.
- Não adicionar licença open source sem autorização explícita.
- Não usar `force push`.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
