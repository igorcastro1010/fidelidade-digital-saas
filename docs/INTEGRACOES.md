# Integrações • V1.3.5

| Componente | Classificação | Evidência e limites |
|---|---|---|
| PGlite | Funcional e validada | Migração, carga idempotente e leitura pelo servidor em processos separados. Vitest em memória. |
| PostgreSQL | Funcional e validada | Serviço temporário PostgreSQL 16 no Actions com DDL aplicado duas vezes e conexões concorrentes. |
| Neon | Implementada aguardando credenciais | Driver pg com TLS. Validar DATABASE_URL, pool, restauração e migração em projeto descartável. |
| Better Auth | Funcional e validada localmente | Cadastro, sessões, perfis, logout, troca de senha e recusa de reutilização do link. Configurar BETTER_AUTH_URL, NEXT_PUBLIC_APP_URL, BETTER_AUTH_SECRET e QR_TOKEN_SECRET independentes em HTTPS. |
| Resend | Implementada aguardando credenciais | Recuperação validada via caixa local. Sem entrega externa. Configurar RESEND_API_KEY e EMAIL_FROM com domínio verificado. Produção falha sem salvar links na caixa de testes. |
| Cloudflare R2 | Implementada aguardando credenciais | PUT assinado e erro HTTP em transporte simulado. Configurar R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME e R2_PUBLIC_URL HTTPS. Testar leitura após reinício. A demo grava data URL no banco. |
| Mercado Pago Sandbox | Parcialmente implementada | Pré-aprovação protegida por MERCADOPAGO_SANDBOX e MERCADOPAGO_ACCESS_TOKEN de teste. Webhook com MERCADOPAGO_WEBHOOK_SECRET. Assinatura e deduplicação com eventos sintéticos. Faltam reconciliação com o provedor, renovação e cancelamento remotos. |
| Assinaturas da demo | Simulada | Registros locais não representam receita. Nenhuma cobrança realizada. |
| Web Push VAPID | Parcialmente implementada | Inscrição, autorização e processamento em lote implementados. Deduplicação, consentimento e worker testados com transporte falso. Sem envio real. |
| PWA e Service Worker | Funcional e validada no Chromium | Manifesto, resposta do script, guia e página offline. Não certifica instalação em iOS nem desconexão real. |
| GitHub Actions | Funcional e validada | [Execução do código](https://github.com/igorcastro1010/fidelidade-digital-saas/actions/runs/52357517062). |
| Graphify | Funcional e validada | CLI e grafo AST locais. |
| Obsidian | Funcional e validada | Vault existente, oito blocos com marcadores. O contador anterior media somente arquivos modificados. |

## Web Push

O worker `pnpm push:process` trata até 25 registros por execução. O envio fica bloqueado em testes e demo. Requer VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT e autorização explícita por SELOO_PUSH_SEND. A chave privada permanece no servidor. A inscrição global da carteira atende avisos transacionais do próprio usuário. O worker revalida consentimento ativo e limita provedores a FCM, Mozilla e Apple.

Não ativar no piloto inicial. Homologar com aparelhos internos e banco separado. Ainda faltam agendador, tratamento de registros interrompidos, retentativas controladas e geração de avisos promocionais. Registro em fila não comprova entrega.

## Orçamento indicativo

Ensaio local com custo incremental de serviços de R$ 0. Para 30 dias online, um cenário usa [Vercel Pro](https://vercel.com/pricing) a partir de US$ 20/mês, mais impostos, domínio, excedentes e eventuais backups. Supõe consumo dentro das franquias de [Neon](https://neon.com/pricing), [Resend](https://resend.com/pricing) e [R2](https://developers.cloudflare.com/r2/pricing/). Confirmar condições comerciais e retenção antes da decisão. Sem tarifas de pagamentos ou mão de obra nessa estimativa. Nenhum serviço contratado.
