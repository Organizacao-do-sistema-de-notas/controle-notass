# Controle de Notas

**Versão 0.7.1 · Em desenvolvimento.**

O patch **0.7.1** corrige a retirada mensal: **Retirar do mês**, no Painel e no
Excel, remove apenas a participação na competência escolhida. Cadastro, vínculos
e outros meses permanecem disponíveis; incluir novamente recupera os dados do
registro. Também corrige a checkbox e a interação da logo na entrada e usa a
senha com placeholder **Não vale AA**.
[Retirada mensal](EXCLUSAO_CLIENTES.md) · [Validação](VALIDACAO_RETIRADA_LOGIN_0_7_1.md).


A minor **0.7.0** prepara contas, sessões, permissões e auditoria, agora com a
tela de entrada conforme o exemplo enviado: duas colunas, identidade azul,
leão e marca **Master Suporte**, com conexões animadas ao fundo à esquerda.
Login por nome ou e-mail opcional, cadastro pelo administrador, troca obrigatória
da senha inicial e saída estão conectados ao backend. Perfis atuais mantidos.
A entrada está em `/login`; o modo de preparação ainda não exige login global,
para permitir cadastrar o administrador e planejar a ativação. Cadastro de equipe
e auditoria visual aguardam seus exemplos. Publicação autorizada pelo usuário
em 09/12/2026 na distribuição `teste/controle-basico-linux`, tag `v0.7.0`.
[Contrato e ativação](AUTENTICACAO_AUDITORIA.md) ·
[Validação da tela](VALIDACAO_TELA_LOGIN_0_7_0.md).

O patch **0.6.2** corrige a busca automática da IA: descreva o problema em
qualquer tela e o backend procura nas anotações cadastradas, sem abrir uma nota
nem selecionar um sistema. A busca inclui as notas antigas sem classificação.
**Todos os sistemas (busca automática)** é a opção inicial; escolher um produto
apenas refina a consulta. Fontes mostram estado e sistema; rascunhos continuam
como sugestões a verificar. [Consulta](CONSULTA_IA_ANOTACOES.md) e
[validação direcionada](VALIDACAO_BUSCA_AUTOMATICA_IA_0_6_2.md).

O patch **0.6.1** libera a consulta de NF-e após trocar para um certificado que
não informe UF. O campo UF do cliente foi retirado: o backend usa a UF do
certificado quando disponível e omite o campo opcional na consulta nacional
quando ausente. O status informa quando está pronto e a senha padrão aparece
com oito pontos escuros, sem expor seu valor. Em Ideias, o seletor Mover para
sai dos cartões; arraste e edição da coluna continuam disponíveis.

A minor **0.6.0** acrescenta a busca de anotações pelo assunto da pergunta: prioriza
revisadas relevantes e usa rascunhos como sugestões a verificar quando falta uma
orientação revisada adequada. A busca separa Master Blue, Master Web e MasterNew,
com sistema escolhido no painel ou identificado pela anotação aberta/pergunta.
A interface identifica os rascunhos como sugestões não verificadas. Publicação
autorizada pelo usuário em 05/12/2026 na distribuição `teste/controle-basico-linux`,
tag `v0.6.0`. Guia:
[CONSULTA_IA_ANOTACOES.md](CONSULTA_IA_ANOTACOES.md).

O patch **0.5.3** simplifica as anotações: Descrição / solução concentra o
procedimento, Erro apresentado ou sintomas descreve o problema e Sistema oferece
Master Blue, Master Web e MasterNew. Etapas, Solução separada e Versão aplicável
saem do formulário. Textos antigos são reunidos na descrição ao editar, com o
original mantido no histórico. Cadastros antigos com sistema indefinido precisam
ser classificados ao editar; o sistema não é escolhido automaticamente.

O patch **0.5.2** corrige a ligação entre a anotação aberta e a IA: a próxima
pergunta identifica a nota e sua revisão, e o backend fornece o procedimento
completo salvo. O painel mostra a referência e as fontes da resposta. Rascunhos
abertos podem ser lidos como rascunhos, mantendo seu estado. Trocar, editar ou
limpar a seleção atualiza o contexto; sair da tela remove a referência ativa.
Naquela versão, a consulta geral por Contexto técnico usava apenas notas revisadas; o comportamento atual está descrito no guia da 0.6.2.

