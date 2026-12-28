# Guia de Deploy e Infraestrutura — Seloo

## Desenvolvimento local (R$ 0,00)
Não requer contas externas. Usa PGlite (`.data/pglite`), caixa de e-mail local e sandbox simulado.

## Produção (checklist)
1. **Banco Neon PostgreSQL:** criar projeto free tier (100 CU-h/mês, scale-to-zero), copiar `DATABASE_URL`, rodar `pnpm db:migrate` e `pnpm db:seed` (com `SEED_DEMO_PASSWORD` forte).
2. **Hospedagem:** atenção — o plano **Vercel Hobby proíbe uso comercial**. Para comercializar, utilize **Vercel Pro** ou alternativa compatível (Cloudflare Workers via OpenNext, Render, VPS com Node 24).
3. **Variáveis obrigatórias:**
   - `NEXT_PUBLIC_APP_URL`
   - `DATABASE_URL`
   - `BETTER_AUTH_SECRET` (>= 32 chars aleatórios)
   - `BETTER_AUTH_URL`
   - `QR_TOKEN_SECRET` (>= 32 chars aleatórios)
4. **Integrações opcionais:**
   - `RESEND_API_KEY` + `EMAIL_FROM` (e-mails transacionais reais)
   - `R2_*` (logos no Cloudflare R2)
   - `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_WEBHOOK_SECRET`, `MERCADOPAGO_SANDBOX` (manter `true` até homologação completa)
5. **Backups:** configurar snapshots/branches no Neon PostgreSQL antes de operar clientes reais.
