# Fechamento do controle-notass

**Patch 0.7.1, 10/12/2026:** retirada mensal corrigida no Painel e no Excel,
preservando cadastro, vínculos e outros meses. Reinclusão conserva a mesma
pendência com status, mensagem e histórico. Logo sem interação de clique,
checkbox corrigida e placeholder de senha **Não vale AA**. 15 migrações aditivas,
21 tabelas. Validação direcionada: 12 casos Node e dez cenários de navegador,
TypeScript e build. Distribuição `teste/controle-basico-linux`, tag `v0.7.1`, pela
autorização permanente de patches. [Validação](VALIDACAO_RETIRADA_LOGIN_0_7_1.md).
Não altera a exigência de login nem restaura cadastros excluídos anteriormente.

**Minor 0.7.0, publicação autorizada em 09/12/2026:** contas, sessões, perfis e auditoria de
atividade, agora com tela de login conforme o modelo enviado. Marca Master
Suporte, azul/ciano, leão e fundo animado de pontos/conexões à esquerda. Nome ou
e-mail opcional, troca obrigatória da senha inicial, persistência e logout reais.
Perfis mantidos; cadastro administrativo e auditoria visual aguardam referência.
14 migrações aditivas e 21 tabelas. Exigência de login desativada no modo de
preparação; esse modo mantém acesso legado e não é proteção global. Ativação
após cadastro do administrador e ajuste da configuração privada. Validação:
38 testes Node, dez cenários novos de navegador, três regressões de navegação
e builds. Implementada em `minor/0-7-0-autenticacao-auditoria`, publicada na
distribuição `teste/controle-basico-linux`, tag `v0.7.0`. [Guia](AUTENTICACAO_AUDITORIA.md) ·
[Validação visual](VALIDACAO_TELA_LOGIN_0_7_0.md).

**Patch 0.6.2:** pergunta à IA busca automaticamente no banco, mesmo no Controle
sem anotação aberta ou sistema escolhido. Notas antigas sem classificação são
consideradas e identificadas. Produto é filtro opcional; revisadas relevantes
permanecem prioritárias e rascunhos são sugestões a verificar. Somente testes
relacionados a anotações/IA foram executados: 38 casos no backend e sete no
navegador, com builds aprovados. Sem migração, dependências ou alteração dos
dados reais. [Validação](VALIDACAO_BUSCA_AUTOMATICA_IA_0_6_2.md). Distribuição
`teste/controle-basico-linux`, tag `v0.6.2`, pela autorização para patches.

**Patch 0.6.1:** XML permite nova consulta após trocar para certificado sem UF.
O campo UF é retirado do formulário e cUFAutor, opcional no esquema nacional,
pode ser omitido pelo backend. Senha com oito pontos escuros e Ideias sem
Mover para nos cartões. Testes com certificados fictícios; o usuário confirmou
retorno real 640 com certificado inadequado, ainda sem confirmação de XML real
baixado com o certificado correto. Publicação pela política de patches.

**Minor 0.6.0, publicação autorizada em 05/12/2026:** IA busca pelo assunto, prioriza
revisadas relevantes e apresenta rascunhos como sugestões a verificar quando
falta orientação revisada adequada. Produtos e clientes permanecem separados.
Distribuição `teste/controle-basico-linux`, tag `v0.6.0`. Guia: [CONSULTA_IA_ANOTACOES.md](CONSULTA_IA_ANOTACOES.md).

**Patch 0.5.3:** formulário simplificado com descrição como solução, erro ou
sintomas e três sistemas fixos; conteúdo antigo reunido sem perda do histórico.
139 testes do backend, 27 cenários do navegador e builds aprovados. Publicação
pela autorização permanente para patches. A busca com prioridade da IA será
preparada separadamente como minor 0.6.0.

**Patch 0.5.2:** corrige o envio da anotação aberta como fonte da pergunta à IA.
O backend busca o texto completo da revisão atual, conserva o estado de rascunho
e registra a referência fornecida. Trocar, editar ou limpar a nota atualiza o
contexto; a conversa continua entre telas. Distribuição e tag `v0.5.2` pela
autorização permanente para patches. Sem migração ou novas dependências.
Validação: [136 testes de backend, 36 cenários de navegador e builds aprovados](VALIDACAO_IA_ANOTACAO_0_5_2.md).