O patch **0.5.1** reorganiza as ações das anotações: Excluir ao lado de Nova
anotação, histórico como ícone e Editar à direita. Os dados técnicos ficam
recolhidos em Informações da anotação. A exclusão acompanha a seleção carregada.
Naquela versão ainda não havia busca pelo texto da pergunta; essa limitação foi corrigida na 0.6.2.

A minor **0.5.0** acrescenta criação e edição de anotações na tela do Suporte,
com histórico de revisões e importação de textos com prévia. O lote privado de
05/12/2026 contém duas anotações novas e o manifesto completo, que atualiza a
anotação parcial conservando sua versão anterior. Aplicação dos textos na
instalação Windows pendente da atualização e importação local. Publicação autorizada
pelo usuário em 05/12/2026 na branch `teste/controle-basico-linux`, tag `v0.5.0`.
Guia: [EDICAO_ANOTACOES.md](EDICAO_ANOTACOES.md).

O patch **0.4.2** atualiza o modelo padrão do Gemini para `gemini-3.5-flash-lite`.
O Google recusou `gemini-2.5-flash-lite` para novos usuários, embora ele ainda aparecesse
no catálogo. O usuário confirmou o funcionamento do 3.5 Flash Lite na instalação.
O assistente mostra o modelo efetivo e permite atualizar essa informação sem
apagar a conversa. Os erros distinguem modelo indisponível, credencial e cota.

O patch **0.4.1** aproxima o Download XML da referência visual: seleção nativa
no computador como padrão, CNPJ identificado automaticamente após escolher o
certificado e informar a senha (ou usar a senha padrão do servidor), formulário
com status ao lado. O menu do Suporte usa azul, cantos retos, leão provisório e
ornamentos de circuito/engrenagem conforme a ferramenta aberta. A senha única
fica em `CERTIFICADO_SENHA_PADRAO` no `.env.docker` da instalação.

A minor **0.4.0** acrescenta o menu lateral de suporte, o assistente persistente
(OpenAI principal, Gemini e Claude), o cadastro/vínculo AnyDesk/RustDesk, o
Download XML pela SEFAZ e o Kanban de ideias. Publicação autorizada pelo usuário
em 04/12/2026 na branch `teste/controle-basico-linux`, com a tag `v0.4.0`.
Configuração privada, limites e escopo em
[FERRAMENTAS_SUPORTE.md](FERRAMENTAS_SUPORTE.md). IA e FTP dependem das credenciais
configuradas no backend; nenhuma consulta fiscal real foi feita no desenvolvimento.

O patch **0.3.2** corrige a leitura das quebras de linha do Excel nas anotações
de Problemas.xlsx, incluindo as já importadas. Não é preciso reimportar os dados.
Também deixa Acessar ↗ arredondado e sem moldura, mantendo a cor laranja.

O patch **0.3.1** reorganiza as ações dos cartões do Painel: histórico em ícone
ao lado do nome, Criar/Editar mensagem à esquerda e Acessar ↗ laranja à direita.
Na 0.3.1, Acessar ficou reservado ao cadastro e vínculo dos IDs remotos; a 0.4.0 ativa a lista por cliente.

A minor **0.3.0** teve a publicação autorizada em 03/12/2026. Ela acrescenta
a navegação entre Suporte e Controle no topo e a consulta das anotações em Suporte.
A minor 0.2.0 já publicada contém o backend de anotações e o importador.
Detalhes da interface em [SUPORTE_E_NAVEGACAO.md](SUPORTE_E_NAVEGACAO.md) e do
backend em [BACKEND_ANOTACOES.md](BACKEND_ANOTACOES.md).

O patch **0.1.3** melhora a seleção de clientes na inclusão mensal do Painel,
com resultados filtrados durante a digitação.
A minor **0.1.0** acrescentou a ordenação dos clientes no Excel; a numeração
inicial do projeto foi estabelecida na **0.0.1**.

