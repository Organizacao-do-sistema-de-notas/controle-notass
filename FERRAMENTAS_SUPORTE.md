# Ferramentas de suporte — minor 0.4.0

**Correção 0.6.2:** a pergunta pesquisa as anotações de qualquer tela sem exigir
nota aberta ou produto selecionado. Inclui notas antigas sem sistema cadastrado,
com identificação. Produto é filtro opcional. [Guia atual](CONSULTA_IA_ANOTACOES.md).

**Continuação publicada na minor 0.6.0:** busca por assunto com revisadas prioritárias
e rascunhos como sugestões a verificar. Publicação autorizada pelo usuário em
05/12/2026 na distribuição `teste/controle-basico-linux`, tag `v0.6.0`. [Guia da consulta](CONSULTA_IA_ANOTACOES.md).


Implementada em `minor/0-4-0-ferramentas-suporte`. Publicação autorizada pelo
usuário em 04/12/2026 na distribuição `teste/controle-basico-linux`, com a tag
`v0.4.0`. A instalação é atualizada pelos scripts existentes com backup.

A navegação Suporte/Controle continua no topo. Suporte passa a ter menu lateral
com Anotações de suporte, Acessos remotos, Download XML e Ideias. Cada ferramenta
visitada mantém seu estado enquanto a página permanece aberta. A leitura das
anotações continua preservando as quebras do Excel sem reescrever os dados.

## Assistente que acompanha a navegação

O botão IA abre um painel ao lado da página. Trocar Suporte/Controle, Painel/Excel
ou ferramenta de suporte mantém a conversa, a resposta e o texto em digitação.
Trocar de tela não dispara outra consulta. O contexto da próxima pergunta acompanha
a tela e a competência; sistema, versão e cliente podem ser informados no painel.
Em telas menores, o assistente ocupa a parte inferior, preservando a navegação.

OpenAI é o provedor inicial. Gemini e Claude podem ser escolhidos na conversa.
As três integrações fazem solicitações reais ao provedor configurado; não há
respostas simuladas quando faltam chaves. Modelo e chave ficam no backend.
O mapa de navegação orienta, por exemplo, a encontrar Criar mensagem no Painel.
No patch 0.5.2, a anotação aberta em Suporte é enviada como referência da próxima
pergunta, sem preencher manualmente o Contexto técnico. O frontend identifica
ID e revisão; o backend busca o conteúdo completo salvo, incluindo descrição,
etapas, erro e solução. O painel mostra a anotação aberta e a resposta registra
sua fonte e revisão. Aguardar o carregamento impede usar outra nota por engano.
Um rascunho aberto pode ser lido como rascunho; seu estado não é promovido e não
entra por isso na base geral revisada. A instrução pede para usar o procedimento
cadastrado, identificar o rascunho e não substituir o texto por recomendações
genéricas divergentes. Se a revisão mudou, a fonte foi arquivada/excluída ou o
Contexto técnico contradiz sistema, versão ou cliente, a pergunta não é enviada
ao modelo e aparece uma orientação para conferir/atualizar a seleção.

Desde a 0.6.2, sem anotação aberta, o backend busca pelo assunto da pergunta
entre as notas elegíveis, incluindo notas sem sistema cadastrado. Não exige
seleção: produto é filtro opcional. Prioriza revisadas pertinentes e usa
rascunhos como sugestões a verificar quando falta uma revisada adequada.
Desde a 0.5.0, a tela permite editar e salvar como revisada, declarando o contexto.

O assistente envia ao provedor a pergunta, as últimas 12 mensagens, o contexto
estruturado e até cinco fontes pertinentes da busca, com os procedimentos
inteiros. A anotação aberta é uma referência opcional de contexto. Não captura a tela nem lê campos
de certificado, senha ou FTP. As respostas mostram as fontes fornecidas ao modelo.
Ele orienta; não altera cadastros nem executa conexões ou ações fiscais.