**Patch 0.5.1:** ações das anotações reorganizadas, histórico como ícone, Editar
à direita e informações técnicas recolhidas. Excluir opera sobre a seleção
carregada e mantém a confirmação central. Documentação esclarece que a IA usa
até cinco notas revisadas quando o contexto técnico é informado. Distribuição
`teste/controle-basico-linux`, tag `v0.5.1`, pela política de patches do usuário.
Validação: [33 cenários de navegador, build e teste contextual da IA aprovados](VALIDACAO_ANOTACOES_0_5_1.md).

**Minor 0.5.0, publicação autorizada em 05/12/2026:** edição das anotações,
criação, revisão, histórico e importação de textos com prévia. Lote privado:
duas notas novas e atualização do manifesto parcial pelo completo, preservando
a primeira revisão. Aplicação na instalação Windows pendente. Guia em
[EDICAO_ANOTACOES.md](EDICAO_ANOTACOES.md). Distribuição `teste/controle-basico-linux`,
tag `v0.5.0`.
Validação: [129 testes de backend, 117 cenários de navegador e builds aprovados](VALIDACAO_EDICAO_ANOTACOES_0_5_0.md).

**Patch 0.4.2:** Gemini 3.5 Flash Lite como padrão; o usuário confirmou que a
mudança no .env.docker resolveu a chamada real. O modelo `gemini-2.5-flash-lite` retornava HTTP 404
para novos usuários. O painel passa a mostrar/atualizar o modelo do backend e os
erros indicam os dados públicos necessários ao diagnóstico, sem credenciais.

**Patch 0.4.1:** ajuste visual do XML e da identidade do menu. Seleção nativa do
computador como padrão, CNPJ identificado automaticamente, senha padrão mantida
no backend, resultados e cota ao lado. Menu azul de cantos retos, leão provisório,
circuito em Anotações/Ideias e engrenagem em Acessos remotos/XML. Publicação pela
política de patches do usuário. Sem mudança de banco ou dependências.

**Minor 0.4.0, publicação autorizada em 04/12/2026.** A entrega reúne o assistente que acompanha a navegação, os três provedores de IA, acessos remotos com vínculo manual, consulta de XML pela SEFAZ e quadro de ideias. Guia completo em [FERRAMENTAS_SUPORTE.md](FERRAMENTAS_SUPORTE.md). A distribuição `teste/controle-basico-linux` recebe a versão 0.4.0, com a tag `v0.4.0`. Nenhuma credencial ou dado real foi adicionado ao código.

## Registro das versões anteriores


**Versão: 0.3.2, patch autorizado pela política de publicação.** A regra atual do usuário autoriza
publicar patches após validação, sem nova pergunta, fornecendo os comandos de
atualização. Minors acrescentam funcionalidades e exigem autorização antes de
publicar. Ver [VERSIONAMENTO.md](VERSIONAMENTO.md). Essa regra substitui as
anotações históricas abaixo que pediam aprovação para qualquer publicação.

Em 03/12/2026 o usuário relatou marcas `_x000D_` nos textos de suporte e pediu
Acessar arredondado, sem as linhas da moldura. O patch 0.3.2 interpreta as marcas
de CR/LF na leitura das anotações cuja origem é `planilha:Problemas`, incluindo
títulos, descrição, etapas e erro/solução. A substituição em uma passagem conserva
exemplos literais escapados por `_x005F_`. Outras origens não são reinterpretadas.
Os dados originais e as revisões permanecem no banco; não há reimportação ou
migração. Acessar mantém o laranja e fica arredondado, sem a moldura ornamental.