Sistema para acompanhar pendências mensais de clientes e contabilidades nas
visualizações Excel e Painel, com cadastro único, fichas, avisos e históricos.
O produto ainda não entrou em uma fase formal de testes de uso/homologação.
Os testes automatizados existentes fazem parte do desenvolvimento.

## Versões e publicação

A versão inicial definida pelo usuário é **0.0.1**. [VERSION](VERSION), os manifests
de frontend/backend e os respectivos lockfiles indicam a versão deste checkout,
atualmente **0.6.1**, publicada na branch de distribuição após autorização do usuário.

| Entrega | Exemplo | Regra combinada |
| --- | --- | --- |
| Patch: correção ou ajuste de usabilidade sem funcionalidade nova | 0.1.0 → 0.1.1 | Implementar, validar e publicar sem perguntar novamente; fornecer os comandos de atualização |
| Minor: funcionalidade nova | 0.1.0 → 0.2.0 | Preparar e validar a entrega; perguntar antes de publicar |

Lotes mistos são separados. A segurança das atualizações será revista quando o
projeto avançar; as proteções existentes de dados e backup continuam em uso.
Regras completas em [VERSIONAMENTO.md](VERSIONAMENTO.md) e entregas em
[CHANGELOG.md](CHANGELOG.md).

O código é distribuído pela branch `teste/controle-basico-linux`, nome histórico
usado pelos atualizadores. A fase do produto continua sendo desenvolvimento.
O assistente publica no GitHub; a instalação é atualizada quando o usuário
executa o comando em seu computador.

## Funcionalidades atuais

- **Áreas do sistema:** Suporte e Controle no topo, com a área
  aberta destacada e lembrada ao recarregar. Painel e Excel ficam em Controle.
  Sair do controle protege rascunhos e bloqueia a troca durante gravações.
- **Suporte:** pesquisa progressiva, filtros de tipo/revisão,
  paginação e leitura integral das anotações salvas, incluindo rascunhos importados.
  Textos e etapas aparecem como conteúdo; rascunhos permanecem identificados.
  A leitura das anotações de Problemas.xlsx interpreta as marcas de quebra de
  linha do Excel, preservando parágrafos e os dados originais no banco.
- **Ferramentas de suporte:** IA que conserva conversa ao trocar de tela,
  com três provedores; acesso remoto com vários equipamentos por cliente e vínculo
  posterior; XML por certificado A1 com CNPJ identificado e relatório por chave;
  Kanban com as cinco etapas definidas pelo usuário. Os cadastros e o quadro
  persistem no PostgreSQL. Detalhes em [FERRAMENTAS_SUPORTE.md](FERRAMENTAS_SUPORTE.md).
- **Cadastro único:** Excel, Painel, fichas e menu Clientes usam o mesmo ID.
  Nome, apelidos e informações adicionais são compartilhados.
- **Lista mensal do Excel:** clientes mensais aparecem todos os meses. Os demais
  aparecem nos meses em que forem incluídos. Incluir Cliente escolhe um cadastro
  existente; novos cadastros são feitos no menu Clientes.
- **Estado mensal único:** alterar no Excel ou no Painel atualiza o mesmo cliente
  e competência. OK corresponde a Concluído e Aguardando a Aguardando cliente.
- **Fichas:** frequência, contabilidade, apelidos, anotações, informações adicionais,
  modelo manual de mensagem, procedimentos e histórico. Salvar ficha e o resultado
  da gravação ficam sempre visíveis no canto inferior direito do rodapé.
- **Painel:** estados, mensagens e históricos, indicadores ocultáveis pelo olho
  ao lado de Atualizar e cartões arrastáveis com ordem salva para todos os meses.
  O histórico abre pelo ícone ao lado do nome, identificado ao passar o mouse.
  Criar/Editar mensagem fica à esquerda; Acessar ↗ fica reservado à direita
  para a futura escolha de acesso por AnyDesk ou RustDesk.
  Incluir cliente + filtra cadastros existentes enquanto digita por nome, apelido
  ou número, sem diferenciar acentos ou maiúsculas. Escolha o cliente na tabela
  antes de incluir; uma nova pesquisa limpa a seleção anterior e mantém os outros
  campos preenchidos. Novos clientes e contabilidades
  são cadastrados pelo menu superior ⋯. Estados e filtro têm cores destacadas;
  cartões concluídos recebem contorno verde. Ao alterar o estado ou atualizar o
  mesmo mês, os cartões permanecem visíveis durante a consulta dos dados.
