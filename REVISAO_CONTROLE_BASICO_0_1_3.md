# Revisão do controle básico — 0.1.3

Data: **02/12/2026**. Código conferido: `20b8033`, tag `v0.1.3`.
O sistema continua em desenvolvimento, na fase preliminar/beta definida pelo
usuário. Esta revisão registra as verificações automatizadas e organiza a
conferência de uso nos computadores.

## Resultado

| Verificação | Resultado |
| --- | --- |
| Testes do backend | 76 aprovados |
| Cenários completos no Chromium | 76 aprovados |
| Backup e recuperação em banco separado | 9 testes aprovados |
| TypeScript do backend | Aprovado |
| Build TypeScript/Vite do frontend | Aprovado |
| `git diff --check` | Aprovado |

A execução final não encontrou regressões. A versão da aplicação permanece
**0.1.3**; este lote atualiza somente a documentação, sem modificar funcionalidades,
schema, migrações, dependências, portas ou configuração de instalação.

## O que foi conferido

- Cadastro único por ID, incluindo homônimos, apelidos, renomeação e contabilidade.
- Inclusão mensal, clientes mensais/eventuais e presença no Excel e no Painel.
- Estado mensal compartilhado nos dois sentidos, histórico e preservação de mensagens.
- Pesquisa progressiva na inclusão do Painel por nome, apelido e número; seleção
  explícita do ID correto e preservação dos demais campos do formulário.
- Cartões visíveis durante atualização, rolagem estável e troca de competência
  sem exibir dados do mês anterior, inclusive após falha de leitura.
- Fichas, procedimentos, informações adicionais e Salvar ficha no rodapé.
- Avisos selecionáveis, edição do aviso correto, arrasto e ordem persistente.
- Mercados independentes da lista comum e exclusões com confirmação central.
- Dois navegadores, concorrência, rascunhos, falhas de rede e repetição segura.
- Consulta de meses antigos, seleção rápida e comportamento em 1440 px e 390 px.

## Persistência e backup

A aplicação usou PostgreSQL 17 novo em `127.0.0.1:5433`, com nome
`controle_notas_pr1_test_revisao013` e dados fictícios. Os testes verificaram as
migrações sobre a base antiga sintética antes de executar os fluxos atuais.

O backup usou outro projeto Docker novo, criado pela própria suíte
`scripts/testar-backup-servidor.py`. A restauração foi feita em banco vazio
separado. Quantidades e hashes dos registros das **11 tabelas** foram iguais
antes e depois da recuperação. Também passaram repetição de cópias, falha de
transferência, recusa de destinos inválidos, configuração ausente, banco parado
e argumentos nativos do PowerShell no modo `Legacy`.

A primeira tentativa do PowerShell neste ambiente parou ao criar seu cache em
uma pasta de somente leitura. A execução final usou `XDG_CACHE_HOME`,
`XDG_CONFIG_HOME` e `XDG_DATA_HOME` em pastas temporárias próprias, sem alterar
o script de backup. Os nove testes então passaram. Essa preparação foi limitada
ao ambiente de verificação.

Nenhum banco do usuário ou do Confere foi acessado. Os containers de backup
foram encerrados pela suíte; o PostgreSQL temporário da aplicação foi parado
ao terminar. Os dados e diagnósticos fictícios foram preservados.

## Conferência curta nos computadores

Os testes automatizados desta revisão rodaram em Linux. A conferência da versão
0.1.3 nas instalações físicas do usuário ainda depende do retorno de uso.
Para validar o compartilhamento, os dois navegadores devem acessar a mesma API.
Use registros identificados como fictícios/teste.

- [ ] Confirmar a versão 0.1.3 no Windows e no Linux e abrir a mesma API nos dois
  navegadores para os passos de compartilhamento.
- [ ] Em **Incluir cliente +**, pesquisar por apelido e número, selecionar um
  cadastro existente e conferir o mesmo ID no Excel, no Painel e na ficha.
- [ ] Conferir um cliente mensal em meses diferentes e um eventual somente no
  mês em que foi incluído. Trocar o mês e retornar deve conservar seus registros.
- [ ] Mudar o estado pelo Excel e pelo Painel; conferir o reflexo no outro
  navegador, o histórico, a ordem dos cartões e a rolagem durante a atualização.
- [ ] Editar uma ficha e um procedimento, salvar, reabrir e conferir. Digitar um
  rascunho e cancelar o descarte deve conservar o texto. Salvar ficha fica no rodapé.
- [ ] Reordenar clientes e avisos, recarregar e conferir a ordem. Alterar um aviso
  selecionado deve editar somente ele. Os mercados continuam no controle fixo.
- [ ] Testar Cancelar e Excluir na confirmação central usando um cadastro e um
  aviso fictícios. Conferir a retirada nas duas visualizações e a preservação do histórico.
- [ ] Reiniciar os serviços pelo Compose preservando projeto e volume, reler os
  registros e gerar um backup no servidor pelo atualizador/backup já existente.

O roteiro ampliado está em [FECHAMENTO_CONTROLE_NOTAS.md](FECHAMENTO_CONTROLE_NOTAS.md).
O layout definitivo de **−1/+1** continua aguardando a referência do usuário.

## Continuidade

Depois da conferência do controle básico, a próxima entrega funcional planejada
é a base de conhecimento: procedimentos e instruções gerais ou por cliente,
com sistema/versão, revisões, anexos locais e busca por contexto. O detalhamento
está em [BASE_CONHECIMENTO_PLANO.md](BASE_CONHECIMENTO_PLANO.md).

Essa entrega será uma **minor**: preparar e validar em branch própria e pedir
autorização antes de publicar. A integração de IA fica para a entrega seguinte,
conforme o mesmo plano.
