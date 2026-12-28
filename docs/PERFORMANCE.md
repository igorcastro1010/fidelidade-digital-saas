# Desempenho • V1.3.3 a V1.3.6

O Windows reportou 8.257.664 KiB de memória física visível e cerca de 1,7 GiB livres na primeira leitura. Havia vários processos Node de fundo. O inventário diverge dos 16 GB informados. Não reproduzimos o erro histórico de falta de memória, nem encerramos processos de outros projetos.

A configuração inicial já serializava arquivos do Vitest e usava um worker do Playwright. Cada reinicialização do PGlite carrega PostgreSQL em WebAssembly. Compilação, TypeScript, Chromium e processos residentes podem disputar memória. É hipótese para o erro anterior.

| Rodada local | Testes | Duração Vitest | Pico agregado de Node |
|---|---:|---:|---:|
| Original | 13 | 43,83 s | 1.924 MiB |
| Normal após regras | 15 | 49,84 s | sem amostra |
| Econômica após regras | 15 | 60,61 s | 1.707 MiB |
| Econômica ampliada | 18 | 71,27 s | sem amostra |

Amostras da soma de WorkingSet64 de todos os processos node a cada 300 ms. Diferença observada de 217 MiB, cerca de 11%. Os processos de fundo, páginas compartilhadas e suítes diferentes impedem atribuição causal. Com os mesmos 15 testes a economia custou cerca de 11 segundos.

- `pnpm dev:low` e `pnpm build:low` limitam heap do processo principal a 1.536 MiB, Rayon a duas threads, Next a uma CPU de build e cache a 16 MiB. Isso não limita o total de RAM.
- `pnpm test:low` usa um worker e compilação básica de WebAssembly. `pnpm verify:low` executa lint, TypeScript, testes e build em sequência. Execute `pnpm test:e2e` em seguida com a porta 3000 livre.
- Na primeira compilação econômica foram observados 41 chunks JS, 1.420.853 bytes somados em disco. Não representam o carregamento de uma rota. A geração de 48 páginas ocorreu com um worker. O caminho dinâmico da base local foi excluído do rastreamento do empacotador. Não empacotar bancos.
- A consulta de clientes restringe prêmios e cartões aos até 50 resultados da busca. Próximos pontos de medição são paginação, relatórios integrais e impacto de logos inline. O Next continua com imagens sem otimização automática. Não há benchmark de carga, memória exclusiva do Next ou garantia de ganho no equipamento de 16 GB.
