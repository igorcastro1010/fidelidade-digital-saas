# Continuidade • V1.3.6

A referência mais recente é a branch `audit/seloo-v1.3`. Não confundir o estado da main com a versão auditada. Use Node 24 e pnpm do projeto. Para o ensaio, execute `pnpm build:low` e `pnpm demo:local`. Não abrir dois processos sobre a mesma base. O banco normal ficou separado da demo.

Leia [auditoria](AUDITORIA_V1.3.md) e [piloto](PILOTO_JACK_MOTOS.md). Próximo passo condicionado a autorização é a homologação em ambiente separado. Não usar clientes reais, credenciais públicas de demonstração, disparos ou pagamentos. Validar backup, revisão jurídica, e-mail e aparelhos físicos. A publicação exige decisão própria.

## Arquivo histórico de V1.2.5 (superado)

<details><summary>Registro anterior</summary>

## Handoff entre Agentes — Seloo

- **Versão atual:** `V1.2.5`
- **Última tarefa concluída:** Implementação integral e validação em CI de todas as versões `V1.1.0` → `V1.1.8` e `V1.2.0` → `V1.2.5` (`run 52349774455` verde).
- **Próxima tarefa:** Quando o usuário autorizar início comercial: conectar credenciais de produção, aplicar logo oficial da Jack Motos, validar marca no INPI/domínio e concluir revisão jurídica de `/privacidade` e `/termos`.
- **Arquivos envolvidos:** `src/app/painel/campanhas/page.tsx`, `src/components/loyalty/campaign-poster-modal.tsx`, `src/components/loyalty/app-shell.tsx`, `src/components/loyalty/panel-shell.tsx`, `src/components/loyalty/logo-uploader.tsx`, `src/components/loyalty/modality-flags-card.tsx`, `src/components/pwa/pwa-manager.tsx`, `src/app/admin/page.tsx`, `src/app/privacidade/page.tsx`, `src/app/termos/page.tsx`, `src/services/push-service.ts`, `src/services/campaign-rewards-service.ts`, `src/services/loyalty-modes-service.ts`, `tests/unit/v11_v12.test.ts`, `tests/e2e/app.spec.ts`.
- **Dependências:** Node 24, pnpm 12.31.0, Graphify 0.9.93 (opcional).
- **Testes executados:**
  - GitHub Actions `CI` (`run 52349774455` em `ubuntu-latest`): Lint, Typecheck, 13 testes Vitest (`core.test.ts` + `v11_v12.test.ts`), Build, Migrate/Seed e 4 suítes E2E Playwright (claro/escuro, 8 viewports, axe-core, PWA) — **todos aprovados**.
- **Decisões importantes:**
  - Pontos e cashback interno ficam atrás de feature flags **desativadas por padrão** (precisão inteira em centavos/basis points, sem saque bancário).
  - Web Push VAPID opera em fila local (`queued_local`) sem chaves VAPID e nunca dispara envios reais em testes.
  - Em hosts Windows com pouca RAM livre, use `node --liftoff-only ./node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3000` (já configurado em `playwright.config.ts`).
- **Pendências:** Credenciais de produção (Neon, Resend, R2, Mercado Pago, VAPID), INPI/domínio, logo oficial Jack Motos e revisão jurídica LGPD.
- **Problemas conhecidos:** Nenhum bloqueador técnico no repositório/CI. Localmente o host Windows apresentou pouca RAM livre em rodadas pesadas (`tsc`/`vitest` passaram integralmente na CI).
</details>