Validação da 0.3.2: build TypeScript/Vite e 13 cenários de navegador aprovados.
Os casos verificam a leitura de uma anotação fictícia já gravada, parágrafos,
escapes literais, conservação do retorno da API e as ações do Painel em 1440/390 px.
O arquivo privado das 14 anotações foi conferido somente em memória: 46 marcas
de CR em seis descrições, com todas as quebras de linha e o arquivo original
preservados. Os testes com banco usaram apenas registros fictícios em
`controle_notas_pr1_test_formatacao032`. Backend, schema e dependências não mudaram.

Em 03/12/2026 o usuário pediu reorganizar os cartões do Painel. O patch 0.3.1
move o histórico para um ícone de relógio/seta ao lado do nome, com ajuda
“Histórico” ao passar o mouse, e coloca Criar/Editar mensagem à esquerda.
Acessar ↗ laranja fica à direita, indisponível até que os IDs remotos sejam
cadastrados e vinculados aos clientes. A tela futura reunirá as opções AnyDesk
e RustDesk. Copiar mensagem e a consulta do histórico preservam o comportamento.

Validação da 0.3.1: build TypeScript/Vite e 25 cenários do navegador aprovados,
incluindo dois casos novos em 1440 e 390 px. Cobrem o histórico do cliente correto,
a posição das ações, Criar/Editar/Copiar, ausência de conexão pelo botão reservado,
rascunhos, gravações, ordenação e atualização de estados sem piscada. Os testes
usaram dados fictícios em banco novo `controle_notas_pr1_test_cartoes031`.
Não há mudança de schema, dependências, importação ou código do backend; os
manifests e lockfiles de frontend/backend refletem a versão 0.3.1.

Em 03/12/2026, após a publicação da 0.2.0, o usuário definiu a divisão da página
entre Suporte e Controle. A minor 0.3.0 acrescenta a navegação destacada no topo e
a primeira consulta das anotações salvas em Suporte. Ela foi implementada na branch
`minor/0-3-0-area-suporte`, com publicação autorizada em seguida. Detalhes em
[SUPORTE_E_NAVEGACAO.md](SUPORTE_E_NAVEGACAO.md). IA e ferramentas diárias adicionais
continuam para as próximas etapas.

Validação da 0.3.0: build TypeScript/Vite aprovado, 99 testes do backend e 85
cenários de navegador aprovados em banco novo com dados fictícios. Conferência
visual em 1440 e 390 px, com navegação, leitura, pesquisa e proteção de rascunhos.
Não houve mudança de schema, dependências ou código do backend.

Em 02/12/2026, o usuário autorizou preparar apenas o backend da base de
anotações. A minor 0.2.0 foi implementada em `minor/0-2-0-backend-anotacoes` e
teve a publicação autorizada em 03/12/2026. O frontend e o layout foram preservados; AnyDesk
e anexos ficam para depois.

Em 03/12/2026, o usuário forneceu as planilhas e escolheu Windows local para
receber as anotações. O importador e os comandos dessa instalação estão preparados
em [IMPORTACAO_ANOTACOES_WINDOWS.md](IMPORTACAO_ANOTACOES_WINDOWS.md), com 99 testes
do backend e seis de orquestração PowerShell aprovados. A importação real aguarda
a atualização e a execução no Windows.

Escopo e contrato: [BACKEND_ANOTACOES.md](BACKEND_ANOTACOES.md). A preparação inicial
passou em 88 testes do backend, 76 cenários de navegador e 11 testes de
backup/empacotamento, incluindo restauração das 13 tabelas em banco separado.

A revisão completa da aplicação na versão **0.1.3** foi retomada em
**02/12/2026**, usando registros fictícios. Resultados e uma conferência curta
para Windows/Linux estão em [REVISAO_CONTROLE_BASICO_0_1_3.md](REVISAO_CONTROLE_BASICO_0_1_3.md).
A conferência de uso nos computadores continua separada da validação automatizada;
essa revisão registrava a versão 0.1.3 antes da preparação da minor atual.

O patch **0.1.3** melhora a usabilidade da inclusão mensal do Painel: pesquisa
por nome, apelido e número do cadastro com resultados atualizados ao digitar,
sem diferenciar acentos/maiúsculas. A tabela mostra ID, cliente e contabilidade;
a seleção é explícita e limpa ao pesquisar novamente. Os outros campos do
formulário são preservados. O exemplo da observação interna usa o texto pedido
pelo usuário: “EX: esse cliente precisa se fazer tal coisa especifica”.

