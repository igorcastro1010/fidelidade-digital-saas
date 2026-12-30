# Continuidade • Seloo 1.4.2

[PR 4](https://github.com/igorcastro1010/fidelidade-digital-saas/pull/4) · [Auditoria e reprodução](AUDITORIA_V1.4.2.md) · [Homologação pessoal](https://seloo-homologacao.vercel.app)

A auditoria autenticada do Hub passou de 87,87 para 100 nas mesmas 28 inspeções. A matriz Playwright local passou nas 304 combinações. Não alterar o Neon, ativar cobrança ou usar credenciais reais nos testes. Os resultados públicos ficam no repositório privado do Hub. Manter separadas homologação, demo local e validação em dispositivos físicos.

## Histórico de homologação 1.4.1


[PR 3](https://github.com/igorcastro1010/fidelidade-digital-saas/pull/3) · [Seloo](https://seloo-homologacao.vercel.app) · [Operação](DEPLOY.md)

A série HML seloo141a manteve cartão, selo e histórico entre dois deployments na Vercel e reconexões ao Neon. Sem contas da demo. Não recriar banco, papel ou dados. A base temporária da V1.3.6 permanece independente. Acesso de Super Administrador depende de verificação externa do titular. Preservar uso pessoal, sem piloto, disparos, pagamentos ou dados reais. Ver [pendências](PRONTIDAO_PRODUCAO.md).

## Histórico anterior • V1.3.6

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
