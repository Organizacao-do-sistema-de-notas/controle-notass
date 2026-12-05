# Backend de anotações — minor 0.2.0

**Continuação publicada na 0.5.0:** criação, edição, revisão, histórico e importação
de textos pela interface. Publicação autorizada pelo usuário em 05/12/2026 na
distribuição `teste/controle-basico-linux`, tag `v0.5.0`. Guia: [EDICAO_ANOTACOES.md](EDICAO_ANOTACOES.md).
A descrição histórica abaixo conserva o escopo da entrega inicial.


Implementado em `minor/0-2-0-backend-anotacoes`. O usuário autorizou em
03/12/2026 publicar a versão 0.2.0 na distribuição `teste/controle-basico-linux`,
conforme [AGENTS.md](AGENTS.md).

O usuário pediu em 02/12/2026 preparar o backend das anotações antes de definir
a página. HTML, CSS e componentes do frontend foram preservados. Anexos, AnyDesk
e IA ficam para entregas posteriores. O importador de rascunhos foi preparado
nesta continuação, com destino Windows local.

## Dados

As tabelas novas são `AnotacaoConhecimento` e `RevisaoAnotacaoConhecimento`.
A migração `20261202120000_anotacoes_conhecimento` é aditiva. A anotação específica
usa o mesmo `Cliente.id`; `clienteId: null` representa conteúdo geral. Cadastros,
fichas, procedimentos antigos e o estado mensal do Excel continuam independentes.
Nenhum conteúdo existente é convertido ou copiado automaticamente.

| Campo de anotação | Regra |
| --- | --- |
| `titulo` | Obrigatório, até 200 caracteres |
| `descricao` | Obrigatória, texto até 50.000 caracteres |
| `tipo` | `ANOTACAO` (padrão), `PROCEDIMENTO`, `ERRO_SOLUCAO`, `INSTALACAO` ou `DUVIDA` |
| `clienteId` | Nulo para geral; inteiro positivo de cliente existente para conteúdo específico |
| `etapas` | Lista ordenada de até 100 textos não vazios, até 2.000 caracteres cada; padrão `[]` |
| `erro` / `solucao` | Textos opcionais, até 20.000 / 50.000 caracteres |
| `sistema` / `versaoSistema` | Textos opcionais no rascunho, até 100 caracteres cada |
| `independenteVersao` | Booleano, padrão `false`; declarar `true` exige versão específica nula |
| `estado` | `RASCUNHO` (padrão) ou `REVISADO` |
| `origem` / `referenciaOrigem` | Opcionais, até 150 / 200 caracteres; informar ou limpar os dois juntos |

Campos de texto são aparados; opcionais vazios viram nulo. Os limites são por
campo e cada requisição JSON aceita até **512 KiB**. Campos desconhecidos,
identificadores inválidos e corpos incompatíveis são recusados.

`autor` é obrigatório em cada gravação, até 150 caracteres, e fica na revisão.
É uma identificação informada pelo operador, como os autores já usados no sistema;
esta entrega mantém a configuração local de acesso existente.

## Rotas

Todas usam a mesma API do controle de notas, com prefixo `/conhecimento`.

| Método e caminho | Resultado |
| --- | --- |
| `POST /anotacoes` | Cria anotação e revisão 1 na mesma transação; responde 201 |
| `GET /anotacoes` | Catálogo paginado de metadados; não inclui o corpo das instruções |
| `GET /anotacoes/:id` | Conteúdo atual, inclusive quando arquivado |
| `PATCH /anotacoes/:id` | Edição parcial com `revisaoAnterior` e `autor` obrigatórios |
| `GET /anotacoes/:id/revisoes` | Histórico completo de snapshots, paginado da revisão mais recente para a antiga |
| `DELETE /anotacoes/:id` | Arquiva com `autor`, `revisaoAnterior` e `tituloConfirmado`; preserva conteúdo e histórico |
| `GET /consulta` | Instruções revisadas compatíveis com o contexto selecionado |

Leituras retornam 200. Erros usam `{ "erro": "mensagem" }`, com 400 para entrada
inválida, 404 para registro inexistente, 409 para conflito e 413 para corpo grande.

### Exemplo de criação

