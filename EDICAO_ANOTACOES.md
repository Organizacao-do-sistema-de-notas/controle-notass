# Edição das anotações — minor 0.5.0

Implementação em `minor/0-5-0-edicao-anotacoes`. Publicação autorizada pelo usuário
em 05/12/2026 na distribuição `teste/controle-basico-linux`, tag `v0.5.0`.
A instalação Windows recebe as funções após a execução do atualizador; o lote
de textos é aplicado em seguida pela tela de importação.

## Usar a tela

Em **Suporte → Anotações de suporte**, selecione uma anotação e clique em
**Editar anotação**. Desde a 0.5.3, o formulário permite mudar título, Descrição / solução,
Erro apresentado ou sintomas, sistema e contexto de cliente. O seletor usa
somente Master Blue, Master Web e MasterNew; as grafias antigas são reconhecidas.
Etapas, Solução separada e Versão aplicável foram retiradas. O procedimento antigo
é reunido na descrição ao editar, mantendo o conteúdo anterior no histórico. **Nova anotação +** abre o
mesmo formulário vazio. O autor é obrigatório e começa com o nome do operador
configurado na instalação.

**Salvar rascunho** guarda o conteúdo para conferência. **Salvar como revisada**
exige um dos três sistemas; em erro/solução, exige o erro ou sintomas e a
descrição do procedimento. Novas notas se aplicam ao sistema selecionado, sem
exigir versão. Metadados de versões antigas permanecem preservados. A consulta contextual
usada pela IA continua retornando apenas conteúdos revisados compatíveis com o
sistema, versão e cliente informados. Importar texto não o aprova para essa consulta.
Os botões de salvar ficam no rodapé visível durante a rolagem do formulário.

Desde o patch 0.5.2, abrir uma anotação fornece essa leitura à próxima pergunta
da IA. O painel identifica título, revisão e estado; a referência é atualizada
ao salvar, trocar ou limpar a seleção e removida ao navegar para outra tela.
O backend carrega o texto completo por ID/revisão. Isso permite ler o rascunho
aberto sem promovê-lo a revisado; a base geral contextual mantém a regra de
conteúdos revisados. As fontes da resposta registram a revisão realmente fornecida.


O patch 0.5.1 coloca **Excluir anotação** ao lado de **Nova anotação +**,
operando somente sobre a nota selecionada e já carregada. O histórico aparece
como ícone de relógio ao lado do título, com identificação ao passar o mouse e
para leitores de tela. **Editar anotação** fica à direita. Sistema, versão,
contexto, revisão, data e origem ficam recolhidos em **Informações da anotação**
no fim da leitura e continuam disponíveis no formulário e no histórico.

Fechar um formulário alterado pede descarte; cancelar mantém o texto. Durante a
gravação, os campos e o fechamento ficam bloqueados. Erros mantêm o rascunho.
Se outro computador tiver alterado a nota, a revisão impede sobrescrever a nova
versão; **Carregar versão salva** só substitui o rascunho após confirmação.

**Histórico de revisões** mostra autor, data, ação e o conteúdo completo de cada
versão, com paginação. As versões anteriores não são editadas. **Excluir anotação**
usa a confirmação central Excluir/Cancelar e arquiva sem apagar o histórico.

As marcas de quebra de linha do Excel são interpretadas somente nas notas de
origem `planilha:Problemas`. Gravar sem mudar o texto conserva os bytes originais;
exemplos literais escritos durante uma edição são escapados para não virarem
quebras de linha na leitura seguinte. Etapas antigas com várias linhas permanecem
inteiras quando o campo não é alterado.

## Importar textos

**Importar textos** aceita até 20 arquivos `.txt`, ou um pacote JSON de formato 2,
com tamanho total de até 450 KB. Cada descrição tem limite de 50 mil caracteres.
Textos UTF-8 e Windows-1252 são lidos com as quebras de linha preservadas.
Conteúdos e comandos dos arquivos são armazenados como texto; não são executados.

Para TXT, escolha **Criar nova anotação** ou pesquise a anotação que receberá o
texto. **Conferir prévia** mostra criações, atualizações, itens já importados e
conflitos. **Importar anotações** só aplica uma prévia válida com autor preenchido.
Ajustar os destinos exige nova prévia. O lote é atômico: falha ou mudança de revisão
impede a gravação parcial. A origem reconhecida no cadastro ou histórico impede
repetição e conserva edições posteriores, incluindo anotações arquivadas.

Um destino indicado que não exista ou seja ambíguo/arquivado é conflito. A ferramenta
não cria uma nova nota como alternativa silenciosa. O JSON de textos só permite
campos de conteúdo; não aceita promover o estado, inventar vínculo de cliente ou
alterar número de revisão.

### Lote privado recebido em 05/12/2026

Foram preparados dois registros novos e uma atualização:

- pgAdmin durante recuperação: nova anotação de erro e solução.
- Vínculo de usuário ao vendedor: nova anotação de erro e solução.
- Manifesto completo: atualiza **METADE DE COMO FAZER UM MDF-E**, conservando o ID
  e a versão anterior no histórico; contém CT-e, MDF-e e CIOT.

O destino do manifesto é identificado pela origem `planilha:Problemas` e referência
`15`, que é a linha de origem e **não** o ID interno. Os textos não informam versão
aplicável; entram como rascunhos para conferência. O pacote e os originais ficam
fora do Git. Nenhum conteúdo real é usado nos testes nem aplicado ao Windows a
partir do ambiente de desenvolvimento.

Depois da publicação e atualização da instalação Windows:

1. Abra **Suporte → Anotações de suporte → Importar textos**.
2. Selecione o pacote privado `anotacoes-suporte-2026-12-05.json`.
3. Confira **2 novas, 1 atualização e 0 conflitos**, com o manifesto antigo como
   destino. Mantendo as 14 notas anteriores, o total será 16 após a aplicação.
4. Confira o autor e clique em **Importar anotações**.
5. Abra o manifesto e confira a versão antiga em **Histórico de revisões**.

O pacote privado tem também alternativa PowerShell para recriar o JSON em Downloads,
pois o usuário relatou falhas ao baixar artefatos. Se preferir usar os três TXT
originais, selecione manualmente a anotação parcial como destino do manifesto.
O arquivo das 14 notas da etapa anterior mantém o formato 1 e o importador CLI;
repeti-lo preserva a primeira revisão e o manifesto completado, sem duplicação.

## Contrato adicional do backend

- `POST /conhecimento/pacotes-texto/previa`: recebe pacote formato 2 e retorna hash,
  itens com ação/ID/revisão, conteúdo resultante e resumo; não grava.
- `POST /conhecimento/pacotes-texto/aplicar`: recebe `pacote`, `autor` e `confirmacao`
  com `hashPacote` e itens `{indice, acao, anotacaoId, revisao}` da prévia.
- O pacote tem `{versaoFormato: 2, registros: [...]}`. Cada registro contém `origem`,
  `referenciaOrigem`, `dados` e, opcionalmente, `destino` por `{id}` ou por
  `{origem, referenciaOrigem}`. `dados` aceita `titulo`, `descricao`, `tipo`, `etapas`,
  `erro`, `solucao`, `sistema`; título e descrição são obrigatórios.
- A aplicação revalida revisão, origem e prévia dentro da transação. Uma repetição
  já aplicada é somente leitura; não sobrescreve edições posteriores.
- Permanecem o limite de 512 KB por requisição, as regras de origem da API, a
  revisão otimista e os snapshots existentes. Sem migração ou novas dependências.
