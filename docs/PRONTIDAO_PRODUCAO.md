# Critérios de liberação

**Homologação pessoal.** Acesso HTTPS em projeto isolado com dados sintéticos. Sem autorização para piloto comercial.

- [x] Validar credenciais separadas, HTTPS, cookies Secure e HttpOnly, persistência e isolamento entre empresas após redeploy. Ver [evidências](DEPLOY.md).
- [x] Exercitar Chromium, manifesto, instalação do service worker, cache restrito, recarga da carteira e QR assinado via API.
- [ ] Android Chrome e iPhone Safari em aparelho físico. Adicionar à tela inicial, abrir em modo independente, testar câmera e permissões, alternar rede, atualizar versão, reabrir sessão e validar logout sem conteúdo privado offline.

## Para piloto controlado

- [x] Exercitar perfis, transações, QR, histórico, recuperação local e build.
- [x] Repetir migração em PostgreSQL descartável e testar concorrência.
- [ ] Confirmar responsáveis, oferta, direitos adquiridos, data e critérios de encerramento. Obter logo oficial ou aprovar identificação textual.
- [x] Preparar ambiente HTTPS e PostgreSQL dedicado sem contas de demo. Definir segredos exclusivos, origens, cookies e rotação. Revisar os scripts antes de rodar `pnpm db:migrate` e `pnpm db:plans`. Nunca executar o seed de demonstração nessa base.
- [ ] Validar backup e restauração cronometrada em outra base. Testar migração da versão anterior, criação do proprietário e revogação de funcionário.
- [ ] Confirmar posse de e-mail, domínio remetente e recuperação de senha com contas internas. Verificar retenção de logs.
- [ ] Revisar termos, privacidade, retenção e exclusão com responsável jurídico. Definir suporte e resposta a incidentes.
- [ ] Testar cartaz impresso, câmera, atualização PWA, internet instável, contraste da paleta da loja e acessibilidade com tecnologia assistiva em aparelhos reais.
- [ ] Treinar equipe. Manter apenas selos, sem cobrança ou push. Exigir aprovação formal antes de iniciar.

## Para produção comercial

- [ ] Concluir 30 dias e reconciliar benefícios. Revisar os indicadores com a loja.
- [ ] Medir carga, paginação, pool, limites de plano e custos. Configurar alertas, limitação distribuída, retenção de auditoria e reversão de migração.
- [ ] Homologar armazenamento e ciclo de pagamento, incluindo confirmação autoritativa do provedor, cancelamento e reembolso.
- [ ] Manter módulos opcionais desligados até validar entrega e consentimento, expiração de créditos, vínculo do estorno com a origem e conciliação de saldos.
- [ ] Confirmar marca, domínio, contrato, orçamento e autorização de publicação.

Interromper lançamentos diante de acesso indevido ou divergência de benefícios. Preservar evidências e seguir o [procedimento de recuperação](PILOTO_JACK_MOTOS.md).
