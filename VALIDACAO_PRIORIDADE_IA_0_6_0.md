# Validação da minor 0.6.0

Verificações concluídas em 05/12/2026. Publicação autorizada pelo usuário nessa
data na distribuição `teste/controle-basico-linux`, tag `v0.6.0`. O formulário
simplificado foi publicado separadamente no patch 0.5.3.

| Verificação | Resultado |
| --- | --- |
| Backend completo em banco novo fictício | 148 testes aprovados |
| Casos novos de busca/prioridade | Nove, incluídos nos 148 |
| Navegador: anotações, suporte e IA | 40 cenários aprovados |
| Casos novos de indicação da sugestão | Dois, incluídos nos 40 |
| Backend TypeScript | Aprovado |
| Frontend TypeScript/Vite | Build aprovado |

Os casos de busca verificam revisada relevante acima de rascunho, revisada de
outro assunto sem bloquear sugestão adequada, produto/versão/cliente distintos,
grafia antiga MasterWeb, revisão refletida imediatamente, arquivamento,
ausência de fonte, uso de sintomas, correspondência além dos primeiros cinco
IDs, identificação do produto na pergunta, contradição de produtos, perguntas
curtas sobre a nota aberta, palavras fiscais genéricas e mudança concorrente
entre a leitura inicial e a consulta. O texto de rascunho não é fornecido quando
há revisada relevante e nenhum rascunho é promovido automaticamente.

O navegador verifica o seletor dos três produtos no painel, produto correto no
contexto, aviso e fonte de sugestão não verificada e ausência do aviso numa
resposta com fonte revisada. Cenários em 1440/390 px, sem transbordamento.
Inclui regressão de edição, revisão, importação, histórico, vínculo da anotação
aberta, preservação de conversa, navegação, configuração da IA e ferramentas.
Captura de desktop inspecionada.

Bancos novos `controle_notas_pr1_test_busca060_*`, somente em `127.0.0.1:5433`,
com registros e respostas fictícios. Execução final do backend em banco separado
do navegador; sem reaproveitar as alterações das fixtures. Nenhuma chamada a
provedores reais foi feita; certificados, credenciais e registros usados nos
testes são fictícios. Testes verificam
a seleção e os dados entregues ao modelo; a resposta do provedor real depende
da configuração e da formulação na instalação do usuário.

A busca é textual e tem limites documentados em [CONSULTA_IA_ANOTACOES.md](CONSULTA_IA_ANOTACOES.md).
Sem alteração de schema, migrações, dependências ou backups: permanecem 11
migrações e 17 tabelas. A publicação foi autorizada após a apresentação desta entrega validada.