Validação da 0.1.3: build TypeScript/Vite e nove cenários do navegador aprovados,
com respostas fictícias interceptadas e sem acesso ao banco. Os casos cobrem
pesquisa progressiva, apelidos, acentos, múltiplos termos, IDs e homônimos, ausência
de resultados, seleção pelo teclado, inclusão do ID correto, rascunhos e bloqueio
durante gravação. Conferência visual em 1440 px e 390 px, sem rolagem horizontal.
Não há mudança de schema, dependências ou configuração de instalação.

O patch **0.1.2** corrige a piscada e o salto de rolagem do Painel ao alterar
estados ou atualizar o mês aberto. A lista permanece montada enquanto busca os
dados; na troca de mês, os cartões e totais anteriores ficam ocultos.

Validação da 0.1.2: regressão reproduzida antes da correção; depois, build
TypeScript/Vite e sete cenários do navegador aprovados. Os casos verificam
cartões preservados no DOM, ordem e rolagem em 1440 px e 390 px, falhas de rede,
troca de mês, inclusão, mensagens e proteção de rascunhos/gravações. Todos usam
respostas fictícias interceptadas no navegador, sem acesso ao banco. Não há
mudança de schema, dependência ou configuração de instalação.

O patch **0.1.1** retira os indicadores de arrasto de clientes e avisos,
concentra novos cadastros no menu superior e renomeia Nova pendência para
Incluir cliente +. Reforça as cores dos estados e do filtro Status e contorna
de verde os cartões concluídos. A ordenação continua disponível por mouse,
toque no nome/título e teclado, com ordem persistente. Não altera o banco,
as dependências nem a configuração de instalação.

Validação da 0.1.1: build TypeScript/Vite aprovado, 76 testes do backend e
71 cenários do navegador aprovados, em banco fictício novo e isolado. Conferência
visual em 1440 px e 390 px sem erros JavaScript nem rolagem horizontal; filtro
com a mesma cor do estado selecionado. A bateria foi ajustada para o cadastro
centralizado no menu e para ordenar pelo próprio cartão/linha, sem puxador.

A prioridade atual é concluir e validar o controle de notas. Base de conhecimento,
integrações de IA e automação de instalações ficam para uma etapa futura.

Em 25/11/2026, o usuário pediu para retomar os testes e atualizar o servidor Linux.
O lote foi reunido na branch `teste/controle-basico-linux`, mantendo a main
separada. Ele contém cadastro único (`61e230a`), proteção dos formulários do
Excel (`34b729a`), exclusão de clientes (`1ec9820`) e proteção do Painel (`e48bee5`).
As menções de “sem publicação” nos relatórios dessas etapas descrevem sua
preparação anterior à distribuição deste lote de testes.

O procedimento com backup está em [ATUALIZACAO_LINUX.md](ATUALIZACAO_LINUX.md).
Resultados do lote: [VALIDACAO_ATUALIZACAO_LINUX.md](VALIDACAO_ATUALIZACAO_LINUX.md).
O usuário confirmou em 25/11/2026 que o sistema está funcionando no Linux.
O ajuste visual seguinte engrossa ligeiramente as linhas e reduz os ornamentos
dos botões. A atualização da instalação Windows existente está em
[ATUALIZACAO_WINDOWS.md](ATUALIZACAO_WINDOWS.md), preservando configuração e banco.
O teste físico desse ajuste no Windows continua pendente. Novas alterações
seguem sem publicação automática.

Em 26/11/2026, a atualização Windows foi interrompida na identificação do banco,
antes das migrações. A consulta do backup foi corrigida para os argumentos
nativos do Windows PowerShell; nove testes de backup passaram, incluindo o modo
`Legacy` e a recusa de tabelas ausentes. A retomada no Windows e seus resultados
ainda precisam de confirmação do usuário. Detalhes em
[VALIDACAO_BACKUP_SERVIDOR.md](VALIDACAO_BACKUP_SERVIDOR.md).

