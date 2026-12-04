# Validação do patch 0.4.2

Em 04/12/2026, a instalação do usuário confirmou o modelo efetivo
`gemini-2.5-flash-lite`, mas o Google respondeu HTTP 404 informando que ele não
estava disponível para novos usuários e indicando `gemini-3.5-flash-lite`.
O catálogo de modelos ainda incluía o nome antigo. Após atualizar somente a
configuração e recriar o backend, o usuário confirmou que a IA funcionou.

O patch corrige o padrão e o diagnóstico desse caso. Não altera a chave,
o modelo explícito do arquivo privado, o provedor selecionado ou os dados.

| Verificação | Resultado |
| --- | --- |
| Backend completo em banco novo fictício | 122 testes aprovados |
| Casos específicos novos de provedores | Nove, incluídos nos 122 |
| Navegador: integração do suporte e modelo efetivo | 11 cenários aprovados |
| Backend TypeScript | Aprovado |
| Frontend TypeScript/Vite | Build aprovado |

Casos novos: padrão 3.5 Flash Lite, normalização de `models/`, preservação de
modelo explícito, identificação da aposentadoria para novos usuários, erro
genérico com modelo/HTTP, chave inválida em HTTP 400, cota em 429, permissões,
indisponibilidade, resposta HTML e falha de rede. Validam também a ausência de
chaves e corpos arbitrários nos erros/status públicos e a inexistência de
fallback ou repetição automática. O painel mostra e atualiza o modelo sem
perder conversa/rascunho, inclusive após falha de consulta, em 1440 e 390 px.

Testes automatizados usaram somente dados e transportes fictícios no banco
`controle_notas_pr1_test_gemini042_*`, em `127.0.0.1:5433`. Não houve chamadas
pagas ou acesso a credenciais reais no ambiente de desenvolvimento. A confirmação
real foi fornecida pelo usuário na própria instalação. Sem migração, alteração
de schema ou novas dependências; permanecem 11 migrações e 17 tabelas.

O usuário também confirmou que selecionar seu certificado preenche o CNPJ no
Download XML. O teste real de baixar uma nota foi adiado pelo usuário até ter
uma chave disponível. Não é registrado como download fiscal validado.
