# Histórico de versões

## 0.7.1 — 10/12/2026

- Corrige o botão do controle mensal: **Retirar do mês** substitui Excluir cliente no Painel e no Excel, apresenta somente as linhas/cartões exibidos e altera apenas a competência escolhida. Cadastro, ficha, vínculos, outros meses, status, mensagens e históricos são preservados.
- Reincluir pelo controle recupera a mesma pendência com seus dados anteriores. Retirada é idempotente, respeita as permissões do controle e registra a autoria da sessão. Edições atrasadas não reativam o registro; rascunhos locais continuam disponíveis para cópia.
- Migração aditiva com data de retirada na pendência e eventos de retirada/reinclusão no histórico. Não restaura automaticamente cadastros excluídos globalmente antes desta correção.
- Logo da entrada sem seleção, arraste ou interação de clique; fundo mantém o efeito ao passar o mouse. Renderização do leão deixa de misturar camadas com o canvas.
- Corrige a altura/foco da checkbox e usa o placeholder de senha confirmado: **Não vale AA**. Nome mantém **Quem é a lenda tentando entrar?**.
- Validação direcionada: 12 casos Node e dez cenários de navegador, TypeScript de backend/frontend e build. Banco isolado com dados fictícios; sem executar a suíte completa. Publicação pela autorização permanente de patches, distribuição `teste/controle-basico-linux`, tag `v0.7.1`.

## 0.7.0 — 09/12/2026

- Tela de entrada conforme o exemplo do usuário: leão e marca Master Suporte, apresentação à esquerda e formulário à direita, com azul/ciano e fundo animado de pontos/conexões. Layout adapta ao celular e respeita movimento reduzido.
- Login real, mostrar senha, persistência da sessão e ajuda para redefinição pelo administrador. Janela obrigatória de escolha da senha inicial, retorno após sessão encerrada, usuário atual e Sair no topo.
- Credenciais enviadas por todos os clientes da API. A opção de manter conectado preserva o limite de 12 horas; cookie de sessão quando desmarcada, com expiração quando marcada.

- Backend de login por nome ou e-mail opcional, sessão por cookie HttpOnly, logout, troca de senha, cadastro administrativo e bloqueio/alteração de contas.
- Cadastro feito pelo administrador com senha provisória; a pessoa escolhe sua senha no primeiro acesso. Contas sem e-mail são aceitas e podem usar somente o nome como login. Nome e e-mail da mesma conta compartilham o limite de falhas.
- Perfis iniciais Administrador, Suporte e Consulta, mantidos por orientação do usuário e conferidos no backend. Inicialização do primeiro administrador somente em terminal local; sem conta ou senha padrão.
- Senhas scrypt com sal aleatório, tokens armazenados por hash, limite de tentativas persistente e revogação por alteração da conta/senha. Preserva o último administrador mesmo sob concorrência.
- Registro de atividade da API com usuário, operação, alvo, horário e resultado; autoria de históricos vem da sessão. Conversas da IA vinculadas ao usuário.
- Migrações aditivas com quatro tabelas, vínculo opcional da conversa, nome de login único e e-mail opcional, preservando as contas por e-mail existentes. Saúde e validação de backups/pacotes adaptadas às contas, preservando versões anteriores.
- Cadastro administrativo e auditoria visual aguardam exemplos do usuário. Modo de preparação mantém login obrigatório desativado; sem proteção global nesse modo. Publicação autorizada pelo usuário em 09/12/2026 na distribuição `teste/controle-basico-linux`, tag `v0.7.0`.
- Validação da tela e integração: 38 casos Node, dez cenários novos de navegador e três de compatibilidade, além de TypeScript/build. Sem executar a suíte completa.

## 0.6.2 — 06/12/2026

- Corrige a busca da IA que parava sem produto selecionado: a própria pergunta consulta as anotações de qualquer tela, inclusive Controle, sem abrir uma nota.
- Inclui notas antigas sem sistema cadastrado, com identificação da classificação ausente. O seletor fica como filtro opcional, preservando a separação entre produtos quando informado.
- Mantém revisadas relevantes como prioridade e rascunhos como sugestões a verificar. Envia o procedimento completo e identifica título, revisão, estado e sistema da fonte.
- Retira a orientação incorreta de abrir uma nota como condição para consultar a base. Sem correspondência, solicita detalhes do erro ou sintomas.
- Validação limitada a anotações e IA, conforme pedido: 38 testes de backend e sete cenários de navegador, além de TypeScript/build. Sem migração ou dependências novas; publicação pela autorização de patches.

## 0.6.1 — 05/12/2026

