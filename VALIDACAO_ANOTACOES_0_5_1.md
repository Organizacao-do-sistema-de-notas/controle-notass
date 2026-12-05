# Validação do patch 0.5.1

Em 05/12/2026, o usuário pediu Excluir ao lado de Nova anotação, histórico por
ícone, Editar à direita e os dados técnicos ocultos na leitura.

- Build TypeScript/Vite aprovado.
- 33 cenários do navegador aprovados: edição, histórico, importação, exclusão,
  leitura, seleção, navegação do suporte, ferramentas e painel de IA.
- Dois casos verificam especificamente o layout em 1440/390 px, a identificação
  do ícone, informações recolhidas/expandidas e a exclusão da seleção carregada.
  O botão fica desabilitado antes de selecionar, durante a busca de outra nota e
  depois de alterar o filtro; cancelar conserva ambas as notas. Os dois casos
  foram conferidos novamente após ajustar a quebra do cabeçalho no celular.
- Teste existente do backend sobre as fontes da IA aprovado: conteúdo revisado
  e compatível é incluído; rascunho e outra versão ficam fora. Transporte
  fictício, sem chamadas a serviços externos.
- Capturas de computador/celular inspecionadas; sem transbordamento horizontal.

A consulta da IA permanece igual: o sistema informado em Contexto técnico ativa
a seleção de até cinco anotações revisadas compatíveis. A versão e o cliente
restringem o contexto quando fornecidos; sem versão, somente notas declaradas
independentes de versão são retornadas. Ainda não há busca automática de todas
as notas pelo texto da pergunta. As anotações mostradas como Rascunho pelo usuário
precisam ser revisadas antes de participar dessa consulta.

Os testes usaram somente dados fictícios em banco novo
`controle_notas_pr1_test_notas051_*`, em `127.0.0.1:5433`. Nenhum certificado,
credencial ou anotação real foi usado. Sem alteração de schema, migrações,
dependências, contratos do backend ou comportamento da IA. Permanecem 11 migrações
e 17 tabelas. Logs e capturas ficam fora do Git.

Publicação segue a autorização permanente para patches, na distribuição
`teste/controle-basico-linux`, tag `v0.5.1`.