Histórico fica no PostgreSQL. O navegador guarda o identificador da conversa e
o provedor, sem chaves. Uma conversa comporta até 100 mensagens. Excluir exige a
confirmação central e arquiva a conversa, preservando o histórico. Repetições do
mesmo pedido não geram outra chamada; falhas aparecem identificadas e podem ser
seguidas de uma nova pergunta. Há um envio de cada vez por conversa.

## Acessos remotos

Novo acesso cadastra nome do equipamento, programa, ID numérico, cidade e indicação
de acesso interno. Um cliente pode ter vários equipamentos AnyDesk e RustDesk.
O vínculo com Cliente é opcional e pode ser feito ou corrigido depois, pesquisando
nome, apelido ou número do cadastro. Edições detectam revisões concorrentes.

O botão laranja Acessar do Painel abre somente os equipamentos vinculados ao ID
daquele cliente. Conectar chama `anydesk:ID` ou `rustdesk://connection/new/ID` no
computador de quem clicou; depende do programa instalado e do protocolo registrado
nesse computador. Abrir a lista não inicia conexão. Não são guardadas senhas de
acesso remoto. Excluir exige confirmação e retira o registro da lista sem apagá-lo
do banco; o ID continua reservado ao histórico do mesmo provedor.

Os 46 IDs do material privado anterior não são associados automaticamente por nome,
posição ou código externo. O cadastro e vínculo manual permitem preparar os dados
corretos; uma importação em lote desses IDs ainda precisa de conferência própria.

## Download de XML pela SEFAZ

A ferramenta consulta diretamente o serviço oficial de distribuição de NF-e,
por chave de acesso, usando o certificado A1 do interessado. Esta entrega atende
**NF-e modelo 55**; NFC-e modelo 65 e NFS-e não são atendidas por esse serviço.

1. Escolher arquivo abre o seletor do computador para selecionar um .pfx/.p12
   local de até 2 MiB. A pasta configurada no servidor continua disponível na opção
   Certificados do servidor. A senha padrão pode ficar configurada no backend; Usar outra senha
   permite exceções sem alterar o padrão.
2. A identificação do CNPJ ocorre automaticamente após a seleção do arquivo e
   a disponibilidade da senha. O backend extrai o CNPJ do certificado, verifica sua validade e identifica a UF quando disponível. O CNPJ
   não é digitado manualmente. Desde a 0.6.1, não há UF para preencher: o backend
   usa a UF do certificado quando disponível e omite cUFAutor quando ausente,
   conforme o campo opcional do esquema nacional distDFeInt v1.01.
3. Cole as chaves, uma por linha. Chaves repetidas são removidas; formato, modelo,
   UF e dígito verificador são conferidos. Uma lista aceita até 200 entradas.
4. Inicie o download. XMLs completos são entregues em ZIP, com relatório por chave.
   O botão Salvar ZIP novamente reaproveita o resultado sem repetir consultas.

O certificado é relido antes de baixar; sua impressão digital deve corresponder
à identificação exibida. O backend usa OpenSSL, TLS e a chave privada em memória
para a conexão com a SEFAZ. Não grava certificado, chave privada ou senha nas tabelas
nem devolve esses dados ao navegador. O arquivo local selecionado permanece apenas
na memória da página durante o trabalho. OpenSSL está incluído na imagem backend.

O XML completo depende de a SEFAZ autorizá-lo para o interessado e de suas regras
de distribuição, inclusive prazo de disponibilidade. Algumas chaves retornam
somente resumo, eventos ou nenhuma nota disponível. Esses resultados são separados;
**não há manifestação automática do destinatário** para liberar documentos.
O XML recebido é preservado byte a byte, sem reconstruir ou alterar assinaturas.

O sistema limita as consultas individuais a 20 por hora por CNPJ e serializa os
lotes desse CNPJ no processo. Respostas 137/656 interrompem o lote e impõem espera
de uma hora. Consultas não realizadas ficam identificadas para tentativa posterior.
A cota e os códigos de resposta persistem no banco, inclusive após reiniciar.
O contador local não conhece consultas feitas por outros sistemas; a SEFAZ pode
impor bloqueios adicionais. Cada XML é limitado a 4 MiB e o lote completo a 32 MiB.