- **Avisos:** clique no cartão para selecionar pela borda azul, depois altere ou
  exclua o aviso selecionado. Arrastar muda a ordem. Xaxim Gás é permanente.
- **Arrasto sem ícones:** clientes do Excel, cartões do Painel e avisos se movem
  pelo próprio quadro com o mouse. No toque, arraste pelo nome ou título; no
  teclado, foque a linha/cartão e use as setas para cima ou para baixo.
- **Mercados:** Bom dia filial, Bom dia Matriz e Compre bem têm controle fixo
  mensal de Pendente/Concluído, separado da lista comum de clientes.
- **Meses:** seleção rápida com o mês atual, seis anteriores e seis posteriores,
  e botões −1/+1. **⋯ → Consultar meses antigos** permite consultar outros períodos.
- **Retirada mensal:** Retirar do mês no Painel e no Excel preserva cadastro e
  outros meses; incluir novamente recupera o registro. Ações destrutivas têm
  confirmação central com Cancelar ao lado.
- **Compartilhamento:** os computadores conectados à mesma API recebem atualizações,
  com proteção contra edição concorrente e preservação de rascunhos.

**Incluído na 0.1.0:** arrastar as linhas de clientes no Excel, com ordem
própria para todos os meses e computadores, preservando filtros e rascunhos.
Essa minor teve a publicação autorizada pelo usuário. Detalhes e validação em
[SALVAR_FIXO_E_ORDEM_EXCEL.md](SALVAR_FIXO_E_ORDEM_EXCEL.md).

O backend textual da base de conhecimento foi incluído na 0.2.0: anotações
gerais ou por cliente, procedimentos, erros/soluções, revisões e busca contextual.
O importador de rascunhos e o comando para Windows local estão documentados em
[IMPORTACAO_ANOTACOES_WINDOWS.md](IMPORTACAO_ANOTACOES_WINDOWS.md). A aplicação
dos dados depende da atualização e execução no Windows. A consulta na página
Suporte está incluída na 0.3.0; cadastro/edição pela página, anexos, AnyDesk e
assistente de IA ficam para próximas entregas. O plano está em
[BASE_CONHECIMENTO_PLANO.md](BASE_CONHECIMENTO_PLANO.md).

## Atualizar uma instalação existente

Salve os formulários abertos e use a pasta já instalada. Os scripts fazem backup
e atualizam backend e frontend juntos, preservando `.env.docker`, portas, projeto
e volume. Arquivos locais modificados ou uma branch divergente interrompem a
operação para evitar descarte.

### Windows — PowerShell

Com Docker Desktop iniciado em Linux containers:

```powershell
Set-Location "D:\Projetos\controle-notass"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\ATUALIZAR-WINDOWS.ps1
```

### Linux — terminal Bash

```bash
cd "/home/guigostoso/controle-notas-xubuntu" &&
bash ./ATUALIZAR-LINUX.sh
```

Ao final, confira o backup concluído, o schema atualizado, os serviços saudáveis
e o commit informado pelo script. Recarregue a página com **Ctrl+F5** e continue
usando o endereço habitual da instalação. A versão do checkout pode ser lida
com `Get-Content .\VERSION` no PowerShell ou `cat VERSION` no Bash.

Se o atualizador ainda não existir em um checkout antigo, siga
[ATUALIZACAO_WINDOWS.md](ATUALIZACAO_WINDOWS.md) ou
[ATUALIZACAO_LINUX.md](ATUALIZACAO_LINUX.md).

## Ambiente e primeira instalação

O ambiente padrão de desenvolvimento usa **Node 24**, **React/Vite**, **Express/Prisma**
e **PostgreSQL 17**, todos em containers. As fichas individuais de clientes já estão
incluídas. Não é necessário instalar Node, PostgreSQL ou Chromium no Windows.

Para instalar no **Xubuntu por comandos**, clonando a branch de instalação com
um banco local vazio, siga [LEIA-ME-LINUX.md](LEIA-ME-LINUX.md).