O usuário confirmou a atualização Windows em `c89798e`, com schema atualizado
e os três serviços saudáveis. Nos testes seguintes, definiu que apenas clientes
mensais devem aparecer automaticamente todo mês; os demais exigem inclusão por
competência de um cadastro existente. Essa correção e os ajustes de indicadores,
cards e tabela de exclusão foram preparados na branch
`feature/lista-mensal-ajustes-painel`. O usuário autorizou a distribuição deste
lote na branch `teste/controle-basico-linux`, mantendo a main separada. Detalhes
em [LISTA_MENSAL_E_PAINEL.md](LISTA_MENSAL_E_PAINEL.md).

Relatórios de implementação: [cadastro único](VALIDACAO_CADASTRO_UNICO.md),
[formulários do Excel](REVISAO_FORMULARIOS_BASICOS.md),
[exclusão](EXCLUSAO_CLIENTES.md) e [formulários do Painel](REVISAO_FORMULARIOS_PAINEL.md).

## Escopo da versão básica

| Fluxo | O que conferir |
| --- | --- |
| Instalação e atualização | Docker inicia PostgreSQL, API e frontend; configuração e volume existentes são preservados |
| Clientes e contabilidades | Criar, pesquisar, editar, ativar/inativar, excluir preservando histórico e vincular/desvincular contabilidade |
| Ficha individual | Salvar apelidos, frequência, anotações permanentes, modelo de mensagem e procedimentos |
| Excel por mês | Pesquisar por nome/apelido, alterar status e observação; cada mês conserva seus registros |
| Informações adicionais | Consultar no botão ?, editar, salvar e reler em outro navegador |
| Avisos e prioridades | Xaxim Gás permanente; Bom dia filial, Bom dia Matriz e Compre bem preservados |
| Painel | Incluir cliente existente com pesquisa, alterar status, consultar histórico e salvar/copiar mensagem |
| Compartilhamento | Dois computadores acessam a mesma API e recebem os dados salvos, com revisão de conflitos |
| Persistência e backup | Reiniciar serviços conserva o banco; gerar cópia em pasta privada e guardar em outro dispositivo |

## Cadastro único de clientes

Excel, fichas e menu Clientes usam os mesmos clientes e IDs. Criar um cliente
em qualquer ponto de cadastro o disponibiliza nas outras telas automaticamente.
Nome, apelidos e informações adicionais são compartilhados; o atalho **Abrir
ficha #…** consulta diretamente a ficha do cliente. Não existe etapa de vínculo.

A transição preserva os registros mensais, históricos e uma cópia do estado
antigo. Identidades não são fundidas pela posição na lista ou pelo nome. Veja
[CADASTRO_UNICO.md](CADASTRO_UNICO.md).

## Roteiro de validação manual

Use registros fictícios identificados como teste. A confirmação da versão recente
no notebook e no computador principal ainda depende do retorno do usuário.

1. Na versão atualizada do servidor, abrir **⋯ → Contabilidades** e cadastrar uma
   contabilidade fictícia. Criar um cliente fictício em **⋯ → Clientes** e vinculá-lo.
2. Editar esse cliente, trocar sua contabilidade e conferir o histórico. Os demais
   campos e vínculos devem permanecer. Testar os filtros de situação e contabilidade.
3. Em **Excel → Fichas dos Clientes**, buscar o cliente e cadastrar um apelido,
   uma anotação e um procedimento. Salvar, fechar e reabrir para conferir.
4. Criar um cliente fictício em **⋯ → Clientes**, incluí-lo no mês do Excel e
   conferir sua presença na ficha, com o mesmo ID. Alterar nome e apelidos em **Alterar Cliente** e
   informações adicionais na ficha; conferir as alterações na outra tela.
   Renomear deve manter os registros mensais e a ficha do mesmo cliente.
5. Digitar uma alteração sem salvar na ficha. Ao trocar de cliente, fechar ou usar Escape,
   cancelar a confirmação deve conservar o texto. Descartar deve exigir confirmação.
