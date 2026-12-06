# Consulta das anotações pela IA — 0.6.2

Descreva o problema no assistente, de qualquer tela. Por exemplo:
“deu um erro no sistema, escrito duplicidade de NF-e, o que posso fazer?”.
O backend pesquisa as anotações no PostgreSQL antes de enviar a pergunta e as
fontes ao provedor. Não é necessário abrir uma anotação nem escolher produto.

A opção inicial é **Todos os sistemas (busca automática)**. O produto selecionado,
um único produto mencionado na pergunta ou o sistema da anotação aberta podem
refinar a busca. Master Blue, Master Web e MasterNew são produtos distintos.
Grafias antigas como MasterWeb continuam reconhecidas.

## Fontes e prioridade

1. Procura orientações revisadas pertinentes ao assunto e contexto.
2. Havendo uma revisada adequada, usa essa base, sem enviar o texto concorrente
   de rascunhos. Revisadas de outro assunto não impedem buscar um rascunho.
3. Na falta de orientação revisada pertinente, fornece rascunhos como sugestões
   ou hipóteses a verificar. O painel identifica esse estado explicitamente.
4. Sem correspondência, pede detalhes do erro, sintomas ou produto para refinar
   a pesquisa, sem exigir abrir uma nota nem inventar um procedimento fiscal.

Notas antigas sem sistema cadastrado participam da pesquisa, inclusive quando
há um produto escolhido, e são identificadas como **Sistema não informado**.
A IA recebe a instrução de confirmar a aplicação ao produto, sem atribuir uma
classificação que não existe. Não há migração ou alteração automática dos textos.

Sem filtro de produto, fontes podem pertencer a sistemas diferentes. A instrução
pede identificar o produto de cada fonte e, se os procedimentos diferirem, pedir
qual o usuário utiliza antes de recomendar um deles. Com produto informado,
notas classificadas em outros produtos ficam de fora.

As fontes mostram título, número, revisão, estado e sistema. A fonte prioritária
pode ser outra nota revisada sobre o mesmo assunto da anotação aberta. Ler ou usar
rascunho não o promove a revisado. Alterações salvas entram na próxima busca.
A conversa e a resposta são conservadas ao trocar de tela.

## Contexto e limites

- Cliente e versão, quando informados, delimitam as fontes. Sem cliente, a busca
  usa notas gerais; com cliente válido, inclui suas notas específicas. Não usa
  notas de outros clientes, arquivadas ou vinculadas a clientes excluídos.
- Sem versão, usa notas sem versão ou declaradas independentes dela; com versão,
  inclui as compatíveis. O contexto técnico não pode contradizer a nota aberta.
- O backend confere disponibilidade e revisão da nota aberta novamente dentro
  da consulta. Referências obsoletas geram aviso antes de chamar o provedor.
- Perguntas curtas sobre uma nota aberta podem usar o assunto dela. Sem assunto
  identificável ou nota de contexto, o assistente pede mais detalhes.
- Busca textual normalizada por até 12 termos, considerando título,
  erro/sintomas, descrição e conteúdo legado. Reconhece grafias de
  NF-e/NFC-e/CT-e/MDF-e, dá maior peso a título e erro e reduz palavras genéricas.
- Consulta até 100 candidatos recentes por estado que correspondam aos termos,
  ordena por pertinência e envia até cinco documentos inteiros. Fontes adicionais
  respeitam 150 mil caracteres; a primeira é mantida inteira.
- A seleção textual não é uma busca semântica e pode não reconhecer todos os
  sinônimos. Nenhum procedimento é garantido só pela presença de palavra fiscal.
- Não há embeddings ou chamadas extras ao provedor: a seleção ocorre antes da
  única chamada da pergunta. A IA recebe fontes de referência; não consulta ou
  altera tabelas livremente, não executa SQL nem comandos contidos nas notas.
- Contratos explícitos de sistemas legados diferentes dos três produtos mantêm
  a consulta contextual anterior. Sem filtro, a busca automática também considera
  notas gerais desses sistemas quando compatíveis.

Publicação do patch pela política de [AGENTS.md](AGENTS.md). Sem dependências ou
migrações novas. Atualizadores habituais preservam dados e configuração.
[Validação direcionada](VALIDACAO_BUSCA_AUTOMATICA_IA_0_6_2.md).
