# Segurança e LGPD — Seloo

## Controles implementados (planejados e validados por versão)
- **Autenticação:** Better Auth com hash de senha seguro, cookies `HttpOnly`, validação de origem e sessões persistidas no banco.
- **Autorização:** RBAC centralizado no servidor (`requireSession`, `requireSuperAdmin`, `requireTenantAccess`).
- **Isolamento Multi-tenant:** todas as queries operacionais filtram por `tenantId` validado contra `memberships`.
- **Antifraude:** cliente nunca auto-carimba; `idempotencyKey` única para selos e resgates; `UPDATE` condicional atômico em resgates; `maxStampsPerDay` por cartão; rate limit em endpoints sensíveis; estorno somente `owner`/`manager` com justificativa.
- **QR Code:** tokens HMAC-SHA256 com expiração de 5 minutos e proteção contra replay (`ephemeral_tokens`).
- **Webhooks:** validação de assinatura HMAC (`x-signature`) + deduplicação por `eventId`.
- **CSV Injection:** prefixo de neutralização para células iniciadas por `=`, `+`, `-`, `@`.
- **Headers HTTP:** `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`.

## Adequação LGPD (pontos técnicos vs validação jurídica)
- **Técnico:** consentimento explícito no cadastro, exportação JSON dos dados do cliente (`/api/customer/export`), exclusão/anonimização da conta (`/api/customer/delete`), minimização de dados.
- **Pendente validação jurídica:** redação final da Política de Privacidade, Termos de Uso, definição formal do DPO/encarregado e prazos legais de retenção fiscal.
