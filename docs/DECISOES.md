# Decisões Técnicas e de Produto — Seloo

## DT-01: Dual-driver PostgreSQL (Neon + PGlite)
Usar Drizzle ORM com schema PostgreSQL único, alternando entre `pg.Pool` (Neon) e `@electric-sql/pglite` (dev/testes) conforme `DATABASE_URL`. Permite desenvolvimento e CI com custo R$ 0,00 e testes reais de transação SQL.

## DT-02: Remoção de `cacheComponents` no Next.js 16.5.3
Desabilitado para garantir renderização dinâmica segura em rotas autenticadas com `cookies()` e `headers()` sem falhas de prerender estático.

## DT-03: Tokens QR efêmeros assinados (HMAC-SHA256)
QR Codes nunca carregam IDs internos sequenciais; carregam payload assinado com expiração curta (5 min) e `jti` de uso único registrado em `ephemeral_tokens`.

## DT-04: Sem licença open source
Mantido sem arquivo `LICENSE` até definição comercial/jurídica pelo proprietário.

## DP-01: Marca comercial "Seloo"
Escolhida entre 10 opções (Seloo, Carimbê, Volta+, Fidelix, Selado, Recorra, Fiel Club, Passaporte, Marca10, Clientela). Verificação formal no INPI e registro de domínio pendentes.

## DP-02: Restrição comercial da Vercel Hobby
O plano Hobby da Vercel proíbe uso comercial. Para operação comercial paga, planejar migração para Vercel Pro ou alternativa compatível (Cloudflare Workers/OpenNext, Render, VPS).
