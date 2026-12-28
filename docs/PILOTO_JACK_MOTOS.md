# Jack Motos • roteiro de 30 dias

**Estado atual — ensaio local com dados fictícios.** O período começa somente após autorização da loja e aprovação dos itens de [prontidão](PRONTIDAO_PRODUCAO.md). Não há data de início definida.

## Ensaio no computador

1. Use Node 24 e a versão do pnpm indicada no projeto. Na raiz execute `pnpm install --frozen-lockfile`, `pnpm build:low` e `pnpm demo:local`. Abra http://127.0.0.1:3000/demo e escolha o perfil. Encerre com Ctrl+C. Não exponha essa porta à rede.
2. O comando prepara o PGlite exclusivo em `.data/seloo-demo`. As contas são públicas e fictícias. A sessão e os QRs mudam após reiniciar o servidor. Não use dados pessoais. Feche o servidor antes de rodar E2E ou abrir a base com outro processo.
3. Confira a loja com identificação textual, proprietário, gerente, atendente e dois clientes iniciais. O primeiro tem sete selos e benefício intermediário já usado. O segundo tem dez e uma troca de óleo disponível. A carga pode ser repetida e preserva operações anteriores. Para refazer o cenário inicial, use uma cópia limpa do projeto e um banco novo.
4. Em duas sessões separadas, abra a carteira e o balcão. Leia o QR ou use a busca. Confira o histórico antes e depois. A campanha fictícia concede uma troca a cada dez selos, permite dois selos por cartão ao dia e inclui um exemplo de benefício no quinto. As condições comerciais dependem da loja.

## Antes da abertura

- [ ] Proprietário valida nome, contato, fuso America/Fortaleza, regras de elegibilidade, validade, limite diário, produto incluído, disponibilidade de estoque e repetição do ciclo. Usar texto até receber arte oficial.
- [ ] Administrador prepara ambiente independente, restaura cópia de teste, verifica HTTPS, perfis, histórico e tratamento de dados. Nunca executar o seed fictício nesse banco.
- [ ] Proprietário cria a empresa e convida cada funcionário pelo e-mail correto. Testar aceite, revogação e acesso do atendente. Não compartilhar contas. Treinar um responsável por turno.
- [ ] Em Campanhas, criar e conferir a oferta. Pontos e cashback desligados. Gerar Cartaz QR e conferir a URL da loja em outro aparelho antes de imprimir A4 ou A5. O endereço local só funciona no computador. Não imprimir QR pessoal ou de prêmio.
- [ ] Ensaiar com a equipe a adesão, o primeiro selo, recusa de duplicata, resgate e estorno com justificativa. Registrar evidência sem dados de clientes.

## Acompanhamento

| Período | Responsável | Verificação |
|---|---|---|
| Dias 1 a 3 | Gerente | Acompanhar cada primeira operação por turno. Conferir adesão, selo, resgate e novo ciclo quando aplicável. |
| Dias 4 a 7 | Proprietário | Confrontar serviços elegíveis com selos líquidos e investigar divergências. |
| Dias 8 a 21 | Gerente | Revisar semanalmente adesões, retornos, prêmios liberados, resgatados, estornos e incidentes. Testar restauração separada. |
| Dias 22 a 30 | Proprietário | Comparar semanas, custo dos benefícios e reclamações. Registrar decisão de continuar, ajustar ou encerrar. |

Retorno é a fração de clientes com selo em dois ou mais dias distintos entre os clientes com selo no período. Separar resgates de prêmios antigos. Combinar metas com a loja antes do dia 1.

## Interrupção e recuperação

- [ ] Designar custodiante e confirmar diariamente o último backup íntegro, acesso restrito, retenção e criptografia. Proposta inicial de perda máxima de 24 h e recuperação em 4 h sujeita a aprovação e ensaio.
- [ ] Se houver duplicidade, acesso entre lojas ou perda de dados, interromper lançamentos e preservar registros. Bloquear a conta afetada, notificar o responsável e verificar os direitos pendentes.
- [ ] Restaurar em banco separado, sem envios. Conferir contagens, vínculo loja/cliente, saldos, últimos selos, prêmios e logs. Comparar com o fechamento. Reconciliar o intervalo antes da troca, manter a origem intacta e obter autorização de retomada.
- [ ] Ao encerrar, honrar benefícios pendentes, revogar acessos temporários e aplicar a política de retenção. Não apagar movimentações para corrigir erros.
