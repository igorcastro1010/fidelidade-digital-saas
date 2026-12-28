# Skills de Agentes — Seloo

As skills específicas do projeto são instaladas via `npx skills` em `.agents/skills/` (ignoradas pelo Git para evitar cópias de terceiros no repositório) e rastreadas em `skills-lock.json`.

Para restaurar localmente (Antigravity + Codex):
```bash
npx skills install
```

## Skills instaladas
- **Global:** `find-skills` (`vercel-labs/skills`)
- **Design/UX:** `frontend-design` (`anthropics/skills`), `ui-ux-pro-max` (`nextlevelbuilder/ui-ux-pro-max-skill`), `web-design-guidelines` (`vercel-labs/agent-skills`)
- **Desenvolvimento:** `vercel-react-best-practices`, `vercel-composition-patterns` (`vercel-labs/agent-skills`)
- **Banco e Auth:** `neon-postgres` (`neondatabase/agent-skills`), `better-auth-best-practices`, `better-auth-security-best-practices` (`better-auth/skills`)
- **Testes e Engenharia:** `webapp-testing` (`anthropics/skills`), `systematic-debugging`, `test-driven-development`, `verification-before-completion`, `writing-plans`, `executing-plans`, `requesting-code-review` (`obra/superpowers`)

## Skills indisponíveis / substituídas
- `next-best-practices`: o repositório `vercel-labs/next-skills` foi descontinuado/esvaziado; o Next.js 16.5.3 já entrega documentação oficial atualizada em `node_modules/next/dist/docs/` + regras em `AGENTS.md`.
- `apple-design`: nenhuma fonte oficial confiável localizada.

## Segurança
Os scripts das skills instaladas foram auditados antes do uso (sem chamadas de rede externas maliciosas).
