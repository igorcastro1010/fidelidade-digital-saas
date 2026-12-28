# Banco de Dados — Seloo

Dialeto: **PostgreSQL** via **Drizzle ORM** (`src/db/schema/`).
Compatível com **Neon PostgreSQL** (produção) e **PGlite** (desenvolvimento e testes automatizados).

## Tabelas principais
- **Autenticação (Better Auth):** `user`, `session`, `account`, `verification`
- **SaaS & Multi-tenant:** `plans`, `tenants`, `memberships`, `invitations`
- **Fidelidade:** `customers`, `campaigns`, `loyalty_cards`, `stamps`, `rewards`, `ephemeral_tokens`
- **Financeiro:** `subscriptions`, `payments`, `webhook_events`
- **Governança:** `audit_logs`, `local_outbox_emails`

## Garantias de integridade
- Índice único `(tenant_id, user_id)` em `memberships`.
- Índice único `(tenant_id, user_id)` em `customers` (um usuário pode ser cliente de múltiplos estabelecimentos).
- Índice único `(campaign_id, customer_id, cycle_number)` em `loyalty_cards`.
- Índice único `idempotency_key` em `stamps` e `rewards`.
- Índice único `event_id` em `webhook_events`.
- Estorno de selo preserva o registro original (`reversed_at`, `reversed_by_user_id`, `reversal_reason`) para auditoria.
