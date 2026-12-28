# Resultados e Estratégia de Testes — Seloo

## Última execução local (2026-12-28)
| Camada | Comando | Resultado |
| --- | --- | --- |
| ESLint | `pnpm lint` | Passou (0 erros, 0 warnings) |
| TypeScript | `pnpm typecheck` | Passou (0 erros) |
| Unitários/Integração | `pnpm test` | 7/7 passaram (Vitest + PGlite em memória) |
| Migração + Seed | `pnpm db:migrate && pnpm db:seed` | Passaram (driver `pglite`) |
| Build de produção | `pnpm build` | Passou (42/42 rotas Next.js 16.5.3 + Tailwind v4) |
| E2E / Visual / A11y | `pnpm test:e2e` | 4/4 passaram (Chromium, 8 viewports, axe-core, PWA) |
| Auditoria deps | `pnpm audit --audit-level=high` | 0 críticas/altas (1 moderada transitiva) |
| CI GitHub Actions | `.github/workflows/ci.yml` | Aguardando publicação no GitHub (`gh auth login`) |

## Cobertura de testes
- **Unitários/Integração (`tests/unit/core.test.ts`):**
  1. Isolamento multi-tenant completo entre Empresa A e Empresa B.
  2. Assinatura HMAC-SHA256, detecção de adulteração e expiração de QR Token.
  3. Prevenção de selos duplicados (`idempotencyKey`), replay de QR, limite diário e estorno por gerente.
  4. Bloqueio de auto-carimbo quando funcionário é o próprio cliente.
  5. Resgate atômico sob concorrência (`Promise.allSettled`) + criação automática do ciclo 2.
  6. RBAC, bloqueio de tenant suspenso, cálculo de relatórios e neutralização de CSV injection.
  7. Verificação HMAC e deduplicação idempotente de webhooks Mercado Pago.
- **E2E (`tests/e2e/app.spec.ts`):**
  1. Landing `/` sem erros de console nem overflow horizontal nos 8 viewports (`320`, `360`, `375`, `390`, `430`, `768`, `1024`, `1440`) + fluxo completo no simulador `/demo` (selos → meta concluída → resgate → ciclo 2).
  2. PWA manifest (`/manifest.webmanifest`), Service Worker (`/sw.js`), página `/offline` e auditoria `axe-core` sem violações `critical` ou `serious`.
  3. Fluxo autenticado proprietário Jack Motos (`/login` → `/painel` → `/painel/operacao` → `/painel/relatorios`).
  4. Fluxo autenticado cliente mobile (`/carteira` em `375×812` + modal QR Code efêmero) e Super Admin (`/admin` em `1440×900`).
