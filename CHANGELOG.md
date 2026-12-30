# Changelog — Seloo (`fidelidade-digital-saas`)

Todas as mudanças relevantes deste projeto são documentadas aqui, seguindo [Conventional Commits](https://www.conventionalcommits.org/).

## [Unreleased]

## [1.4.2] - 2026-12-30

- Busca de clientes com rótulo visível, navegação por teclado e seis abas administrativas adaptadas a telas estreitas.
- Títulos em ordem, botões maiores, nomes em múltiplas linhas e instruções de cobrança e QR em linguagem simples.
- Atendentes entram no balcão. O painel evita pedir relatórios restritos a esse perfil.
- Recuperação da matriz Playwright e regressões de busca e administração móvel. Sem mudanças de esquema ou de dados de homologação.

## [1.4.1] - 2026-12-28

Homologação pessoal Vercel e Neon com privilégios separados, migração controlada, provisionamento administrativo, proteção de cache e teste de persistência entre deployments. Ver [guia](docs/DEPLOY.md).

## [1.3.6] - 2026-12-28

Ensaio isolado Jack Motos, privacidade e guia de 30 dias. Ver [auditoria](docs/AUDITORIA_V1.3.md).

## [1.3.5] - 2026-12-28

Integrações, fila, armazenamento e limites de homologação. Ver [auditoria](docs/AUDITORIA_V1.3.md).

## [1.3.4] - 2026-12-28

Matriz visual, acessibilidade e correções responsivas. Ver [auditoria](docs/AUDITORIA_V1.3.md).

## [1.3.3] - 2026-12-28

Comandos de baixo consumo e medições. Ver [auditoria](docs/AUDITORIA_V1.3.md).

## [1.3.2] - 2026-12-28

Concorrência, bônus, estornos e campanhas. Ver [auditoria](docs/AUDITORIA_V1.3.md).

## [1.3.1] - 2026-12-28

Segurança, sessões, convites e perfis. Ver [auditoria](docs/AUDITORIA_V1.3.md).

## [1.3.0] - 2026-12-28

Arquitetura, erros da API e isolamento de testes. Ver [auditoria](docs/AUDITORIA_V1.3.md).

## [1.2.5] - 2026-12-28
### Adicionado (V1.1.0 → V1.2.5)
- **V1.1.0:** Modal de edição e alternância ativar/pausar campanhas em `/painel/campanhas`, preservando progresso dos clientes e registrando diff em auditoria.
- **V1.1.1:** Cartaz imprimível profissional A4/A5 (`CampaignPosterModal`) com logo, recompensa, CTA, cores, QR Code de alta correção, impressão direta e exportação em PDF.
- **V1.1.2:** Botão "Mais" com bottom sheet animado/acessível no mobile (`AppShell`).
- **V1.1.3:** Seletor de estabelecimento na sidebar desktop e no menu mobile (`PanelShell`) usando `POST /api/tenants/current` com isolamento validado no servidor.
- **V1.1.4:** Consulta e resgate manual por `redeemCode` em `/painel/operacao` (`GET /api/rewards/lookup`) com prévia, validação de validade/uso/tenant e rate limit.
- **V1.1.5:** Painel `/admin` com 6 abas (Visão geral, Estabelecimentos, Planos com modal de edição completo, Assinaturas, Pagamentos, Auditoria) preservando contratos existentes.
- **V1.1.6:** Toasts em `bottom-center` no mobile (sem sobrepor cabeçalho), safe-area e botão visível "Instalar aplicativo" em `/carteira` com detecção standalone e guia iOS/Android.
- **V1.1.7:** Upload real de logo (PNG, JPG, WebP) com validação de magic bytes, recorte/zoom em canvas, substituição/remoção, URL HTTPS alternativa e adaptador pronto para Cloudflare R2.
- **V1.1.8:** Páginas `/privacidade` e `/termos` linkadas no cadastro e rodapé com aviso explícito de revisão jurídica pendente.
- **V1.2.0:** Mensagem "Faltam X selos", destaque/celebração ao completar meta, respeito a `prefers-reduced-motion` e compartilhamento seguro do link público (sem expor códigos privados).
- **V1.2.1:** Infraestrutura Web Push VAPID (`push_subscriptions`, `push_notifications_log`, `/api/push`, handlers no `sw.js`) com consentimento, aniversário opt-in, deduplicação e limite de frequência (sem envio real em testes).
- **V1.2.2:** Múltiplas recompensas intermediárias por campanha (`campaign_rewards`, `/api/campaigns/rewards`) integradas ao fluxo atômico de selos.
- **V1.2.3:** Modalidades configuráveis **Pontos** e **Cashback em crédito interno** (`wallet_accounts`, `wallet_ledger`, `/api/modalities`, `ModalityFlagsCard`) atrás de feature flags **desativadas por padrão**, precisão em inteiros/centavos, estorno, validade e zero movimentação bancária real.
- **V1.2.4 & V1.2.5:** Suíte expandida Vitest (`tests/unit/v11_v12.test.ts`) e Playwright (claro/escuro, 8 viewports, `/privacidade`, `/termos`, `/c/jack-motos`, cartaz A4/A5, prévia `redeemCode`, mobile "Mais", carteira e admin).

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
