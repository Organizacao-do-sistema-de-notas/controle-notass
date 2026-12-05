# Validação do patch 0.5.2

Em 05/12/2026, o usuário mostrou uma resposta genérica da IA enquanto a anotação
com o procedimento completo estava aberta. A integração enviava somente a tela
atual; a fonte dependia de sistema/versão manuais e excluía todos os rascunhos.
A nota aberta não era encaminhada ao backend como contexto da pergunta.

O patch corrige essa ligação: ID e revisão da leitura são fornecidos à próxima
pergunta. O backend busca o registro e envia descrição, etapas, erro e solução
inteiros. O painel identifica a nota, e a resposta registra a referência e estado.
Rascunhos explicitamente abertos são referências de leitura com aviso, mantendo
seu estado e ficando fora da consulta geral revisada. A instrução pede usar o
procedimento fornecido e preservar detalhes, com fontes atuais prevalecendo sobre
respostas anteriores sem fonte. SQL/HTML dos documentos continuam dados inertes.

| Verificação | Resultado |
| --- | --- |
| Backend completo em banco novo fictício | 136 testes aprovados |
| Casos novos do contexto da nota | 7, incluídos nos 136; repetidos após ajuste final da instrução |
| Navegador: anotações, suporte, navegação e IA | 36 cenários aprovados |
| Casos novos no navegador | 3, incluídos nos 36 |
| Backend TypeScript | Aprovado |
| Frontend TypeScript/Vite | Build aprovado |

O backend prova que o adaptador recebe o texto inteiro, incluindo o fim de uma
descrição com mais de 6 mil caracteres, solução com mais de 4 mil e etapas após
a décima. Confere aviso/estado de rascunho e primeira revisão intacta; seleção
correta, conteúdo recém-editado, revisão obsoleta, arquivamento, ausência,
cliente excluído, contexto de outro sistema/versão/cliente, campos falsos,
referência parcial e anotação fora da tela. Conserva a consulta geral restrita
às revisadas compatíveis. A conversão Excel ocorre uma vez, só na leitura.

O navegador confere envio da referência sem copiar o conteúdo no cliente,
fonte e aviso de rascunho, atualização da revisão após salvar, preservação de
conversa/rascunho e retirada do contexto ativo ao mudar de área. Na troca de
notas, o envio aguarda carregar o novo registro e não reutiliza a seleção antiga.
Casos em 1440/390 px, sem transbordamento; captura de desktop inspecionada.

Os testes usam apenas dados fictícios em `controle_notas_pr1_test_notas052_*`,
em `127.0.0.1:5433`. Modelos e transportes foram simulados; não houve chamada ao
Gemini/OpenAI/Claude nem envio de anotações reais no desenvolvimento. A verificação
comprova o conteúdo fornecido ao modelo; a resposta do Gemini na instalação do
usuário pode ser conferida após atualizar e enviar uma nova pergunta com a nota
aberta. O texto das notas não executa consultas ou alterações no banco.

Sem novas dependências ou migrações: permanecem 11 migrações e 17 tabelas. A
referência e fontes usam campos opcionais no JSON da conversa, preservando as
conversas anteriores. Credenciais e modelos explícitos não são alterados.
Publicação na distribuição `teste/controle-basico-linux`, tag `v0.5.2`, pela
política de patches. A busca global pelo texto da pergunta continua fora do patch.