Endpoints fixos: produção em `www1.nfe.fazenda.gov.br` e homologação em
`hom1.nfe.fazenda.gov.br`, serviço `NFeDistribuicaoDFe.asmx`, SOAP 1.2 e
`distDFeInt` 1.01 com `consChNFe`. Não há consultas a fornecedores intermediários.

## Configuração privada da instalação

Após atualizar a versão publicada, preencha somente as opções necessárias no
`.env.docker` da instalação, seguindo `.env.docker.example`. Preserve as opções
existentes de portas, senha do banco e projeto Docker. Não envie segredos pelo
chat nem os coloque em código, Git, variáveis `VITE_` ou no campo de perguntas da IA.

| Recurso | Variáveis do backend |
| --- | --- |
| OpenAI | `OPENAI_API_KEY`, `OPENAI_MODEL` (inicial: `gpt-4.1-mini`) |
| Gemini | `GEMINI_API_KEY`, `GEMINI_MODEL` (inicial: `gemini-3.5-flash-lite`) |
| Claude | `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` (inicial: `claude-sonnet-4-5`) |
| Pasta FTP de certificados | `CERTIFICADOS_FTP_URL`, `CERTIFICADOS_FTP_USUARIO`, `CERTIFICADOS_FTP_SENHA` |
| FTPS | `CERTIFICADOS_FTP_TLS`: `explicit` (padrão), `implicit` ou `off` se o servidor aceitar somente FTP simples |
| Senha compartilhada A1 | `CERTIFICADO_SENHA_PADRAO` |
| SEFAZ | `SEFAZ_AMBIENTE`: `1` produção (padrão), `2` homologação |

O endereço FTP contém host, porta e pasta; usuário e senha ficam nas outras duas
variáveis. Trocar IP externo por interno exige mudar a configuração e recriar os
containers, sem alterar código. FTPS verifica o certificado TLS do servidor e não
desativa a validação automaticamente. FTP simples transmite credenciais e arquivos
sem criptografia; use `off` somente após conferir a capacidade do servidor.

Variáveis com `$` devem usar aspas simples no arquivo de configuração do Compose.
Modelos são configuráveis porque disponibilidade e permissões variam por conta.
As três chaves são independentes; basta configurar um provedor para começar.

O frontend usa `/api` na mesma origem da página, encaminhado pelo Vite ao backend.
No Compose, o destino interno é `http://backend:3000`. Em desenvolvimento fora do
Docker, o padrão é `http://127.0.0.1:3000`; `API_PROXY_TARGET` altera esse destino.
`VITE_API_URL` pode sobrescrever a base; nesse caso, origens adicionais do navegador
devem ser explicitadas em `SUPORTE_ORIGENS_PERMITIDAS`, separadas por vírgula.
Uma pasta montada diretamente no backend pode ser usada com `CERTIFICADOS_DIRETORIO`
quando não houver FTP configurado; seu volume precisa ser definido pela instalação.

Depois de editar a configuração, na pasta do projeto, recrie os serviços:

```powershell
docker compose --env-file .env.docker up -d --force-recreate backend frontend
```

O endereço externo do FTP informado pelo usuário é configuração privada. O teste
de conexão a partir do Cloud retornou conexão recusada; FTPS e credenciais precisam
ser validados na instalação. A rede Cloud também bloqueou o acesso ao serviço SEFAZ.
Nenhum certificado real foi enviado e nenhuma consulta fiscal real foi executada.
IA real também depende das chaves configuradas na instalação. Os testes usam
certificados fictícios e transportes simulados, sem cobrança ou manifestação fiscal.

## Quadro de ideias e dados

O Kanban tem Ideias, Em verificação, Em processo, Concluído e Não será possível
implementar. É possível criar, editar, pesquisar, arrastar entre colunas e ordenar
na mesma coluna. Desde a 0.6.1, os cartões não exibem Mover para. A opção
Coluna no formulário Editar mantém uma alternativa ao arraste por teclado e no celular.
Posição e estado são compartilhados no banco; Atualizar ideias consulta mudanças
de outros computadores. Excluir usa a confirmação vermelha e preserva o registro.

