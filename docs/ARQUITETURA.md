# Arquitetura — Seloo

```mermaid
flowchart TD
  Client["Navegador / PWA Mobile"] --> App["Next.js 16 App Router"]
  App --> UI["React 19 + Tailwind v4 + Motion"]
  App --> API["Route Handlers / Server Actions + Zod"]
  API --> Guard["Auth Guard + RBAC + Tenant Context"]
  Guard --> Services["Camada de Serviços (src/services/*)"]
  Services --> DB["Drizzle ORM"]
  DB -->|DATABASE_URL presente| Neon["Neon PostgreSQL"]
  DB -->|Desenvolvimento / Testes| PGlite["PGlite Local / Memória"]
  Services --> Email["Resend / Caixa Local"]
  Services --> Storage["Cloudflare R2 / Fallback Local"]
  Services --> Billing["Mercado Pago Sandbox / Simulado"]
```

## Princípios
1. **Camada de serviço centralizada:** toda regra de negócio, checagem multi-tenant, transação atômica e auditoria vive em `src/services/`.
2. **Isolamento no servidor:** nenhuma rota confia em `tenantId` ou `role` do cliente sem validar `membership` ativo contra a sessão Better Auth.
3. **Dual-driver transparente:** schema PostgreSQL único; `PGlite` permite rodar 100% localmente sem credenciais externas, e `pg.Pool` conecta ao Neon em produção.
4. **Zero segredos obrigatórios em dev:** e-mail, storage e pagamentos degradam com segurança para modos locais/simulados claramente sinalizados.
