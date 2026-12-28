# Verificação atual • V1.3.6

`pnpm verify:low` e `pnpm test:e2e` com porta 3000 livre. O Playwright inicializa a demonstração local isolada. O Actions acrescenta `tests/postgres.ts` em PostgreSQL 16 temporário. Consulte a [matriz e limitações](AUDITORIA_V1.3.md).

## Arquivo histórico de V1.2.5 (superado)

<details><summary>Registro anterior</summary>

## Resultados e Estratégia de Testes — Seloo

## Última execução validada na CI (`V1.2.5`, 2026-12-28)
- **Workflow:** `.github/workflows/ci.yml` (`ubuntu-latest`, Node 24)
- **Execução:** [`run 52349774455`](https://github.com/igorcastro1010/fidelidade-digital-saas/actions/runs/52349774455) (commit `8a92094`)

| Etapa | Resultado |
| --- | --- |
| ESLint (`pnpm lint`) | Passou |
| TypeScript (`pnpm typecheck`) | Passou |
| Vitest (`core.test.ts` + `v11_v12.test.ts` — 13 testes) | Passou |
| Build Next.js 16.5.3 (`pnpm build`) | Passou |
| Playwright Chromium install | Passou |
| Migrate & Seed PGlite (`db:migrate && db:seed`) | Passou |
| E2E Playwright (`tests/e2e/app.spec.ts` — 4 suítes) | Passou |

## Cobertura unitária/integração adicional (`tests/unit/v11_v12.test.ts`)
1. Validação de magic bytes no upload de imagem (PNG válido vs conteúdo falsificado vs limite de 2 MB).
2. Edição e pausa de campanha preservando progresso dos clientes e bloqueando novos selos em campanha pausada.
3. Consulta manual por `redeemCode` com isolamento entre empresas e detecção de prêmio já utilizado.
4. Desbloqueio automático de múltiplas recompensas/níveis intermediários (`campaign_rewards`).
5. Web Push VAPID: respeito a consentimento, opt-in específico de aniversário e deduplicação idempotente.
6. Pontos e cashback interno: desativados por padrão, precisão exata em centavos/basis points, idempotência, isolamento multi-tenant, bloqueio de saldo insuficiente e estorno restrito a gerente/proprietário.

## Cobertura E2E (`tests/e2e/app.spec.ts`)
- Landing `/` nos 8 viewports (`320`, `360`, `375`, `390`, `430`, `768`, `1024`, `1440`) sem overflow nem erros de console.
- Alternância de **tema claro e tema escuro** com captura.
- Páginas `/privacidade`, `/termos`, `/c/jack-motos` e simulador `/demo`.
- Manifesto PWA, Service Worker, `/offline` e auditoria `axe-core` sem violações críticas/sérias.
- Proprietário: dashboard, `/painel/campanhas` (modal Cartaz A4/A5), `/painel/operacao` (prévia manual `JM-FREE-DEMO`), `/painel/equipe`, `/painel/assinatura`, `/painel/configuracoes` (modalidades) e menu mobile "Mais" bottom sheet.
- Cliente mobile (`/carteira`): contagem regressiva "Faltam 3 selos", botão "Instalar aplicativo" e modal guia iOS/Android.
- Super Admin (`/admin`): 6 abas (Visão geral, Estabelecimentos, Planos com botão Editar, Assinaturas, Pagamentos, Auditoria).
</details>
