# Seloo • homologação pessoal

[Aplicação](https://seloo-homologacao.vercel.app) · [Projeto Vercel](https://vercel.com/igorcastro1010-8396s-projects/seloo) · [Prontidão](PRONTIDAO_PRODUCAO.md)

O ambiente Production do projeto seloo serve exclusivamente a homologação pessoal sem finalidade comercial. O Hobby exige esse limite. A demonstração seloo-v136-demo é independente. Não reutilizar credenciais, banco, arquivos ou aliases entre os projetos.

## Configuração

- Next.js em Node 24, pnpm do packageManager, lock congelado, função gru1 e origem HTTPS canônica. Acompanhar main. Validar o SHA e o alias após cada implantação. Previews ficam sem credenciais e sem API persistente.
- Na Vercel, somente em Production, proteger DATABASE_URL, BETTER_AUTH_SECRET e QR_TOKEN_SECRET como Secret. Gerar os dois últimos separadamente com 48 bytes aleatórios cada. BETTER_AUTH_URL e NEXT_PUBLIC_APP_URL devem ser a mesma origem HTTPS sem barra final. SELOO_DEMO e SELOO_PUSH_SEND ficam em 0.
- Não definir PGLITE_DATA_DIR, credenciais de operação, VITEST, seed ou integrações opcionais. Ver .env.example para Resend, R2, Mercado Pago Sandbox, VAPID e reservas de nomes para Wallet. Nenhum envio, cobrança ou carteira externa foi ativado.
- Desenvolvimento sem DATABASE_URL usa PGlite. Para demo local, pnpm build:low e pnpm demo:local. Playwright cria uma base nova por execução.

## Neon existente

PostgreSQL 16, São Paulo, projeto seloo-homologacao, banco seloo_homologacao. Usar o endpoint com -pooler para seloo_app. O driver pg valida o certificado, limita cada instância a três conexões, aguarda até dez segundos e descarta ociosas após cinco. O pool substitui conexões encerradas. Repetir consultas em outra conexão sem reenviar gravações automaticamente.

1. Revisar snapshot e plano de recuperação. Em processo isolado sem DATABASE_URL, usar SELOO_HOMOLOG_DATABASE_URL com o acesso restrito e rodar pnpm db:check:neon. Confere em duas transações somente leitura 24 tabelas, 28 índices nomeados, 40 FKs validadas, planos, papel e ausência de contas .demo.
2. scripts/neon-runtime.sql registra a preparação única já aplicada. Não repetir. O papel LOGIN recebe senha aleatória separadamente por canal protegido. Para rodar a credencial, atualizar o segredo na Vercel, reimplantar, conferir conexão e invalidar materiais locais antigos.
3. Só para mudança de esquema aprovada, revisar src/db/migrate-sql.ts e usar SELOO_MIGRATION_DATABASE_URL direta, sem -pooler, em terminal administrativo separado, nunca na Vercel. Rodar pnpm db:migrate e, somente para planos faltantes, pnpm db:plans. Remover a variável ao terminar. Não usar db:seed. Não executar testes de CI ou Playwright contra o Neon.
4. Em falha, interromper gravações, revisar logs sem parâmetros e considerar voltar ao deployment compatível anterior. Reverter a aplicação não restaura dados. Ensaiar restauração separadamente antes de qualquer piloto.

## Primeiro acesso

Cadastrar a conta comum em /cadastro com senha inédita, sob controle do titular. O cadastro público não concede privilégios. Sem Resend, o operador precisa confirmar por canal independente o controle do e-mail e conferir o ID com o titular. Verificar a sessão e a conta antes de marcar somente o registro correspondente com email_verified=true no console administrativo. Não marcar contas sintéticas nem confiar apenas no endereço digitado.

Com o acesso direto acima, definir SELOO_ADMIN_ID e SELOO_ADMIN_EMAIL da conta verificada e executar pnpm db:first-admin fora da Vercel. O comando exige ID e e-mail correspondentes, bloqueia concorrência, recusa um segundo administrador, encerra sessões e grava auditoria. Limpar as variáveis, entrar novamente e acessar /admin. Nenhum administrador é criado automaticamente.

Para ensaio da Jack Motos usar o registro HML, sem dados reais. Antes de abrir estabelecimento real, confirmar responsável, plano compatível e autorização específica. Usar conta de proprietário distinta do administrador e o fluxo /onboarding.

## Evidência reproduzível

scripts/check-persistence.mjs acessa apenas o domínio acima. Injetar SELOO_PROBE_ID (identificador alfanumérico de 8 a 16 caracteres) e SELOO_PROBE_PASSWORD (material aleatório privado com pelo menos 48 caracteres). Executar node scripts/check-persistence.mjs --create uma vez por conjunto autorizado. Após novo deployment READY, conferir alias e executar sem --create. A releitura cria e encerra sessões, sem novo selo. Confirmar os mesmos IDs no Neon por consulta restrita ao marcador. Não imprimir cookies, senhas ou QR.

A série seloo141a validou três contas @example.test, duas empresas HML, uma campanha, um cliente, um cartão, um selo por QR e histórico. Deployments 7QLbdhdoJEfqrNkVXgps6VaTnSza e 3j8dwKGa3sCv527pFFdkwVn7boF6. O segundo repetiu a leitura por HTTPS e a conferência SQL manteve os mesmos IDs. Sem importação de demo ou uso de clientes reais.