O escopo atual e o roteiro para concluir a versão básica estão em
[FECHAMENTO_CONTROLE_NOTAS.md](FECHAMENTO_CONTROLE_NOTAS.md). A revisão de
02/12/2026 e a conferência curta nos computadores estão em
[REVISAO_CONTROLE_BASICO_0_1_3.md](REVISAO_CONTROLE_BASICO_0_1_3.md).

A etapa com publicação autorizada unifica o estado mensal de Excel e Painel e acrescenta
**⋯ → Consultar meses antigos**, mantendo a seleção rápida com 13 meses.
Comportamento e validação em
[ESTADO_UNICO_E_CONSULTA_MENSAL.md](ESTADO_UNICO_E_CONSULTA_MENSAL.md).

Para atualizar uma instalação Linux existente com backup, seguir
[ATUALIZACAO_LINUX.md](ATUALIZACAO_LINUX.md). A validação do lote está em
[VALIDACAO_ATUALIZACAO_LINUX.md](VALIDACAO_ATUALIZACAO_LINUX.md).
Para atualizar a instalação existente em `D:\Projetos\controle-notass`, usar
[ATUALIZACAO_WINDOWS.md](ATUALIZACAO_WINDOWS.md), com backup e Docker Desktop local.

Se recebeu o pacote privado com backup do Codex, siga
[LEIA-ME-WINDOWS.md](LEIA-ME-WINDOWS.md) e execute `INICIAR-WINDOWS.bat`.
Esse caminho restaura os dados em um banco local vazio e gera a configuração
local automaticamente. As instruções abaixo também permitem começar com um
checkout e banco novos, sem os dados do pacote.

## Primeira configuração no Windows

Instale Git e Docker Desktop, ative o backend WSL 2 e use **Linux containers**.
Com o Docker Desktop iniciado, abra o PowerShell na raiz do repositório:

```powershell
if (!(Test-Path .env.docker)) { Copy-Item .env.docker.example .env.docker }
# Edite .env.docker e escolha uma senha exclusiva para o banco local.
docker compose --env-file .env.docker config --quiet
```

O `.env.docker.example` contém apenas valores fictícios. `.env.docker` não vai para
o Git nem para as imagens. Use letras, números, `_` e `-` na senha local, pois ela
é interpolada em uma URL. Não use credenciais da empresa ou de produção.

## Iniciar um checkout novo para desenvolvimento

Para atualizar uma instalação com dados existentes, use os atualizadores com
backup apresentados acima. O comando abaixo serve à inicialização do ambiente
de desenvolvimento já configurado.

```powershell
docker compose --env-file .env.docker up --build -d --wait
```

Abra http://localhost:5173. A API responde em http://localhost:3000.
Se as portas estiverem ocupadas, altere `FRONTEND_PORT` e `API_PORT` em `.env.docker`
e execute novamente o comando. O endereço da API usado pelo navegador acompanha
`API_PORT` automaticamente.

O Compose espera o PostgreSQL ficar disponível, aplica as migrações existentes
com `prisma migrate deploy --config prisma7.config.ts` e inicia o backend. O
frontend só inicia depois que a API consegue consultar clientes no banco. As migrações incluem
`20261112220000_ficha_cliente`, `20261113090000_importacao_confere` e
`20261114180000_excel_compartilhado`.
Não são executados `migrate reset` ou `db push`.

| Componente | Endereço e persistência |
| --- | --- |
| Frontend | Publicado apenas em loopback, porta 5173 por padrão |
| Backend | Publicado apenas em loopback, porta 3000 por padrão |
| Banco de desenvolvimento | `db:5432/controle_notas`, sem porta publicada no Windows; volume `postgres_data` |
| Banco de testes | Processo separado, descartável e sem portas publicadas; nunca usa o volume de desenvolvimento |

A `DATABASE_URL` do backend é montada pelo Compose com o host `db`. O `.env` da
raiz e suas URLs não são copiados ou reutilizados dentro dos containers.
`VITE_API_URL` usa `http://localhost:<API_PORT>`: quem acessa a API é o navegador do
Windows, que não resolve o nome interno `backend` do Docker.