6. Na lista Excel, incluir um cliente fictício. Usar seu apelido
   na pesquisa, mudar status e observação, trocar o mês e retornar. O mês original
   deve conservar os valores e o outro mês manter os seus próprios registros.
7. Abrir **?**, clicar em **Alterar**, salvar informações adicionais e reler.
   As informações permanentes devem continuar separadas da observação mensal.
8. No computador principal, acessar o mesmo servidor pelo túnel já configurado.
   Conferir o texto salvo e alterá-lo. O notebook deve receber a atualização.
   Uma edição concorrente do mesmo campo deve pedir revisão e preservar o rascunho.
9. No Painel, usar **Incluir cliente +** para escolher um cliente fictício existente,
   mudar seu status, conferir o histórico
   e salvar uma mensagem. Repetir o mesmo valor não deve duplicar eventos no histórico.
   Alterações feitas pelos dois computadores devem registrar o valor anterior
   efetivo. Confirmar que abrir/fechar cadastros mantém o fluxo.
10. Reiniciar os serviços pelo Compose, preservando o projeto e o volume. Reabrir
   o sistema e conferir os registros salvos.
11. Executar o comando de backup no servidor e conferir **Backup concluido**.
    Copiar a pasta inteira para um dispositivo privado separado. Recuperação deve
    ser testada em ambiente separado, nunca sobre o banco de uso.
12. Excluir um cliente fictício pelo Excel e outro pelo Painel, conferindo ID e
    nome antes de confirmar. Cancelar deve mantê-lo. Confirmar deve retirá-lo das
    listas e totais nas duas visualizações. Testar também uma falha de conexão
    e uma observação pendente no outro computador, conforme o relatório da exclusão.
13. No Painel, testar os formulários de **Incluir cliente +** e mensagem. Testar
    novos clientes e contabilidades em **⋯ → Clientes / Contabilidades**. Recusar
    o descarte pelo X, Escape ou recarga deve preservar o texto. Durante gravação,
    conferir bloqueio de fechamento e de troca para o Excel. Falha deve mostrar o
    erro na janela e permitir uma nova tentativa.
14. No Excel e no Painel, conferir as 13 opções da seleção rápida e usar −1/+1
    para voltar/avançar um mês, inclusive na virada do ano. Nos extremos, o botão
    correspondente deve ficar desabilitado. Registros antigos permanecem salvos.
15. Arrastar avisos pelo corpo do cartão com o mouse, recarregar e conferir a mesma ordem no outro
    computador. Testar também as setas do teclado. Xaxim Gás deve continuar
    presente e os três mercados prioritários devem permanecer no controle fixo.
16. Selecionar um aviso, conferir sua borda azul e abrir **Excluir Aviso**.
    Cancelar deve mantê-lo. A confirmação central com Excluir em vermelho deve
    retirá-lo da lista. A exclusão de cliente usa a mesma confirmação.
17. Reordenar os cards do Painel, trocar o estado no topo e alternar entre meses:
    a ordem manual deve permanecer. Conferir Histórico à esquerda e mensagem à
    direita. No controle dos mercados, testar apenas Pendente e Concluído.

18. Na inclusão do Painel, pesquisar por nome, apelido e número, inclusive sem
    acentos. A tabela deve filtrar enquanto digita; selecionar pelo ID correto e
    incluir deve manter os outros campos. Outra pesquisa limpa a seleção anterior.
19. No Painel, alterar estados depois de rolar a página. Os cartões devem
    permanecer visíveis durante a atualização do mesmo mês. Ao trocar o mês,
    os cartões e totais do anterior devem sair da tela, inclusive se a leitura falhar.
20. Arrastar as linhas do Excel, recarregar e conferir a ordem em outro mês. Na
    ficha, rolar até o fim e conferir Salvar ficha e o retorno da gravação no rodapé.

Se um navegador ainda tiver registros antigos, seguir a importação explícita em
[COMPARTILHAMENTO_EXCEL.md](COMPARTILHAMENTO_EXCEL.md), guardando os originais e
revisando divergências. Não limpar o armazenamento do navegador para contornar erros.

