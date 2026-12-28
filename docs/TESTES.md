# Estratégia de Testes — Seloo

## Camadas
1. **Estática:** ESLint (`pnpm lint`), TypeScript strict (`pnpm typecheck`), Prettier (`pnpm format:check`).
2. **Unitários e Integração (Vitest):** rodam contra **PGlite em memória** (`PGLITE_DATA_DIR=memory://`), validando SQL real, transações, índices únicos, concorrência e isolamento multi-tenant.
   - Autenticação e recuperação via outbox local.
   - Isolamento multi-tenant (Empresa A vs Empresa B).
   - Antifraude de selos (auto-carimbo, idempotência, concorrência, limite diário, replay de QR, estorno).
   - Resgate atômico e ciclos de fidelidade.
   - RBAC (`owner`, `manager`, `staff`, `superadmin`, cliente).
   - Fórmulas de relatórios e exportação CSV segura.
   - Webhook Mercado Pago (HMAC válido, inválido, replay) e limites de plano.
3. **E2E e Visual (Playwright + `@axe-core/playwright`):**
   - Fluxos completos do produto no navegador real (Chromium).
   - Validação de responsividade e ausência de overflow/erros de console em: `320`, `360`, `375`, `390`, `430`, `768`, `1024`, `1440`.
   - Auditoria de acessibilidade e screenshots das principais telas.
