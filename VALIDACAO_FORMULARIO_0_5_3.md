# Validação do patch 0.5.3

Em 05/12/2026: 139 testes do backend, 27 cenários do navegador e verificações
TypeScript/build Vite aprovados. Banco novo fictício `controle_notas_pr1_test_form053_*`
em `127.0.0.1:5433`, transportes de IA simulados, sem dados reais.

O formulário remove Etapas, Solução separada, Versão aplicável e a caixa de
independência de versão. A descrição passa a concentrar o procedimento e o campo
de erro aceita sintomas. O sistema é obrigatório, com Master Blue, Master Web e
MasterNew. Novos registros se aplicam ao produto, sem exigir uma versão.

A edição reúne descrição, etapas e solução legadas e limpa os campos redundantes
somente ao salvar, mantendo a versão anterior no histórico. Solução idêntica à
descrição não é repetida. Não há migração em massa; conteúdo acima de 50 mil
caracteres exige ajuste no formulário e nunca é truncado silenciosamente.

A consulta reconhece grafias antigas sem mesclar Master Web e MasterNew. A
validação não modifica silenciosamente arquivos de importação ou metadados
legados. Não há migrações ou dependências novas; continuam 11 migrações e 17 tabelas.
A revisão dos três produtos aceita descrição como solução, exigindo erro/sintomas
para o tipo Erro e solução. Outros contratos legados permanecem compatíveis.

Os cenários incluem desktop/celular, edição concorrente, histórico, importação,
preservação de textos Excel, fonte da IA e revisão sem versão. Captura do
formulário inspecionada. Dois dados de fixture que combinavam versão explícita e
independência de versão foram corrigidos antes da execução final.

Publicação pela autorização permanente para patches. A consulta automática com
prioridade entre revisadas e rascunhos fica na minor 0.6.0, separada desta entrega.
