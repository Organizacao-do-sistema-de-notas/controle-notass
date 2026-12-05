# Validação da minor 0.5.0

Verificações concluídas em 05/12/2026. O usuário autorizou a publicação da minor
nessa data na distribuição `teste/controle-basico-linux`, tag `v0.5.0`.

| Verificação | Resultado |
| --- | --- |
| Backend completo, banco fictício novo | 129 testes aprovados |
| Novos casos de lote de textos | 7, incluídos nos 129 |
| Navegador completo, Chromium | 117 cenários aprovados |
| Novos casos de edição/importação/histórico | 9, incluídos nos 117 |
| Backend TypeScript | Aprovado |
| Frontend TypeScript/Vite | Build aprovado |
| Pacote privado | Três textos conferidos contra os originais, formato e limites válidos |
| Alternativa PowerShell | JSON recriado byte a byte, repetição aceita e arquivo diferente preservado |
| Git | Sem erros de whitespace; conteúdo real fora do repositório |

O backend valida prévia sem escrita, criação de duas notas e atualização de outra
mantendo ID/contexto, primeira revisão e autor; reexecução, normalização e
concorrência sem duplicação; preservação de edições posteriores e arquivos;
compatibilidade com o importador anterior; destino ausente/ambíguo/arquivado,
dois itens para o mesmo destino, prévia antiga, campos proibidos, limites e hash
inválidos; rollback integral após falha simulada no histórico.

O navegador verifica criação, revisão e consulta contextual em 1440/390 px,
rodapé de salvar visível ao rolar, formulário sem transbordamento, histórico
original e paginação, recuperação de falha, proteção do rascunho e conflito de
outro computador. Verifica também conservação dos bytes Excel em gravação sem
mudança, exemplos literais e etapas antigas com várias linhas; importação
TXT Windows-1252/JSON com destino escolhido, prévia de duas criações e uma
atualização, repetição, conflito e HTML/SQL exibidos como texto; exclusão central
com Cancelar e arquivamento sem perda de revisões. As demais telas passaram pela
suíte de regressão completa.

Os testes usam somente registros e arquivos fictícios em
`controle_notas_pr1_test_notas050_*`, escutando em `127.0.0.1:5433`. O backend
final usou um banco novo separado da execução anterior do navegador, cujos
cenários alteram os cadastros prioritários da fixture. Nenhum banco foi limpo
para reaproveitar a execução. Permanecem 11 migrações e 17 tabelas, sem mudanças
no schema, dependências, backups, volume ou configuração privada.

Comandos usados: `npm test --prefix backend`, TypeScript com
`backend/node_modules/.bin/tsc --noEmit -p backend/tsconfig.json`,
`npm run build --prefix frontend` e `npx playwright test` em `frontend`, com
DATABASE_URL exclusivo de teste e Chromium local. Logs detalhados ficam fora do Git.

Os três TXT reais foram comparados e validados somente offline; não foram
executados nem carregados em banco de teste. O lote privado contém dois novos
rascunhos e atualização do manifesto parcial pelo completo, identificado pela
origem e referência da planilha anterior. A aplicação no Windows fica para depois
da publicação e atualização local. O teste real de baixar XML permanece adiado
pelo usuário; nenhum certificado, chave de API ou consulta fiscal real foi usado.
