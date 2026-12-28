# PROJETO — Seloo (`fidelidade-digital-saas`)

## Visão geral
O **Seloo** é uma plataforma SaaS multiempresa (multi-tenant) de fidelidade digital voltada para pequenos e médios negócios locais no Brasil: oficinas, barbearias, restaurantes, cafeterias, pizzarias, lava-jatos, salões de beleza, pet shops e lojas.

- **Nome comercial selecionado:** Seloo (pendente verificação formal no INPI e disponibilidade de domínio `.com.br`)
- **Outras opções analisadas:** Carimbê, Volta+, Fidelix, Selado, Recorra, Fiel Club, Passaporte, Marca10, Clientela
- **Estabelecimento piloto (conceitual/fictício):** Jack Motos (fuso `America/Fortaleza`). Campanha exemplo: *Fidelidade Jack Motos* — 10 trocas de óleo = 1 troca de óleo grátis.
- **Idioma e moeda:** Português brasileiro (`pt-BR`), Real (`BRL`).

## Perfis de acesso
- **Super Administrador:** visão global, empresas, planos, assinaturas, bloqueios, métricas e auditoria.
- **Proprietário (`owner`):** dashboard, identidade visual, campanhas, equipe, clientes, selos, resgates, relatórios e assinatura.
- **Gerente (`manager`):** clientes, selos, resgates, estornos com justificativa e relatórios.
- **Funcionário (`staff`):** busca de clientes, leitura de QR Code, registro de selos e validação de resgates.
- **Cliente:** cadastro simples, carteira multi-estabelecimento, QR Code pessoal, progresso, recompensas, histórico e direitos LGPD.

## Fórmulas de relatórios (transparentes)
- **Total de clientes:** contagem de registros em `customers` do tenant.
- **Novos clientes no período:** `customers.createdAt >= inícioDoPeríodo`.
- **Clientes ativos no período:** clientes distintos com pelo menos 1 selo válido (`reversedAt IS NULL`) ou 1 resgate no período.
- **Clientes inativos:** `totalClientes - clientesAtivos`.
- **Frequência média de retorno:** `selosVálidosNoPeríodo / clientesAtivos` (retorna `null` quando não há clientes ativos).
- **Taxa de retenção (%):** `(clientesCom2OuMaisSelosNoPeríodo / clientesAtivos) * 100` (retorna `null` quando não há clientes ativos).
- **Receita recorrente (Super Admin):** soma de `plans.priceMonthlyCents` apenas de `subscriptions` com `status = 'active'` e preço > 0.