A migração aditiva `20261204010000_ferramentas_suporte` acrescenta AcessoRemoto,
IdeiaSistema, ConversaAssistente e ConsultaXmlSefaz. Não reescreve fichas, notas,
clientes, meses ou avisos. O backup e a verificação abrangem agora 17 tabelas;
pacotes de versões anteriores continuam aceitos, com seus módulos completos.
Certificados e `.env.docker` são configuração externa e não entram no pacote de código.

Esta entrega permanece na fase de desenvolvimento. Publicar o código não preenche
credenciais nem altera automaticamente a instalação Windows ou o servidor da empresa.

## Ajustes visuais e de seleção — patch 0.4.1

O menu de suporte passa a azul, com cantos retos e leão provisório preparado a
partir da referência enviada. O arquivo `frontend/src/assets/leao-empresa.png`
pode ser substituído quando o usuário fornecer a versão definitiva. Os ornamentos
são circuito em Anotações/Ideias e engrenagem em Acessos remotos/Download XML.
O cartão XML segue a referência de formulário e status ao lado, adaptando as
colunas no celular. A seleção local não depende de o FTP responder.

Ao trocar arquivo ou senha, a identificação anterior deixa de habilitar download;
respostas antigas são canceladas/ignoradas. Desde a 0.6.1, se o certificado não
informar UF, a consulta nacional segue sem preenchimento manual desse campo. Atualizar limite consulta somente a
cota local do CNPJ, sem enviar outra solicitação fiscal nem reler o certificado.
A senha padrão é `CERTIFICADO_SENHA_PADRAO` no `.env.docker`; configurar o valor
na instalação e recriar o backend. A senha não é devolvida à página, armazenada no
localStorage ou registrada no código. O campo indica quando o padrão está disponível.

## Gemini — correção 0.4.2

Em 04/12/2026, o teste na instalação retornou HTTP 404 com a mensagem do Google
informando que `gemini-2.5-flash-lite` não estava mais disponível para novos
usuários, apesar de aparecer em ListModels. A indicação recebida foi
`gemini-3.5-flash-lite`, e o usuário confirmou que funcionou após configurar esse
nome e recriar o backend. A existência no catálogo não garante acesso à geração
nem cota disponível; os limites são definidos pelo Google.

O padrão foi atualizado no backend, Compose e exemplo. Caso a instalação tenha
um modelo explícito antigo, ajustar somente `GEMINI_MODEL=gemini-3.5-flash-lite`
no .env.docker e recriar o backend; o atualizador não sobrescreve o arquivo privado.
Também são aceitos nomes no formato `models/gemini-3.5-flash-lite`.

O painel mostra Modelo e oferece Atualizar configuração da IA, sem apagar o
histórico ou o texto em digitação. Essa atualização consulta apenas a configuração
pública do backend. Reabrir o painel também atualiza o modelo; não gera pergunta.

O diagnóstico de erro inclui somente modelo, código HTTP/status e recomendações
estruturadas reconhecidas. Não devolve chaves nem mensagens arbitrárias recebidas
do provedor. Cota, permissões, modelo indisponível e aposentadoria são diferenciados.
Não há troca automática para OpenAI/Claude nem tentativa automática com outro
modelo; a preferência do usuário e a configuração existente são preservadas.

## Retentativa do XML — patch 0.6.1

O certificado pode conter CNPJ e não ter UF no assunto. Essa ausência não impede
a consulta nacional. O backend não deduz a UF do interessado pela UF do emitente
na chave da nota. O campo cUFAutor é omitido quando não houver UF conhecida.
A UF explícita permanece aceita para clientes antigos da API, com validação.
Após identificar o novo certificado, a consulta pode ser repetida dentro da cota.
A rejeição 640 não é tratada como bloqueio de intervalo; os bloqueios 137/656
e as 20 consultas por CNPJ/hora continuam em vigor.

O placeholder da senha é apenas oito pontos escuros: a senha padrão continua no
backend e não é devolvida nem substituída por esses caracteres. O status mostra
o que falta e indica Pronto para consultar quando os dados estão disponíveis.