## Desenvolvimento diário

Edite normalmente `backend/src` e `frontend/src`. Os fontes são montados em modo
somente leitura nos containers; tsx e Vite recarregam as alterações. Polling fica
habilitado para detectar edições pelo Windows. `node_modules` e Prisma Client são
Linux e permanecem nas imagens, separados dos arquivos locais do Windows.

Depois de mudar dependências, schema, migrações ou configuração de build, execute
novamente `up --build -d --wait`. Os builds instalam com `npm ci`, geram o Prisma
Client, verificam o TypeScript do backend e compilam o frontend. Mantenha os dois
`package-lock.json` atualizados junto com seus manifests.

Ao ampliar o schema, acrescente uma migration versionada e revise o SQL antes de
aplicar. Não edite migrações já aplicadas. Valide a atualização no perfil de testes
e faça backup antes de atualizar um banco com dados que precisam ser preservados.
A suíte atual cobre a atualização da base anterior à ficha; ao acrescentar novas
migrações, atualize também as expectativas de migração dos testes.

## Backup do servidor

No notebook/servidor Linux, execute `bash ./BACKUP-LINUX.sh`. Se o banco estiver
no Windows, execute `BACKUP-WINDOWS.bat`. O PostgreSQL precisa estar em execução.
Cada cópia gera uma pasta privada em `backups/`, com arquivo PostgreSQL custom e
checksum, sem interromper a API. Essa pasta é excluída do Git e das imagens.
Guarde uma cópia externa. Veja [BACKUP_SERVIDOR.md](BACKUP_SERVIDOR.md) para uso,
verificações, destino alternativo e cuidados na recuperação.

## Testar tudo em containers

Execute em outro terminal, usando um nome de projeto separado:

```powershell
docker compose --env-file .env.docker -p controle-notas-tests --profile test up --build --abort-on-container-exit --exit-code-from tests test-db tests
```

O código de saída representa o resultado dos testes. Este comando executa apenas
`tests` e sua dependência `test-db`, sem iniciar ou alterar os serviços de trabalho:

1. Cria PostgreSQL separado em memória (`tmpfs`), com credenciais fictícias.
2. Aplica as quatro migrações antigas, cria dados fictícios e aplica as migrações da ficha, de importação e do Excel compartilhado.
3. Executa a suíte de integração do backend.
4. Inicia backend e Vite próprios e executa a suíte de interface no Chromium.
5. Encerra os serviços de teste quando o executor termina.

O Chromium é instalado na imagem de testes a partir dos pacotes verificados do
Debian. Não depende de navegador instalado no Windows nem faz download de um
navegador durante a execução dos testes. Os serviços compartilham um namespace
privado: o PostgreSQL de testes escuta apenas em `127.0.0.1:5433`, preservando as
proteções existentes das suítes. A rede de testes é interna e não publica portas.
Não é necessário flexibilizar as proteções para aceitar URLs externas.

O banco descartável perde seu conteúdo ao parar; o volume do banco de trabalho
permanece separado. Para remover os containers de teste após a execução:

```powershell
docker compose --env-file .env.docker -p controle-notas-tests --profile test down
```

Os testes incluem fichas, apelidos, procedimentos, históricos, sincronização de
estados entre Excel e Painel, concorrência, rascunhos, erros de rede, navegação,
avisos, exclusões, meses antigos e mercados fixos. Eles usam dados fictícios em
banco descartável; não devem apontar para um banco em uso. Veja também
[VALIDACAO_PR1.md](VALIDACAO_PR1.md) e [VALIDACAO_DOCKER.md](VALIDACAO_DOCKER.md).

As gravações de status, responsável, observação e mensagem no Painel registram o
valor anterior efetivo dentro da transação. Repetir o mesmo valor não duplica o
histórico; duas criações da mesma pendência retornam uma criação e o conflito 409
com o ID já existente. Leituras de histórico usam data e ID para desempatar eventos.
Veja [VALIDACAO_PAINEL_BASICO.md](VALIDACAO_PAINEL_BASICO.md).

## Builds no ambiente Codex