- Remove a UF obrigatória do formulário de XML, que impedia consultar após selecionar um certificado sem essa informação. O backend omite cUFAutor quando não há UF e mantém compatibilidade com a UF explícita antiga.
- Status orienta o preenchimento e mostra Pronto para consultar, com nova tentativa após erro preservando as chaves. Cotas e bloqueios da SEFAZ continuam respeitados.
- Placeholder da senha com oito pontos escuros, sem preencher uma senha falsa ou expor a senha padrão do servidor.
- Retira Mover para dos cartões de ideias, preservando arraste, edição da coluna e confirmação de exclusão.
- Sem migração ou dependências novas. Publicação pela autorização permanente de patches.

## 0.6.0 — 05/12/2026

- Busca textual de anotações pelo assunto, considerando título, erro/sintomas e procedimento.
- Prioriza revisadas relevantes; só envia rascunhos quando falta orientação revisada adequada, identificando-os como sugestões a verificar.
- Separa produtos e contexto de cliente/versão, reconhece grafias antigas e não mistura Master Web com MasterNew. Sistema pode vir do seletor, da anotação aberta ou de uma menção explícita na pergunta.
- Painel mostra o produto da consulta e o aviso de sugestão não verificada. Estado das anotações e histórico permanecem intactos.
- Sem migração ou dependências novas. Publicação autorizada pelo usuário em 05/12/2026 na distribuição `teste/controle-basico-linux`, tag `v0.6.0`. O patch de formulário 0.5.3 foi publicado separadamente.

## 0.5.3 — 05/12/2026

- Formulário simplificado: Descrição / solução, erro ou sintomas e seletor dos três sistemas da empresa. Sem campos separados de Etapas, Solução ou Versão aplicável.
- Conteúdo legado reunido na descrição ao editar, sem apagar a primeira revisão. Notas antigas são exibidas com o texto reunido antes de qualquer gravação.
- Revisão de erros nos três sistemas usa sintomas e descrição, sem exigir solução duplicada. Novas notas ficam categorizadas pelo produto, sem exigir versão.
- Grafias antigas MasterBlue/MasterWeb são reconhecidas nas consultas sem confundir Master Web com MasterNew; arquivos antigos não são reescritos automaticamente.
- Sem migração ou dependências novas. A prioridade da IA entre revisadas e rascunhos será uma entrega minor separada.

## 0.5.2 — 05/12/2026

- Corrige a ausência da anotação aberta no contexto enviado à IA. O backend busca o conteúdo completo pela referência e revisão da seleção atual.
- Inclui descrição, etapas, erro e solução sem os cortes antigos na leitura da nota aberta, com tratamento das quebras Excel e identificação de título/revisão/estado.
- Permite ler o rascunho aberto com identificação explícita, sem promovê-lo nem incluí-lo automaticamente na base geral revisada. A resposta registra a fonte fornecida.
- Aguarda o carregamento da nova seleção; atualiza a referência após salvar e retira o contexto ativo ao navegar para outra tela. Conversa preservada.
- Nota indisponível, revisão desatualizada ou contexto técnico conflitante geram aviso antes de chamar o modelo. Instruções orientam a usar o procedimento cadastrado e evitar resposta genérica divergente.
- Sem migração ou dependências novas; consulta geral por sistema/versão continua restrita aos revisados. Publicação pela autorização de patches.

## 0.5.1 — 05/12/2026

- Excluir anotação fica ao lado de Nova anotação e só é habilitado para a seleção carregada e atual; mantém a confirmação central e o arquivamento.
- Histórico vira ícone de relógio junto ao título, com identificação por mouse e leitor de tela. Editar fica à direita, com disposição própria em telas menores.
- Sistema, versão, contexto, revisão, data e origem ficam recolhidos em Informações da anotação, preservando os dados no editor e no histórico.
- Documentação esclarece a consulta atual da IA: até cinco notas revisadas compatíveis com o contexto técnico informado, sem busca automática pelo texto da pergunta.
- Sem mudança do contrato da IA, banco ou dependências. Publicação pela autorização permanente para patches.

## 0.5.0 — 05/12/2026

- Cadastro e edição de anotações na tela do Suporte, com autor, contexto, revisão e salvamento no rodapé visível.
- Histórico completo por versão, rascunhos preservados após falha ou conflito e confirmação antes de descartar. Exclusão arquiva com a confirmação central.
- Importação de TXT/JSON com prévia, destino por anotação ou origem, aplicação atômica e repetição sem duplicar ou apagar edições posteriores.
- Lote privado com duas anotações novas e atualização do manifesto parcial pelo procedimento completo; aplicação no Windows ainda pendente. Textos reais fora do Git e dos testes.
- Escrita mantém exemplos literais do Excel e conserva os dados originais de campos não alterados. Sem migração ou novas dependências.
- Publicação autorizada pelo usuário em 05/12/2026 na branch `teste/controle-basico-linux`, tag `v0.5.0`.

## 0.4.2 — 04/12/2026

