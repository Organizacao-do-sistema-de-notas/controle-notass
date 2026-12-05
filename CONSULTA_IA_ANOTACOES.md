# Consulta e prioridade das anotações — minor 0.6.0

Implementação em `minor/0-6-0-prioridade-anotacoes-ia`. Publicação autorizada pelo
usuário em 05/12/2026 na distribuição `teste/controle-basico-linux`, tag `v0.6.0`.
O formulário simplificado foi publicado separadamente no patch 0.5.3.

## Cadastro

Escolha Master Blue (instalado no computador), Master Web (web antigo ainda em
uso) ou MasterNew (web atual). Cada anotação pertence ao produto selecionado.
A Descrição / solução contém o procedimento completo. Erro apresentado ou
sintomas pode descrever a mensagem da tela ou o comportamento observado.
As versões anteriores dos registros são preservadas. Grafias antigas como
MasterBlue e MasterWeb são reconhecidas; Master Web e MasterNew são distintos.
Notas antigas sem produto declarado não recebem uma classificação automática.
Abra e escolha o produto adequado para que participem da busca por sistema.

## Consulta

Na IA, selecione **Sistema das anotações**, abra uma anotação já classificada ou
mencione explicitamente um único produto na pergunta. A busca usa o assunto da
pergunta, considerando título, erro/sintomas, descrição e conteúdo legado.

1. Procura orientações revisadas relevantes dentro do produto e contexto.
2. Havendo uma orientação revisada adequada, usa essa base.
3. Quando falta uma revisada adequada, procura rascunhos relevantes e os fornece
   como sugestões ou hipóteses a verificar, com aviso na instrução ao modelo.
4. O painel mostra **Sugestão a verificar: fonte ainda não revisada** e identifica
   o rascunho nas fontes. Uma revisada de outro assunto não impede esse fallback.
5. Sem conteúdo compatível, orienta pedir mais detalhes; não inventa procedimento.

A fonte prioritária pode ser outra nota revisada sobre o mesmo assunto da nota
aberta. As fontes da resposta mostram a referência e revisão fornecidas. Ler ou
usar um rascunho não o promove a revisado. A aprovação do texto continua manual.
Perguntas curtas como “E agora?” ou “Resuma a anotação aberta” usam o assunto da
nota selecionada. O histórico de conversa é conservado ao navegar.

Produto, cliente e versão conhecida continuam delimitando a busca. Orientações
geralmente aplicáveis podem aparecer junto às específicas do cliente informado;
notas de outros clientes, produtos, versões incompatíveis, arquivos e clientes
excluídos não entram. O sistema da pergunta e o contexto técnico não podem se
contradizer. Não há escolha silenciosa entre Master Web e MasterNew.

## Escopo técnico

- Não há busca por embeddings ou chamadas extras ao provedor. A seleção é feita
  no PostgreSQL e no backend antes da única chamada da pergunta ao modelo.
- Busca textual normalizada por até 12 termos, com equivalência de grafias de
  NF-e/NFC-e/CT-e/MDF-e. Dá maior peso a título e erro/sintomas e reduz o peso de
  palavras fiscais genéricas quando há termos mais específicos.
- Consulta até 100 candidatos recentes por estado que correspondam aos termos,
  ordena por pertinência e envia até cinco fontes. Uma revisada precisa ter
  correspondência com o assunto, não apenas compartilhar o produto.
- Envia documentos inteiros, sem cortar etapas. Fontes adicionais são limitadas
  pelo total de 150 mil caracteres; a primeira fonte é mantida inteira.
- A seleção textual não garante equivalência semântica de toda formulação. Diante
  de pergunta vaga, a resposta deve pedir contexto ou detalhes adicionais.
- O backend confere novamente a revisão e disponibilidade da nota aberta dentro
  da consulta, evitando reintroduzir registro alterado após a leitura inicial.
- Contratos legados de outros sistemas continuam com a consulta contextual
  anterior; não há migração em massa ou alteração silenciosa dos arquivos.
- Sem novas dependências, migrações, chaves, modelos ou execução de comandos das
  notas. Permanecem 11 migrações e 17 tabelas.

A versão foi testada e sua publicação autorizada pelo usuário, conforme
[AGENTS.md](AGENTS.md). A instalação recebe as funções ao executar seu atualizador
habitual; as credenciais e os dados existentes são preservados.
