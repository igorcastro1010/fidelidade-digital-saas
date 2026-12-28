# Changelog — Seloo (`fidelidade-digital-saas`)

Todas as mudanças relevantes deste projeto são documentadas aqui, seguindo [Conventional Commits](https://www.conventionalcommits.org/).

## [Unreleased]

## [1.0.0] - 2026-12-28
Release estável publicada no repositório público `igorcastro1010/fidelidade-digital-saas` com GitHub Actions aprovado em todas as etapas (`Lint`, `Typecheck`, `Unit & Integration Tests`, `Build`, `Prepare database for E2E` e `E2E Tests`).

### Correções pós-publicação
- Adicionado `pnpm db:migrate` e `pnpm db:seed` antes dos testes E2E em `.github/workflows/ci.yml`.
- Criado diretório pai recursivamente para qualquer `PGLITE_DATA_DIR` customizado em `src/db/index.ts`.

## [1.0.0-rc.1] - 2026-12-28
Release candidate validada localmente antes da publicação no GitHub.

### Consolidado (V0.1 → V0.12)
- **V0.1:** Design System claro/escuro minimalista, tokens CSS, componentes UI reutilizáveis, cartão fidelidade animado (`Motion`), simulador interativo `/demo` com acesso 1-clique aos perfis demo e landing page comercial.
- **V0.2:** Banco dual-driver (`Neon PostgreSQL` via `pg` + `PGlite` local/memória) com Drizzle ORM, migrações SQL idempotentes, seed do piloto fictício Jack Motos e autenticação completa via Better Auth (login, cadastro com LGPD, recuperação e redefinição de senha via Resend ou caixa local).
- **V0.3:** Arquitetura multi-tenant com cadastro de empresa (`/onboarding`), identidade visual, URL pública `/c/[slug]`, configurações e testes reais de isolamento entre empresas.
- **V0.4:** Gestão de campanhas com prévia ao vivo, QR de adesão imprimível, carteira digital multi-estabelecimento (`/carteira`), exportação JSON e anonimização LGPD.
- **V0.5:** Tokens QR efêmeros assinados com HMAC-SHA256 (5 min, uso único contra replay), leitura pela câmera (`jsQR`), registro atômico de selos com `idempotencyKey`, limite diário, bloqueio de auto-carimbo e estorno com justificativa.
- **V0.6:** Recompensas com desbloqueio automático, resgate atômico condicional (`UPDATE ... WHERE status = 'available'`) e abertura automática de próximo ciclo.
- **V0.7:** Gestão de equipe, convites por e-mail/link (`/convite/[token]`), controle RBAC (`owner`, `manager`, `staff`) e trilha de auditoria.
- **V0.8:** Relatórios e indicadores com fórmulas transparentes, filtros de período, gráfico de evolução mensal e exportação CSV protegida contra CSV injection.
- **V0.9:** Painel Super Administrador (`/admin`) com métricas globais (MRR apenas de assinaturas pagas ativas), suspensão/reativação de empresas, planos configuráveis e auditoria global.
- **V0.10:** Monetização em Mercado Pago Sandbox (ou modo sandbox simulado sem token), verificação HMAC (`x-signature`) e deduplicação idempotente de webhooks, controle de consumo vs limites de plano.
- **V0.11:** PWA instalável com manifest, ícones PNG reais, Service Worker versionado, tela `/offline`, guia de instalação iOS/Android e bloqueio offline de mutações sensíveis.
- **V0.12:** Auditoria final — 7/7 testes de integração Vitest, 4/4 testes E2E Playwright (8 viewports `320px`→`1440px`, axe-core sem violações críticas/sérias, capturas inspecionadas), Graphify local (514 nós, 1.868 arestas), sincronização Obsidian (60 notas) e `pnpm audit` (0 críticas/altas, 1 moderada transitiva).

### Correções aplicadas na auditoria
- Restaurada regra `turbopack.rules["*.css"]` do `@tailwindcss/turbopack` em `next.config.ts` para compilação Tailwind v4.
- Movido `auditLogs` para dentro de `db.transaction(tx)` em `reverseStamp` e `redeemReward` evitando deadlock no PGlite e garantindo atomicidade no PostgreSQL.
- Ajustado `resetAuthInstance()` no reset de testes.
- Corrigidos overflow horizontal em `320px`, `role="img"` e contraste dos selos pendentes (`axe-core`).
- Polimento visual nas abas mobile de `/carteira`, largura das barras em `/painel/relatorios` e grade 3×2 de `/admin`.

## [0.0.0] - 2026-12-28
### Adicionado
- Auditoria do ambiente, Next.js 16.5.3, skills compartilhadas (`skills-lock.json`), Graphify `0.9.93`, Vault Obsidian, GitHub Actions, templates, `AGENTS.md`, `docs/` e `scripts/knowledge.mjs`.
