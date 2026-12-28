# Obsidian — Memória Persistente Privada

O Vault **`Fidelidade Digital SaaS`** fica **fora** do repositório público (ex.: diretório irmão `../Fidelidade Digital SaaS/`) para preservar privacidade e evitar vazamento de notas estratégicas ou caminhos locais.

## Configuração local
Execute `pnpm knowledge:init` para criar `.knowledge.local.json` (ignorado pelo Git) com o campo `vaultPath`.
Também é possível definir a variável de ambiente `OBSIDIAN_VAULT_PATH`.

## Sincronização segura
`pnpm knowledge:sync` atualiza **apenas** blocos delimitados por:
```markdown
<!-- AUTO:START nome-do-bloco -->
...
<!-- AUTO:END nome-do-bloco -->
```
Todo conteúdo manual fora desses blocos é integralmente preservado. Se o Vault não existir no ambiente (ex.: CI), o comando encerra sem erro.