```json
{
  "tipo": "ERRO_SOLUCAO",
  "titulo": "Falha fictícia ao transmitir um documento",
  "descricao": "Orientação anotada para revisar antes do uso.",
  "erro": "Código de exemplo 42",
  "solucao": "Conferir os parâmetros e repetir a conferência.",
  "etapas": ["Abrir a configuração", "Conferir os parâmetros", "Conferir o resultado"],
  "clienteId": null,
  "sistema": "Sistema Exemplo",
  "versaoSistema": "1.0",
  "estado": "RASCUNHO",
  "origem": "base-anterior",
  "referenciaOrigem": "anotacao-42",
  "autor": "Operador de exemplo"
}
```

A resposta contém `id`, os campos atuais, `revisao: 1` e datas. `textoBusca` é
interno e não aparece nas respostas. Para revisar o exemplo após conferência,
enviar ao ID retornado:

```json
{
  "revisaoAnterior": 1,
  "estado": "REVISADO",
  "autor": "Revisor de exemplo"
}
```

### Catálogo e busca

`GET /anotacoes` aceita `busca`, `tipo`, `estado`, `clienteId`, `escopo`,
`sistema`, `versaoSistema`, `origem`, `referenciaOrigem`, `incluirArquivadas`,
`pagina` e `limite`. Busca considera título, descrição, etapas, erro/solução e
sistema/versão, sem diferenciar acentos ou maiúsculas. Todos os termos precisam
estar presentes; `%` e `_` são tratados como texto.

O catálogo padrão apresenta os metadados não arquivados em ordem de ID, com
página 1 e limite 20. Limite máximo: 100. A resposta é
`{ itens, total, pagina, limite }`. `incluirArquivadas=true` inclui as arquivadas.
`clienteId` filtra somente aquele cliente; `escopo=GERAL` filtra gerais,
`escopo=CLIENTE` filtra específicas e `escopo=TODOS`, sem filtro de cliente,
permite os dois. Se `clienteId` for informado, continua filtrando somente aquele ID. Escopo geral
com `clienteId` é recusado. Os demais filtros textuais são por igualdade.

O catálogo é uma consulta para organizar o conteúdo. Para obter instruções
compatíveis com um contexto, usar `/consulta`.

### Consulta contextual

`GET /consulta?sistema=Sistema%20Exemplo&versaoSistema=1.0&clienteId=123`
aceita apenas `sistema` (obrigatório), `versaoSistema`, `clienteId`, `pagina` e
`limite`. O sistema compara o nome do sistema sem diferenciar maiúsculas. A versão
é comparada literalmente; não existe escolha automática de versão próxima.

- Sem cliente selecionado, retorna apenas anotações gerais.
- Com cliente selecionado, retorna gerais e daquele cliente, sem usar instruções
  de outro cadastro.
- Retorna somente anotações atuais `REVISADO`, não arquivadas, do mesmo sistema
  e da versão exata ou explicitamente independentes de versão.
- Sem versão informada, devolve somente as independentes de versão. Quando há
  instruções específicas disponíveis, retorna `necessitaVersao: true`, uma
  mensagem pedindo a versão e `versoesDisponiveis` dentro do contexto permitido.
- Sem correspondência, a lista fica vazia; não substitui o sistema, versão ou cliente.

Para marcar como revisado, a anotação precisa declarar o sistema e uma versão
específica ou independência de versão. `ERRO_SOLUCAO` revisado também exige os
campos de erro e solução.

## Revisões e exclusão

Cada mudança cria um snapshot com autor, número, data e ação, na mesma transação
da anotação. As revisões anteriores não têm rotas de edição ou exclusão.
Editar conteúdo revisado volta a `RASCUNHO` por padrão; declarar explicitamente
`estado: REVISADO` representa a conferência da nova versão. Os snapshots
revisados antigos ficam no histórico; a consulta contextual usa a versão atual.

Dois computadores com a mesma `revisaoAnterior` não sobrescrevem alterações
silenciosamente: um salva e o outro recebe 409. Repetir uma edição já aplicada,
sem alteração efetiva, retorna o estado atual sem duplicar revisões. O cliente
futuro deve conservar o rascunho em 409, buscar a revisão atual e permitir revisão
humana antes de reenviar.

