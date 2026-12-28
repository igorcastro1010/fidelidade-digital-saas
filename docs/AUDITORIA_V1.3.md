# Auditoria independente do Seloo

Base `c6cecac`, identificada pelo Git como v1.2.5, sincronizada e sem alterações locais. O pacote marcava 0.1.0. Revisão na branch `audit/seloo-v1.3`. A main e o ambiente comercial foram preservados.

## Achados

| Gravidade | Evidência inicial | Correção e limites |
|---|---|---|
| Crítica | Carga de contas de demonstração, inclusive administrador, sem restrição de destino. | Seed restrito ao banco local de demo ou Vitest isolado. Sessões .demo bloqueadas fora dele. Página pública mantém o simulador. Inicialização de planos separada. |
| Alta | Fallback de segredo e cache de sessão após revogação. | HTTPS e segredo obrigatório fora da demo em produção, cache de cookie desativado e revalidação no banco. Ver [sessões do Better Auth](https://better-auth.com/docs/concepts/session-management). |
| Alta | Convite sem conferência de destinatário, token listado e alteração de perfil sem validação em runtime. | Aceite transacional, e-mail conferido, token retirado da lista e validação Zod. Homologar posse do e-mail. |
| Alta | Resgatar bônus fechava o cartão. Estorno cancelava todos os prêmios. PATCH aplicava defaults a campos omitidos. | Nível persistido, estorno limitado ao direito perdido e proteção de meta, título e validade após adesão. Mudança incompatível requer nova campanha. Conferir bônus antigos já resgatados antes de migrar. |
| Alta | Limite diário concorrente e QR consumido fora da transação. | Bloqueios por cartão, transação de uso único, validação do cliente e campanha, fuso da loja e preservação da chave após falha de rede. |
| Alta | Códigos em URLs, IDs legíveis no QR, marketing pré-marcado e anonimização sem revogar sessões. | QR cifrado e assinado, consultas por cabeçalho ou POST, marketing desmarcado e revogação transacional. Gerar QR novo após atualizar. |
| Alta | Simulação liberava plano pago e R2 não gravava objetos. | Simulação paga limitada à demo. Pré-aprovação externa sem concessão automática de plano. PUT R2 simulado em testes. |
| Média | Erros internos enviados ao navegador, cartões de toda a loja carregados numa busca e upload pouco limitado. | Respostas genéricas, filtro pelos 50 clientes da consulta, limites e assinatura do arquivo. Falta decodificação integral e limite de dimensões da imagem. |
| Média | Excesso horizontal em quatro telas a 320 px e botões de plano comprimidos a 1024 px. | Grades, quebras de texto, foco nos diálogos e teclado nas abas. A matriz final passou nos dois temas. |

## Estrutura e manutenção

App Router concentra páginas e handlers. Guardas resolvem sessão, vínculo ativo, perfil e loja. Serviços coordenam operações e Drizzle acessa os dois drivers. PGlite ainda usa conversão explícita de tipo. DDL manual e esquema TypeScript exigem revisão conjunta. Separar migração da inicialização por requisição e restringir o papel do banco antes da produção.

Persistem duplicações de seleção de contexto e tratamento de carregamento. Operação, carteira e campanhas concentram busca, estado e apresentação. Não se justificou remover módulos comerciais. O Vitest informa que o plugin de caminhos pode migrar para resolução nativa. A instalação reportou avisos transitivos e de peer dependencies. Não houve atualização indiscriminada.

A inspeção do índice e histórico por nomes identificou somente .env.example entre os padrões de arquivos de ambiente, chaves e dumps pesquisados. Dados, Vault, grafo e capturas ficam locais. Identidades de teste são públicas. Essa revisão não certifica todo o histórico contra vazamentos.

## Verificação

Node 24, pnpm do projeto, `pnpm install --frozen-lockfile`, Chromium do Playwright e porta 3000 livre. Rodar `pnpm verify:low` e depois `pnpm test:e2e`. Não abrir duas instâncias sobre uma mesma base PGlite.

A [CI do código](https://github.com/igorcastro1010/fidelidade-digital-saas/actions/runs/52357517062) inclui lint, TypeScript, 18 testes Vitest, PostgreSQL 16 descartável, build, migração, seed e seis testes E2E. O teste PostgreSQL repete o DDL e a chave de emissão, disputa o fechamento entre seis operações e depois o resgate entre seis tentativas. Exige um prêmio e um novo ciclo ativo.

O Chromium testa 19 estados em 320, 360, 375, 390, 430, 768, 1024 e 1440 px nos temas claro e escuro. Foram verificadas capturas selecionadas manualmente. A matriz mede excesso horizontal e recorte em controles e títulos. Axe cobre a landing. Não houve certificação WCAG integral nem leitura manual de cada combinação. As evidências locais são test-results/visual/matrix.json e os PNGs das pastas visual e screenshots.

Carteira e painel persistem dados. O simulador e faturamento de demonstração são fictícios. Ver [integrações](INTEGRACOES.md), [medições](PERFORMANCE.md), [liberação](PRONTIDAO_PRODUCAO.md), [roteiro de 30 dias](PILOTO_JACK_MOTOS.md) e [guia](GUIA_FUNCIONARIO.md).