- Padrão do Gemini passa a `gemini-3.5-flash-lite`, conforme indicação do Google após recusar `gemini-2.5-flash-lite` para novos usuários. Funcionamento confirmado pelo usuário em sua instalação.
- Nomes copiados como `models/...` são normalizados antes de montar o endpoint, evitando caminho de recurso duplicado.
- Erros mostram modelo efetivo e HTTP/status público. Aposentadoria para novos usuários inclui a indicação de modelo enviada pelo Google, sem reproduzir corpos arbitrários ou credenciais.
- Chave inválida em HTTP 400, cota em HTTP 429 e indisponibilidade são diferenciadas. Não há fallback para outro provedor/modelo ou repetição automática.
- Painel de IA exibe o modelo do backend e permite atualizar a configuração sem perder conversa/rascunho; reabrir também atualiza o modelo.
- Configurações explícitas do .env.docker são preservadas. Sem migração ou novas dependências.

## 0.4.1 — 04/12/2026

- Download XML com formulário próximo à referência: certificado no topo, senha e CNPJ lado a lado, área ampla de chaves, botão de largura total e status à direita.
- Seleção local é o padrão mesmo com FTP configurado. Escolher arquivo abre o seletor nativo; a pasta do servidor continua como opção secundária.
- Identificação automática do CNPJ após selecionar o certificado e disponibilizar a senha, com cancelamento de respostas antigas, nova tentativa após falha e preservação da digitação.
- Senha padrão continua somente no backend; a interface indica quando está configurada e permite outra senha sem alterar o padrão.
- Menu azul com cantos retos e leão provisório baseado na imagem enviada. Circuito em Anotações/Ideias e engrenagem em Acessos remotos/Download XML.
- Status diferencia XML baixado, resumo, falha e chave não consultada; a cota pode ser atualizada sem repetir a consulta fiscal. Mantido o limite por CNPJ.
- Sem migração, mudança de contrato de backend ou novas dependências.

## 0.4.0 — 04/12/2026

Publicação autorizada pelo usuário na branch `teste/controle-basico-linux`.

- Menu lateral de suporte inspirado no modelo enviado, com Anotações, Acessos remotos, Download XML e Ideias.
- Assistente persistente durante a navegação, com OpenAI como principal e opções Gemini/Claude; contexto da próxima pergunta acompanha a tela. Histórico no banco, fontes revisadas e chaves somente no backend.
- Cadastro de vários dispositivos AnyDesk/RustDesk por cliente, pesquisa e vínculo posterior. Acessar no Painel abre as opções vinculadas sem iniciar conexão automaticamente.
- Certificado A1 local/FTP com senha padrão configurável e CNPJ extraído; consultas diretas à SEFAZ por chaves NF-e 55, ZIP de XMLs completos e relatório por chave, cota persistida e tratamento de resumos/bloqueios. Sem manifestação automática.
- Kanban com cinco colunas, criação/edição, arraste, ordenação e alternativa por seletor. Exclusões usam a confirmação central e preservam registros.
- Migração aditiva com quatro tabelas; backup/recuperação passam a verificar 17 tabelas, mantendo compatibilidade com pacotes anteriores.
- API na mesma origem por /api, evitando fixar IP no código. FTP, modelos e credenciais são configuração privada. Integrações reais dependem da configuração na instalação.
- Escopo e configuração em [FERRAMENTAS_SUPORTE.md](FERRAMENTAS_SUPORTE.md).

## 0.3.2 — 03/12/2026

- Leitura das anotações de Problemas.xlsx interpreta `_x000D_`/`_x000A_` como
  quebras de linha, incluindo os registros já importados. CR seguido de LF mantém
  apenas uma quebra; parágrafos e exemplos escapados literalmente são preservados.
- Correção limitada à origem `planilha:Problemas`, nos títulos, descrições,
  etapas e campos de erro/solução. Outras origens e os dados gravados continuam intactos.
- Acessar ↗ fica arredondado e sem a moldura ornamental, mantendo a cor laranja
  e a indicação de que depende do cadastro e vínculo dos acessos remotos.
- Sem reimportação, migração, mudança de backend ou dependências.

## 0.3.1 — 03/12/2026

- Histórico do cartão do Painel passa a um ícone de relógio com seta ao lado do
  nome, com identificação ao passar o mouse e nome acessível pelo teclado.
- Criar/Editar mensagem passa para a esquerda; Copiar continua disponível quando
  há mensagem salva. Acessar ↗ laranja ocupa a direita.
- Acessar permanece indisponível, com a dependência de cadastro/vínculo dos IDs
  indicada na ajuda. A tela de opções AnyDesk/RustDesk será uma entrega futura.
- Sem novos acessos, conexões remotas, dependências ou alterações de backend/schema.

## 0.3.0 — 03/12/2026

Publicação autorizada pelo usuário na branch `teste/controle-basico-linux`.

