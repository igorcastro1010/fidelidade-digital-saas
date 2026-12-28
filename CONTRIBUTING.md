# Guia de Contribuição — Seloo

## Fluxo de trabalho
1. Leia `AGENTS.md`, `docs/STATUS.md` e `docs/HANDOFF.md`.
2. Instale dependências com `pnpm install`.
3. Opcionalmente restaure as skills locais com `npx skills install`.
4. Crie commits pequenos e atômicos usando **Conventional Commits** (`feat:`, `fix:`, `docs:`, `test:`, `chore:`, `perf:`, `refactor:`).

## Verificações obrigatórias antes de concluir
```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## Diretrizes
- TypeScript em modo estrito (`strict: true`); evite `any`.
- Textos de interface e documentação em português brasileiro.
- Moeda em BRL (`pt-BR`), fuso horário configurável por tenant (`America/Fortaleza` padrão).
- Nunca envie segredos, bancos locais (`.data/`), grafos (`graphify-out/`) ou Vault privado.