## Critério de conclusão

Concluir a revisão automatizada, corrigir falhas encontradas e obter a validação
dos fluxos acima, incluindo o cadastro único, nos dois
computadores. Até esse retorno, a validação em uso permanece pendente.
Autenticação e publicação na Internet não fazem parte desta versão local.

## Meses rápidos e avisos — entrega autorizada

O usuário confirmou a atualização da etapa `e3be32b`. A implementação preparada
na branch `feature/meses-rapidos-ordem-avisos` tem publicação autorizada na branch
`teste/controle-basico-linux`: seletores compactos com seis meses anteriores e
seis posteriores, botões −1/+1 nas duas visualizações e ordenação compartilhada
dos avisos por arrasto. A validação nos computadores permanece pendente até a
execução dos atualizadores existentes.

**Pendência do usuário: enviar o layout definitivo dos botões −1 e +1.**
O estilo desses controles é provisório no Excel e no Painel. Também ficou
anotada uma futura consulta separada para meses fora da seleção rápida,
preservando todos os registros existentes. Detalhes em
[MESES_RAPIDOS_E_AVISOS.md](MESES_RAPIDOS_E_AVISOS.md).

## Cartões livres e confirmação de exclusões — entrega autorizada

A implementação da branch `feature/cartoes-livres-exclusao-status` tem publicação
autorizada na branch `teste/controle-basico-linux`: arrasto pelo corpo do cartão,
seleção azul e exclusão de avisos, confirmação central para exclusões, alternância
simples dos mercados e estados destacados no topo do Painel. A ordem padrão segue
o cadastro e a ordem manual vale em todos os meses, conforme confirmado pelo
usuário. A atualização e validação nos computadores ainda dependem da execução
dos atualizadores com backup. Detalhes em
[CARTOES_E_EXCLUSOES.md](CARTOES_E_EXCLUSOES.md).

## Mercados e inclusão no Painel — publicação autorizada

O usuário confirmou o funcionamento da última publicação e identificou dois
erros: alternar os mercados criava clientes comuns, e incluir no Excel não
criava a pendência no Painel. A correção está na branch
`fix/mercados-separados-inclusao-painel`, com publicação autorizada pelo usuário
em 27/11/2026 na branch `teste/controle-basico-linux`. O usuário
autorizou deixar os mercados gerados pelo erro apenas no controle fixo,
preservando seus cadastros e registros antigos. A inclusão mensal passa a
contemplar o Painel na mesma transação, com reparação das inclusões antigas
incompletas e sem sobrescrever pendências existentes. Detalhes em
[CORRECAO_MERCADOS_E_INCLUSAO.md](CORRECAO_MERCADOS_E_INCLUSAO.md).

## Estado único e consulta histórica — publicação autorizada

O usuário identificou que os estados ainda divergiam entre Excel e Painel e
pediu a correção seguida das próximas etapas e configurações. A implementação
na branch `fix/estado-unico-consulta-mensal` usa a pendência mensal como referência
única, protege o histórico e adiciona atualização automática do Painel.
O usuário autorizou em 27/11/2026 a publicação desta etapa na branch
`teste/controle-basico-linux`, usada pelos atualizadores com backup.
Também foi preparada a consulta separada **⋯ → Consultar meses antigos**, sem
ampliar a seleção rápida. A referência final dos botões −1/+1 continua pendente.
Detalhes e validação em
[ESTADO_UNICO_E_CONSULTA_MENSAL.md](ESTADO_UNICO_E_CONSULTA_MENSAL.md).
As próximas entregas da base de conhecimento e IA estão organizadas em
[BASE_CONHECIMENTO_PLANO.md](BASE_CONHECIMENTO_PLANO.md), ainda sem funcionalidades
de IA ativas. Novas alterações permanecem sem publicação automática.

## Seleção de aviso e atalho da ficha — publicação autorizada

