# Seloo 1.4.2 • recuperação e auditoria UX

## Diagnóstico

O trabalho local tinha 19 commits desde 6d50163, terminando em bfabf7c, e nenhum arquivo de código pendente. O Hub tinha 35 commits até 4b23284. A evidência mais recente do Playwright em 30/12/2026 às 08h23 indicava falha em visual.spec.mjs. O texto do rótulo sr-only da busca excedia a caixa de um pixel nas oito larguras e dois temas. Não havia rolagem horizontal nessa tela. A causa do encerramento do IDE não consta desse registro.

Os quatro relatórios de referência registraram 85,50 no piloto, 86,25 nas quatro personas originais, 87,04 na pública de 24 personas e 87,87 na autenticada. As execuções intermediárias locais identificadas como v142 tinham 96,39 no conjunto de 24 e 98,13 no autenticado. O nome do projeto nos arquivos antigos ainda era 1.4.1. Esses resultados foram preservados.

## Cobertura dos 19 achados autenticados

| IDs na referência local | Gravidade | Correção |
|---|---|---|
| UX-001 | P1 | Rótulo visível e associado à busca de clientes, com foco por clique. |
| UX-002 a 006, 008 e 009 | P2 | Toque no balcão, carteira, simulador, assinatura, configurações, painel e administração. Grade de seis seções no administrador. |
| UX-007 | P2 | Quebra de linha para nomes e atividades em vez de reticências. |
| UX-010 a 018 | P3 | Ordem dos títulos no balcão, carteira, cartão público, simulador, campanhas, equipe, relatórios, assinatura e configurações. |
| UX-019 | P3 | Título principal do administrador. |

A página inicial deixou de sobrepor o cabeçalho às ações dos planos. O cadastro separa as políticas da caixa de aceite. O balcão usa menos espaço na consulta de recompensa. Os textos distinguem teste, cobrança e validade do QR. A carteira oferece controles de compartilhamento e QR de 44 px.

## Repetição e limites

O Hub 0.2.0 executou local-auth com concorrência 1, exclusivamente em http://127.0.0.1:3000 e PGlite descartável. O código do inspetor, a pontuação, as personas, os cenários e os pesos são os de 4b23284. Uma tentativa de 99,03 apresentou retorno ao login em WebKit e foi descartada para comparação. Foram corrigidos o preenchimento antes da inicialização, a consulta indevida de relatórios pelo atendente e os alvos pequenos da carteira.

| Execução no Hub | Inspeções | P1 | P2 | P3 | Nota |
|---|---:|---:|---:|---:|---:|
| seloo-v141-local-auth-6 | 28 | 1 | 8 | 10 | 87,87 |
| seloo-v142-final-auth | 28 | 0 | 0 | 0 | 100,00 |

A execução final confirmou os mesmos perfis, resoluções, temas, navegadores, rotas solicitadas e finais. Não houve erros de página, console ou requisição. A matriz Playwright local passou nas 304 combinações. O teste de administração exercita as seis abas a 320 px e as teclas Home e End. Capturas e relatórios ficam fora do Git em runs/ no Hub. Os testes são emulados. Ainda é necessário conferir aparelhos físicos e tecnologia assistiva com usuários. A nota é específica ao roteiro.

Para repetir, rodar pnpm build:low e node scripts/demo.mjs --disposable no Seloo com a porta 3000 livre. No Hub, rodar pnpm build e node dist/src/cli.js --project seloo --suite local-auth --url http://127.0.0.1:3000 --concurrency 1. Na homologação usar somente os cenários públicos permitidos. Nunca enviar os dados de teste ao Neon.

## Verificação adicional em homologação

No WebKit emulado a primeira implantação exibiu um aviso de atualização na instalação inicial e cobriu links no fim da página. A correção verifica se já havia um service worker ativo antes da instalação e coloca o aviso no fluxo da página. Preservar as capturas intermediárias e repetir as suítes públicas na versão corrigida. O relatório consolidado fica no Hub privado.