No Codex, o proxy HTTPS fornece uma CA própria. Use o override opcional para
montá-la somente durante o build, sem copiá-la para as imagens:

```bash
docker compose --env-file .env.docker -f compose.yaml -f compose.codex.yaml up --build -d --wait
docker compose --env-file .env.docker -p controle-notas-tests -f compose.yaml -f compose.codex.yaml --profile test up --build --abort-on-container-exit --exit-code-from tests test-db tests
```

O override usa `CODEX_PROXY_CERT`, fornecido pelo ambiente. Ele não é necessário
no Docker Desktop comum. TLS e verificações de assinatura/checksum continuam
habilitados. O arquivo de CA não é versionado nem fica nas camadas das imagens.

## Preparar importação do Confere

O importador é uma CLI de simulação por padrão, usando os códigos de origem para
não duplicar cadastros. Arquivos reais ficam em `backend/importacoes/`, fora do
Git e das imagens. A aplicação exige `--aplicar` e só aceita os destinos locais
previstos pelo projeto. Veja [backend/IMPORTACAO_CONFERE.md](backend/IMPORTACAO_CONFERE.md)
para regras, prévia, mapeamentos e os cuidados para preservar fichas existentes.

## Encontrar clientes por apelido

Em **Excel → Fichas dos Clientes**, digite a pesquisa e escolha **Nome e apelidos**,
**Somente nome** ou **Somente apelidos**. Para adicionar os nomes usados pela equipe,
abra a ficha, preencha **Outros nomes para pesquisa**, um por linha, e salve. A busca
ignora maiúsculas, acentos e espaços repetidos. Os códigos do Confere aparecem na
lista para diferenciar cadastros com nomes iguais.

## Gerenciar clientes e contabilidades

Abra o botão **⋯** no canto superior direito e escolha **Clientes** ou
**Contabilidades**. A lista de clientes inclui ativos e inativos, com pesquisa
por nome, apelido ou código do Confere e filtros por situação e contabilidade.

Selecione um cliente para editar seu nome, situação ou contabilidade. Também
é possível criar uma contabilidade no próprio formulário e selecioná-la antes
de salvar o cliente. Trocas e remoções de contabilidade ficam no histórico;
as anotações, apelidos, procedimentos e pendências existentes são preservados.

Em **Contabilidades**, cadastre ou edite o nome de um escritório mantendo os
clientes vinculados. Os nomes já registrados nos históricos são preservados.
Excel, fichas e menu Clientes utilizam um único cadastro. Criar ou alterar um
cliente em uma tela disponibiliza o mesmo cliente nas outras, com o mesmo ID.
Nome, apelidos e informações adicionais são compartilhados automaticamente.
Veja [CADASTRO_UNICO.md](CADASTRO_UNICO.md).

Na ficha individual, fechar, trocar de cliente ou substituir uma edição de
procedimento pede confirmação quando há texto não salvo. Cancelar a confirmação
mantém o rascunho; salvar a ficha e salvar o procedimento continuam ações separadas.
O navegador também é avisado de alterações pendentes ao tentar recarregar a página.

## Informações adicionais e controle compartilhado

O botão **?**, à direita da observação mensal, abre a caixa com as particularidades
do cliente. Use **Alterar** para editar e **Salvar** para confirmar. Fechar pede
confirmação quando houver texto não salvo. As mesmas informações ficam na ficha
e no formulário Alterar Cliente. As observações são mensais; as informações
adicionais da ficha são permanentes.

Os dados da visão Excel agora ficam no PostgreSQL: clientes incluídos, nomes,
apelidos, informações adicionais, avisos, status e observações de todos os meses.
Os computadores conectados à mesma instância recebem as atualizações automaticamente.
A edição concorrente do mesmo campo exige revisão, sem sobrescrita silenciosa.

Na primeira abertura após atualizar, use **Importar dados deste navegador** para
trazer os registros locais antigos. A importação copia somente dados ausentes:
se o banco já tiver um valor diferente, ele é mantido e a divergência é mostrada.
Os originais do navegador não são apagados nem atualizados por essa operação.
Faça isso nos navegadores que tenham registros próprios, revisando as divergências.
O botão **Baixar cópia dos dados locais** exporta os originais para um JSON privado.

