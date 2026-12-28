# Seloo — Fidelidade Digital SaaS

Plataforma SaaS multiempresa de fidelização digital com cartões de selos personalizados, QR Code antifraude, gestão de recompensas, relatórios com fórmulas transparentes, administração geral, assinaturas (Mercado Pago Sandbox) e PWA instalável.

- **Idioma:** Português brasileiro (`pt-BR`)
- **Moeda:** Real brasileiro (`BRL`)
- **Fuso padrão do piloto:** `America/Fortaleza`
- **Custo inicial:** R$ 0,00 em desenvolvimento/validação local (PGlite embarcado, caixa de e-mail local e sandbox simulado)

> Nota: o nome comercial **Seloo** foi selecionado para o projeto; a verificação de marca no INPI e disponibilidade de domínio estão pendentes. O estabelecimento **Jack Motos** é utilizado como piloto conceitual com dados fictícios.

## Stack
- **Frontend:** Next.js 16.5 (App Router), React 19, TypeScript strict, Tailwind CSS v4, Lucide React, Motion
- **Backend:** Route Handlers, Server Actions, Zod
- **Banco de Dados:** Drizzle ORM com PostgreSQL (Neon em produção / PGlite em dev e testes)
- **Autenticação:** Better Auth (e-mail/senha, sessões seguras, recuperação de conta)
- **Testes e Qualidade:** Vitest, Playwright, `@axe-core/playwright`, ESLint, Prettier
- **PWA:** Web App Manifest, Service Worker com fallback offline e bloqueio de mutações sensíveis offline

## Execução Local (zero credenciais externas)
```bash
pnpm install
pnpm build:low
pnpm demo:local
```

Acesse http://127.0.0.1:3000/demo para o ensaio fictício. Consulte a [auditoria V1.3](docs/AUDITORIA_V1.3.md) e o [roteiro Jack Motos](docs/PILOTO_JACK_MOTOS.md).

### Comandos úteis
| Comando | Descrição |
| --- | --- |
| `pnpm dev` | Servidor de desenvolvimento |
| `pnpm build` | Build de produção |
| `pnpm lint` | Análise ESLint |
| `pnpm typecheck` | Verificação TypeScript |
| `pnpm test` | Testes unitários e integração (Vitest) |
| `pnpm test:e2e` | Testes ponta a ponta (Playwright) |
| `pnpm db:seed` | Exclusivo da demo isolada. Para apenas planos use `pnpm db:plans` |
| `pnpm knowledge:status` | Status do Graphify e Vault Obsidian local |
| `pnpm knowledge:update` | Atualiza grafo Graphify localmente (sem LLM) |
| `pnpm knowledge:sync` | Sincroniza blocos automáticos no Vault Obsidian |

## Documentação
Consulte [AGENTS.md](./AGENTS.md) e a pasta [`docs/`](./docs/PROJETO.md).

## Agentes e Conhecimento
Este repositório é mantido em colaboração entre **Google Antigravity** e **OpenAI Codex**.
As skills de projeto são rastreadas em `skills-lock.json` e restauráveis com `npx skills install`.
O grafo estrutural (Graphify) e o Vault privado do Obsidian permanecem fora do Git.

## Licença
Nenhuma licença open source foi definida. Todos os direitos reservados até definição explícita.