O `DELETE` exige o título e a revisão atuais. O frontend futuro deverá mostrar a
confirmação central com Excluir em vermelho e Cancelar antes de enviar. A operação
marca `arquivadaEm`, incrementa a revisão e registra `ARQUIVAMENTO`. Repetir o
arquivamento não duplica o histórico. Notas arquivadas podem ser lidas pelo ID e
seu histórico, mas não editadas nesta entrega.

Cliente excluído não recebe novas anotações e sai das consultas contextuais.
As anotações e revisões existentes permanecem acessíveis por ID para consulta
histórica. A referência de banco impede exclusão física acidental do cliente
ou anotação que apagaria esse histórico.

## Preparação da importação

`origem` e `referenciaOrigem` identificam o registro no banco anterior sem usar
seu código como ID interno do sistema. A combinação é única, inclusive após
arquivamento. Repetir a origem/referência na criação recebe 409 e não substitui
conteúdo ou mescla clientes pelo nome. O catálogo permite localizar a combinação.

Em 03/12/2026 o usuário forneceu Problemas.xlsx e Remote ID.xlsx e confirmou
Windows local como destino. As 14 orientações foram preparadas como rascunhos
em JSON privado; os 46 acessos remotos continuam reservados para depois.

O comando `importar:anotacoes` e o PowerShell `scripts/Importar-Anotacoes.ps1`
estão preparados para simular e aplicar rascunhos gerais com preservação de
origem, edições manuais e notas arquivadas. A importação real aguarda a
atualização e a execução no Windows. Guia e verificações em
[IMPORTACAO_ANOTACOES_WINDOWS.md](IMPORTACAO_ANOTACOES_WINDOWS.md). Nenhuma
conexão ao banco anterior é feita por esta preparação.

## Atualização e backup

São criadas duas tabelas, sem alterar registros das anteriores. `pg_dump` inclui
as duas no backup integral já existente. `scripts/windows/validar-dados.sql`
compara quantidades e hashes de anotações e revisões quando o módulo está presente;
um módulo incompleto falha na verificação. Metadados antigos de 10/11 tabelas
continuam aceitos e o empacotador também aceita os 13 completos.

A migração e a API foram verificadas somente em bancos novos de dados fictícios.
Nenhuma migração foi executada nas instalações do usuário pelo assistente.
A atualização usa os scripts existentes, com backup antes das migrações.
O guia de importação contém os comandos para o Windows escolhido pelo usuário.

## Validação

| Verificação | Resultado |
| --- | --- |
| Backend completo | 88 testes aprovados: 76 existentes e 12 de conhecimento |
| Navegador Chromium | 76 cenários aprovados, com as telas atuais |
| Backup e empacotamento | 11 testes aprovados, incluindo restauração real das 13 tabelas |
| TypeScript do backend | Aprovado |
| Prisma validate / migrate status | Schema válido e dez migrações aplicadas no banco fictício |
| Build TypeScript/Vite | Aprovado; assets iguais aos da interface 0.1.3 |
| Versões e dependências | VERSION/manifests/lockfiles em 0.2.0; dependências preservadas |
| HTML/CSS/componentes do frontend | Sem diferenças em relação à base `55d984a` |
| `git diff --check` | Aprovado |

A execução final da aplicação usou o banco novo
`controle_notas_pr1_test_anotacoes020_final` em `127.0.0.1:5433`.
Os testes de backup criaram outro projeto Docker, com registros fictícios e
banco de restauração separado. Quantidades e hashes das 13 tabelas coincidiram.
Também foram conferidos metadados antigos de 10/11 tabelas e a recusa de um
módulo de conhecimento incompleto.

Uma asserção de busca do teste novo foi delimitada ao seu lote para permitir
reexecução com dados fictícios preservados. A suíte completa foi encerrada em
outro banco novo, evitando reutilizar os estados alterados pelos testes existentes.
Os testes não acessaram dados do usuário, do Confere ou do banco de origem das
anotações. Os serviços de teste foram encerrados e os diagnósticos fictícios
foram preservados.

### Continuação de 03/12/2026 — importador

Depois da preparação do backend acima, o importador foi acrescentado à mesma
minor, cuja publicação foi autorizada em seguida. Passaram 99 testes do backend e seis testes de
orquestração PowerShell com dados fictícios. A suíte anterior de 76 cenários
de navegador e os 11 testes de backup ficam registrados na preparação inicial;
esta continuação preservou o frontend e o schema. Detalhes no guia de importação.