Preferências de visualização/mês e a identificação da importação permanecem locais.
Cada cliente tem uma ficha identificada pelo mesmo ID usado no Excel e no Painel.
A presença na lista mensal segue a frequência ou a inclusão explícita naquele
mês. A ordem da lista e o nome não definem a identidade da empresa. Xaxim Gás
permanece disponível; os três mercados usam o controle fixo separado.

O backup PostgreSQL inclui também o controle Excel compartilhado, os avisos e
os históricos. As migrações existentes são mantidas e novas mudanças de schema
devem ser aditivas e verificadas em banco isolado.
Veja [COMPARTILHAMENTO_EXCEL.md](COMPARTILHAMENTO_EXCEL.md) para instalação,
importação e acesso entre o notebook e o computador principal.

## Diagnosticar

```powershell
docker compose --env-file .env.docker ps
docker compose --env-file .env.docker logs --tail 100 backend frontend db
docker compose --env-file .env.docker exec backend ./node_modules/.bin/prisma migrate status --config prisma7.config.ts
docker compose --env-file .env.docker exec backend ./node_modules/.bin/tsc --noEmit
docker compose --env-file .env.docker exec frontend npm run build
docker compose --env-file .env.docker exec db psql -U controle_notas -d controle_notas
```

Comandos como `docker compose config` sem `--quiet` podem mostrar a senha resolvida;
não compartilhe essa saída. Se mudar `POSTGRES_PASSWORD` em um volume já existente,
o PostgreSQL não altera a senha automaticamente. Mantenha a senha original ou
altere-a explicitamente no banco; não remova o volume para contornar o erro.

## Parar e preservar os dados

```powershell
docker compose --env-file .env.docker down
docker compose --env-file .env.docker up -d --wait
```

O volume nomeado `postgres_data` mantém os dados após recriar os containers. Não
use `down --volumes` se quiser manter o banco. Mantenha o mesmo nome de projeto
Compose para reutilizar seu volume. Persistência em volume não substitui backup.

Esta configuração é para desenvolvimento local; autenticação e implantação em
produção continuam fora desta etapa. Não aponta para Confere Cópias ou bancos
externos. O código para atualização é publicado no GitHub, na branch combinada.
A publicação de imagens em registros e a implantação em produção ficam para
etapas futuras.

A minor 0.4.0 inclui também a migração aditiva `20261204010000_ferramentas_suporte`; o conjunto completo passa a 17 tabelas. Os backups verificam os quatro novos conjuntos junto com os dados anteriores.

Validação da 0.4.0: [113 testes do backend, 98 cenários do navegador e 11 testes de backup aprovados](VALIDACAO_FERRAMENTAS_SUPORTE_0_4_0.md).

Validação da 0.4.1: [build e 30 cenários de navegador aprovados](VALIDACAO_XML_IDENTIDADE_0_4_1.md).

Validação da 0.4.2: [122 testes do backend, 11 cenários do navegador e builds aprovados](VALIDACAO_GEMINI_0_4_2.md). O usuário confirmou IA e identificação do CNPJ; o teste real de baixar XML ficou para quando houver uma chave disponível.

Validação da 0.5.0: [129 testes do backend, 117 cenários do navegador e builds aprovados](VALIDACAO_EDICAO_ANOTACOES_0_5_0.md).

Validação da 0.5.1: [build, 33 cenários de navegador e teste contextual da IA aprovados](VALIDACAO_ANOTACOES_0_5_1.md).

Validação da 0.5.2: [136 testes de backend, 36 cenários de navegador e builds aprovados](VALIDACAO_IA_ANOTACAO_0_5_2.md).

Validação da 0.5.3: [139 testes de backend, 27 cenários de navegador e builds aprovados](VALIDACAO_FORMULARIO_0_5_3.md).

Validação da minor 0.6.0: [148 testes de backend, 40 cenários de navegador e builds aprovados](VALIDACAO_PRIORIDADE_IA_0_6_0.md).

Validação da 0.6.1: [150 testes do backend, 20 cenários de navegador e builds aprovados](VALIDACAO_XML_RETENTATIVA_0_6_1.md).
