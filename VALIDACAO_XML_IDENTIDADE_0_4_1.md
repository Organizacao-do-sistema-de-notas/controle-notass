# Validação do patch 0.4.1

Pedido: aproximar o XML da referência visual, usar o seletor de arquivos do
computador, identificar CNPJ automaticamente e aplicar a identidade do menu.
Publicação pela autorização permanente de patches registrada em AGENTS.md.

- Build TypeScript/Vite aprovado na versão 0.4.1.
- 30 cenários distintos de navegador aprovados: 22 regressões de navegação,
  anotações, IA, acessos, ideias e ações do Painel; oito específicos de XML e menu.
- Conferência visual em 1440 e 390 px: formulário e status lado a lado no
  computador, colunas adaptadas no celular, sem transbordamento horizontal.
- Seletor nativo abre ao clicar no arquivo; seleção local é o padrão mesmo
  com FTP configurado, sem aguardar a pasta do servidor.
- CNPJ é preenchido sem clicar em um botão adicional. A identificação aguarda
  a senha, permite continuar digitando e ignora respostas de seleções anteriores.
- Trocar certificado limpa a identidade anterior; o download usa a impressão
  digital da seleção atual. Erro de arquivo ou rede permite corrigir e tentar
  novamente, preservando as chaves digitadas.
- Senha padrão não é devolvida pelo backend nem armazenada no localStorage.
  O campo identifica o padrão configurado, com alternativa para outra senha.
- Status distingue XML baixado, resumo e chave não consultada. Atualizar limite
  consulta a cota sem repetir solicitações fiscais.
- A pasta do servidor continua disponível como opção secundária; alternar
  para ela e voltar conserva o arquivo local escolhido.
- Leão provisório no menu azul de cantos retos. Circuito em Anotações/Ideias;
  engrenagem em Acessos remotos/XML. Logo definitiva poderá substituir o asset.

Os testes usaram banco novo fictício `controle_notas_pr1_test_xml041_*`, em
`127.0.0.1:5433`. Certificados, senhas, CNPJs e retornos fiscais foram simulados.
Nenhum certificado real, servidor FTP da empresa ou chamada fiscal foi usado.

Sem alteração de backend, contrato de API, schema ou dependências, além da
numeração dos manifests. As 11 migrações e 17 tabelas existentes permanecem.
As configurações privadas e os dados da instalação não foram alterados.

Logs locais desta validação: `/tmp/controle-notas-xml041-frontend.log`
(29 cenários) e `/tmp/controle-notas-xml041-identidade-final.log` (oito específicos,
incluindo um novo caso de alternância de origem). As verificações específicas
foram repetidas após os ajustes finais; o total distinto é 30.
