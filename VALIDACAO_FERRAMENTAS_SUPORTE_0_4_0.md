# Validação da minor 0.4.0

Publicação autorizada pelo usuário em 04/12/2026 na distribuição
`teste/controle-basico-linux`, com a tag `v0.4.0`. Implementação validada em
`minor/0-4-0-ferramentas-suporte`; escopo e configuração em
[FERRAMENTAS_SUPORTE.md](FERRAMENTAS_SUPORTE.md).

| Verificação | Resultado |
| --- | --- |
| Backend completo em banco novo fictício | 113 testes aprovados |
| Navegador completo, Chromium | 98 cenários aprovados |
| Backup e empacotamento, PostgreSQL 17 e PowerShell 7.4 | 11 testes aprovados |
| Restauração em outro banco | Quantidades e hashes iguais nas 17 tabelas |
| Frontend TypeScript/Vite | Build aprovado |
| Backend TypeScript e imagem Docker | Build aprovado |
| Compose com configuração de exemplo | Validação aprovada |
| Upgrade aditivo | 11 migrações aplicadas, com os dados legados fictícios preservados |

O banco da suíte completa foi criado exclusivamente em `127.0.0.1:5433`, com
nome `controle_notas_pr1_test_suporte040_final_*`. Backend e navegador foram
executados em sequência no banco novo. O teste de backup criou seu próprio
projeto Docker descartável com dados fictícios. Nenhum banco Windows, de empresa
ou de desenvolvimento foi migrado, limpo ou usado como origem de testes.

Os cenários novos verificam:

- Conversa e rascunho preservados ao navegar entre Suporte, Painel, Excel e
  ferramentas; recarga recupera o histórico sem enviar outra pergunta.
- OpenAI, Gemini e Claude com protocolos próprios, estados sem chave configurada,
  erros controlados, histórico, concorrência e repetição do mesmo pedido sem nova
  chamada ao modelo. Conteúdo revisado respeita sistema/versão/cliente.
- Cadastro de vários acessos, pesquisa, vínculo posterior, revisão concorrente,
  exclusão confirmada e opções de acesso somente do cliente escolhido. Nenhum
  programa remoto foi iniciado durante os testes.
- Kanban nas cinco etapas, arraste para coluna vazia, ordenação, seletor por
  teclado, persistência, revisão e exclusão com possibilidade de cancelar.
- Certificado A1 fictício gerado por OpenSSL, CNPJ no SAN, senha padrão/errada,
  identificação pública sem certificado/senha e confirmação da impressão digital.
- Validação de chaves, SOAP, descompactação, correspondência da chave com o XML,
  preservação dos bytes e relatório ZIP. Resumos, retorno 137, cota persistente e
  recusa da vigésima primeira consulta não produzem XMLs falsos.
- Proxy `/api` na origem da página e recusa de origens diferentes nas ferramentas.
- Layout em 1440 e 390 px; as funcionalidades anteriores de fichas, avisos,
  estados compartilhados, mensagens e controle mensal seguem na suíte completa.

As chamadas a provedores e SEFAZ usam transportes simulados. Os certificados,
IDs, CNPJs, chaves fiscais e textos da suíte são fictícios. O FTP real recusou a
conexão a partir do Cloud, e a rede Cloud bloqueou o serviço SEFAZ; essas tentativas
não comprovam disponibilidade a partir do computador do usuário. Não foi feita
consulta fiscal real, manifestação do destinatário nem chamada paga de IA.

A conexão real exige configurar as chaves dos provedores, login/senha e modo TLS
do FTP e senha A1 no backend da instalação. A senha ou o certificado não devem
ser enviados pelo chat. A disponibilidade de XML completo depende da SEFAZ.