Na branch `fix/aviso-selecionado-atalho-ficha`, Alterar Aviso abre o cartão
selecionado pela borda azul, usando seu ID, em vez do primeiro aviso da lista.
Sem seleção de um aviso editável, o botão fica desabilitado. Trocar o aviso no
formulário também atualiza a seleção do cartão; cancelar não grava alterações.
O atalho Abrir ficha mantém sua função e identificação do cliente, com texto
menor, fundo transparente e sem moldura. Apenas o frontend foi alterado, sem
mudanças no banco, na API ou nas configurações. O usuário autorizou em
27/11/2026 a publicação na branch `teste/controle-basico-linux`, usada pelos
atualizadores existentes com backup.

Validação: TypeScript/Vite aprovados e 14 cenários de navegador conferidos
(12 existentes de fichas, cartões, arrasto e exclusão; duas regressões novas
de edição do aviso selecionado). Os dois cenários novos foram reexecutados
depois do ajuste do nome do diálogo usado pelo teste. Todos os dados são fictícios,
em PostgreSQL descartável criado em `127.0.0.1:5433`; nenhum banco de uso foi acessado.

## Versão inicial 0.0.1 e separação do lote

O usuário definiu a versão atual como 0.0.1, ainda em desenvolvimento, e pediu
a revisão do README e a política de patches/minors. A branch `patch/versao-0-0-1`
registra essa base e inclui somente a correção de Salvar ficha fixo no rodapé,
com sucesso/erro visíveis, extraída do lote validado `33a019f`. A publicação
desse patch está autorizada pela nova regra. Os manifests e metadados de raiz
dos lockfiles passam a refletir a mesma versão, sem trocar dependências.

A funcionalidade de arrastar clientes no Excel continua preparada na branch
`minor/0-1-0-ordem-excel`, com publicação autorizada pelo usuário como minor 0.1.0.
A base de conhecimento e IA continuam futuras. A fase do produto segue sendo
desenvolvimento, mesmo com verificações automatizadas e a branch de distribuição
com nome histórico `teste/controle-basico-linux`.

Validação da 0.0.1: 73 testes de backend aprovados, 18 cenários de fichas e
cadastro único verificados no Chromium, TypeScript/Vite aprovados, versões dos
manifests e lockfiles consistentes e dependências preservadas. O cenário de
homônimos foi reexecutado após a suíte de backend preparar os dados fictícios
de importação necessários. O botão fixo foi conferido em 1440 px e 390 px, com
erro e nova tentativa. A preparação usa somente PostgreSQL descartável em
`127.0.0.1:5433`, sem acessar bancos do usuário ou da empresa.

## Minor 0.1.0 — publicação autorizada

Após separar e publicar o patch 0.0.1 (`9db1493`, tag `v0.0.1`), o arrasto das
linhas do Excel foi isolado na branch `minor/0-1-0-ordem-excel`. A implementação
de aplicação é idêntica à validada em `33a019f`; os testes do rodapé e da ordem
foram separados em arquivos próprios. VERSION, manifests e metadados de raiz
dos lockfiles indicam 0.1.0 somente nessa branch preparada. Não houve alteração
das dependências. O usuário autorizou a publicação dessa minor na branch
`teste/controle-basico-linux`.

Verificações após separar: código de aplicação igual ao lote original validado,
consistência da versão 0.1.0, dependências preservadas, quatro cenários de rodapé
e arrasto aprovados e TypeScript/Vite aprovados. A entrega usa a mesma branch
de distribuição e os atualizadores existentes com backup.

Validação da 0.4.0: [113 testes do backend, 98 cenários do navegador e 11 testes de backup aprovados](VALIDACAO_FERRAMENTAS_SUPORTE_0_4_0.md).

Validação da 0.4.1: [build e 30 cenários de navegador aprovados](VALIDACAO_XML_IDENTIDADE_0_4_1.md).

Validação da 0.4.2: [122 testes do backend, 11 cenários do navegador e builds aprovados](VALIDACAO_GEMINI_0_4_2.md). O usuário confirmou IA e identificação do CNPJ; o teste real de baixar XML ficou para quando houver uma chave disponível.
