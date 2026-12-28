# Graphify — Mapa de Conhecimento Estrutural

Ferramenta: **Graphify `0.9.93`** (local, AST-only via `--code-only`, zero uso de APIs pagas ou envio externo de código).

## Comandos
- `pnpm knowledge:init` — cria `.knowledge.local.json` (privado) e checa Graphify/Obsidian
- `pnpm knowledge:update` — executa `graphify update . --force` (ou `extract . --code-only` na primeira vez)
- `pnpm knowledge:status` — exibe contagem de nós, arestas e status das integrações
- `graphify god-nodes` — nós mais conectados (hubs arquiteturais)
- `graphify query "pergunta"` — busca em grafo com orçamento de tokens
- `graphify explain "simbolo"` — dependências diretas e reversas

## Exclusões
Configuradas em `.graphifyignore` (`node_modules/`, `.next/`, `.data/`, `.env*`, `graphify-out/`, `.agents/skills/`, etc.).

## Limitação documentada
A extração semântica via LLM está desativada intencionalmente para manter custo R$ 0,00 e privacidade total do código.
