# Política de Segurança — Seloo

## Reportando vulnerabilidades
Não abra issues públicas para vulnerabilidades de segurança.
Entre em contato com o mantenedor do repositório `igorcastro1010/fidelidade-digital-saas` de forma privada informando:
- Descrição técnica do problema
- Passos mínimos para reprodução (com dados fictícios)
- Impacto potencial (ex.: isolamento multi-tenant, autenticação, cobrança)

## Práticas obrigatórias do projeto
- Nunca commitar `.env`, tokens, chaves de API, dumps ou dados pessoais reais.
- Toda mutação e leitura sensível valida sessão e vínculo `membership` no servidor.
- Tokens de QR Code são efêmeros, assinados com HMAC-SHA256 e protegidos contra replay.
- Webhooks de pagamento exigem verificação de assinatura e idempotência por `eventId`.
- Operações de selos e resgates são atômicas e exigem `idempotencyKey`.
- Senhas e sessões são gerenciadas exclusivamente pelo Better Auth.
