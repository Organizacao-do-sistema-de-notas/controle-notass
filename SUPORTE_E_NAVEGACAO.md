# Suporte e navegação

**Continuação publicada na 0.5.0:** criação, edição, revisão, histórico e importação
de textos pela interface. Publicação autorizada pelo usuário em 05/12/2026 na
distribuição `teste/controle-basico-linux`, tag `v0.5.0`. Guia: [EDICAO_ANOTACOES.md](EDICAO_ANOTACOES.md).
A descrição histórica abaixo conserva o escopo da entrega inicial.


**Atualização 0.4.0, publicação autorizada em 04/12/2026:** menu lateral com as ferramentas e painel de IA persistente entre áreas. Implementação e configuração em [FERRAMENTAS_SUPORTE.md](FERRAMENTAS_SUPORTE.md). A descrição abaixo registra a entrega inicial 0.3.0/0.3.2.

Em 03/12/2026 o usuário definiu, por desenho, a navegação no topo entre Suporte
e Controle, com a página aberta destacada. A entrega foi implementada em
`minor/0-3-0-area-suporte` e teve a publicação autorizada em seguida, na distribuição
`teste/controle-basico-linux`, conforme [AGENTS.md](AGENTS.md).

## Comportamento

- Suporte e Controle aparecem no centro do topo em telas maiores. A área aberta
  fica azul, também identificada por `aria-current="page"`, e é lembrada na recarga.
  Em telas menores a navegação ocupa a primeira linha para caber sem transbordar.
- Painel e Excel continuam como as duas visualizações do Controle. Seus seletores
  de mês ficam nessa área. Voltar de Suporte conserva o modo e o mês escolhidos.
- Uma gravação em andamento bloqueia a saída do Controle. Rascunhos exigem a
  confirmação já usada pelo sistema para descartar; cancelar mantém os textos.
- Suporte consulta as anotações gravadas pelo backend da 0.2.0. A busca filtra
  durante a digitação, com filtros de tipo e revisão. A paginação usa o total do
  servidor, com 12 registros por página; a pesquisa alcança as demais páginas.
- Selecionar um título abre descrição, etapas, erro/solução, sistema, versão,
  contexto, revisão, data e origem. As quebras de linha são preservadas e todo
  conteúdo é exibido como texto, sem executar HTML ou instruções das anotações.
- Rascunhos e revisadas ficam visíveis inicialmente e identificados. O leitor
  destaca os rascunhos para que o atendente confira o conteúdo antes do uso.
- Atualizar consulta novamente o catálogo e a anotação selecionada. Erros podem
  ser repetidos; uma falha ao atualizar o catálogo mantém os resultados anteriores.
  Respostas antigas não substituem outra pesquisa ou outra nota selecionada.
- No celular, abrir uma anotação leva à leitura e permite voltar ao título.
  A lista tem rolagem própria para não alongar toda a página ao exibir vários títulos.

## Escopo desta entrega

O patch 0.3.2 acrescentou ao leitor a interpretação das marcas de CR/LF do Excel
nas anotações de origem `planilha:Problemas`, inclusive as já importadas. Ele
preserva parágrafos e sequências marcadas como literais no Excel. A conversão
ocorre apenas para exibir o texto; os dados da API, a planilha original e as
revisões gravadas não são reescritos. Outras origens não passam por essa conversão.

A página começa com pesquisa e leitura. O cadastro, a edição e as revisões pela
interface ficam para a próxima etapa; o contrato de backend dessas operações já
existe. O espaço de IA e ferramentas diárias está identificado como próximo passo.
Não há respostas simuladas de IA, configuração de provedor, chaves ou envio a
serviços externos.

Os acessos remotos de Remote ID.xlsx, anexos e outras ferramentas de suporte
continuam pendentes das definições de layout e comportamento do usuário.
As 14 anotações reais só aparecerão na instalação Windows depois de concluída a
importação nessa instalação. Esta entrega não presume que ela tenha sido executada
e não copia dados privados para o código ou para o navegador de testes.

## Implementação e compatibilidade

- `RootApp.tsx`: área ativa, navegação e proteção de saída do Controle.
- `Suporte.tsx` e `suporte.css`: consulta, leitura e adaptação da página.
- `conhecimento-api.ts`: somente GET no catálogo e na anotação selecionada, com
  cancelamento das consultas substituídas. Os textos não são salvos no localStorage.
- `areas-sistema.css`: posicionamento da navegação no topo. As novas abas e os
  títulos selecionáveis têm bordas próprias; os botões existentes conservam suas molduras.
- VERSION e manifests/lockfiles indicam 0.3.0. Nenhuma dependência foi alterada;
  não há mudança de schema, configuração, volume, importador ou serviços Docker.

## Verificações

Os testes usam somente dados fictícios e bancos novos em `127.0.0.1:5433`, com
nomes `controle_notas_pr1_test_suporte030*`. Não acessam dados do Windows ou do
banco anterior. Os nove cenários novos verificam navegação, persistência da área,
layout em 1440/390 px, pesquisa e paginação, erros e repetição, respostas atrasadas,
renderização como texto, teclado e proteção de rascunhos/gravações do Controle.
Incluem também consulta pela API real e preservação do estado da anotação.

Resultado final:

| Verificação | Resultado |
| --- | --- |
| Backend completo | 99 testes aprovados |
| Chromium, suíte completa | 85 cenários aprovados: 76 anteriores e nove novos |
| Build TypeScript/Vite | Aprovado na versão 0.3.0 |
| Conferência visual | 1440 e 390 px, sem rolagem horizontal ou erros JavaScript nos casos novos |
| Versões e dependências | VERSION/manifests/lockfiles sincronizados; dependências preservadas |
| Código do backend/schema/importador | Sem alterações; apenas a numeração dos manifests/lockfiles do backend mudou |
| `git diff --check` | Aprovado |

O fluxo final seguiu a ordem do `Dockerfile.test`: primeiro os testes do backend,
depois os do navegador, em `controle_notas_pr1_test_suporte030_release` novo.
Uma primeira execução do navegador sem a etapa de backend não encontrou os
homônimos fictícios importados exigidos por um teste antigo. A preparação correta
resolveu essa dependência. O teste de toque foi ajustado para manter os cartões
visíveis, evitar a borda de autorrolagem e conferir o início do arrasto antes de
concluir o gesto. O código de arrasto do produto permaneceu o mesmo.

Os servidores usados nos testes foram encerrados. Os bancos e logs fictícios
foram preservados para diagnóstico. A execução da interface na instalação do
usuário depende da atualização para a minor 0.3.0.