- Navegação Suporte/Controle centralizada no topo, com a página aberta destacada
  e lembrada ao recarregar. Painel e Excel ficam dentro de Controle.
- Pesquisa progressiva, filtros de tipo/revisão, paginação e leitura das anotações
  na nova página Suporte, usando o backend já publicado na 0.2.0.
- Rascunhos importados aparecem identificados. Leitura exibe contexto, versão,
  etapas, erro/solução e origem, preservando quebras de linha e tratando tudo como texto.
- Troca de área protege rascunhos do controle e fica bloqueada durante gravações.
- Layout adaptado a telas menores. IA e ferramentas futuras são indicadas como
  próximas etapas; não há integração ativa com provedores nesta entrega.
- Sem mudanças de schema, dependências ou processo de importação.

## 0.2.0 — 03/12/2026

Publicação autorizada pelo usuário na branch `teste/controle-basico-linux`.

- Prepara o backend textual de anotações, procedimentos e erros/soluções gerais
  ou vinculados ao mesmo ID de cliente, com busca e paginação.
- Adiciona rascunhos/revisados, revisões imutáveis com autor, conflitos de edição
  e arquivamento com confirmação do título/revisão, preservando o conteúdo.
- Consulta contextual retorna apenas revisados do cliente/sistema/versão
  selecionados; sem versão conhecida, pede a informação e evita escolher outra.
- Origem/referência opcionais identificam os registros na importação.
- Migração aditiva e recuperação/empacotamento das 13 tabelas, com compatibilidade
  dos backups antigos. Interface HTML/CSS e componentes do frontend preservados.
- Importador de rascunhos com prévia somente leitura, lote atômico, preservação
  de edições/arquivamentos e identificação da origem no cadastro/histórico.
- Comando PowerShell preparado para Windows local, com relatórios privados e
  limpeza dos arquivos temporários. Dados reais aguardam execução nessa instalação.
- Página, anexos e AnyDesk aguardam as próximas definições do usuário.

## 0.1.3 — patch em desenvolvimento

- Melhora a seleção de clientes na inclusão mensal do Painel com barra de pesquisa
  e resultados filtrados durante a digitação por nome, apelido e número do cadastro,
  ignorando acentos e maiúsculas. Exibe número, cliente e contabilidade na tabela.
- Exige escolher explicitamente o cadastro; mudar a pesquisa limpa a seleção
  anterior sem apagar competência, status, responsável ou observação.
- Altera o exemplo de Observação interna para
  “EX: esse cliente precisa se fazer tal coisa especifica”.

## 0.1.2 — patch em desenvolvimento

- Corrige a piscada e o salto de rolagem ao alterar estados no Painel: os cartões
  permanecem montados durante a atualização do mês aberto, inclusive em Atualizar.
- Ao mudar de competência, oculta cartões e totais do mês anterior, inclusive se
  a consulta falhar, preservando os avisos de erro e a possibilidade de repetir.
- Acrescenta regressões de rolagem, ordem, atualização lenta, falhas e troca de mês
  em dados fictícios, com validação em computador e celular.

## 0.1.1 — patch em desenvolvimento

- Remove os indicadores laterais de arrasto no Excel, no Painel e nos avisos,
  preservando o movimento pelo quadro, por toque no nome/título e pelo teclado.
- Renomeia Nova pendência para Incluir cliente +, com seleção de cliente existente.
  Novos clientes e contabilidades ficam no menu superior ⋯, sem atalhos duplicados.
- Reforça as cores de Aguardando cliente, Em atendimento e Concluído; o filtro
  Status acompanha a cor escolhida e o cartão concluído recebe contorno verde.
- Atualiza o README e os metadados de versão, sem alteração de schema ou dependências.

## 0.1.0 — minor em desenvolvimento

- Arrastar as linhas de clientes do Excel, com ordem própria salva para todos
  os meses e computadores, incluindo filtros, teclado e proteção de rascunhos.
- Publicação autorizada pelo usuário na branch de distribuição
  `teste/controle-basico-linux`.

## 0.0.1 — versão inicial em desenvolvimento

- Define a numeração inicial e a política: patches com publicação autorizada;
  minors com autorização antes de publicar.
- Corrige a posição de Salvar ficha: o botão e o resultado da gravação ficam
  sempre visíveis no rodapé, inclusive no celular.
- Atualiza o README para a fase e as funcionalidades atuais.
- Consolida a base já existente: cadastro único, lista mensal do Excel,
  sincronização dos estados com o Painel, fichas, mensagens e históricos,
  avisos selecionáveis e arrastáveis, exclusão com confirmação, controle fixo
  dos mercados, consulta de meses antigos e atualizadores com backup.

Os commits anteriores à adoção desta numeração continuam no Git. As versões
antigas dos manifests eram metadados de criação dos pacotes e não representavam
releases estáveis do produto.
