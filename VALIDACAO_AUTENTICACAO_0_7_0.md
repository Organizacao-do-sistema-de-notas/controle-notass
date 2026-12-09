# Validação da preparação 0.7.0

Verificações em 09/12/2026, somente nos pontos relacionados à autenticação,
permissões, auditoria e sua compatibilidade com anotações/IA. Não foi executada
a suíte completa de funcionalidades antigas.

| Verificação | Resultado |
| --- | --- |
| Backend: autenticação, perfis, sessões, auditoria, migração e autoria | 24 casos novos aprovados |
| Regressões de anotações e referência da IA | 19 casos aprovados |
| Metadados de backup/pacote com contas e versões anteriores | Três casos Python aprovados |
| TypeScript do backend | Aprovado |
| Comparação schema × banco novo migrado | Sem diferenças, migrate diff vazio |
| Primeiro administrador por CLI interativa | Criado em banco fictício, senha sem eco |

Arquivos: `autenticacao.test.ts`, `autenticacao.integration.test.ts`,
`assistente-anotacao.integration.test.ts`, `conhecimento.integration.test.ts` e
`scripts/testar-metadados-autenticacao.py`. Total de 43 casos distintos no Node,
mais três no Python, em execuções direcionadas. Casos adicionais de concorrência,
manifesto e bloqueio por IP foram conferidos separadamente; a suíte nova inteira
foi repetida depois da última alteração no controle de login.

## Comportamentos conferidos

- Migração sem conta/senha padrão e sem destruir o cliente/pendência fictícios
  anteriores à migração. Quatro tabelas novas e vínculo opcional da conversa.
- Inicialização local do primeiro administrador, recusa de segunda inicialização,
  ausência de cadastro público e de criação anônima de contas.
- Hash scrypt com sal distinto, credenciais fora do contrato e hash inválido.
- Cookie HttpOnly/SameSite, somente hash do token no banco, ausência de senha/hash
  nos DTOs e Cache-Control no-store.
- Saúde/configuração públicas; autenticação nas áreas de negócio e administração,
  inclusive aliases de maiúsculas/barra final aceitos pelo Express.
- Consulta pode ler áreas autorizadas, sem gravar, usar IA/XML/remotos ou
  administrar contas. Suporte opera anotações sem administrar usuários/auditoria.
- Troca obrigatória da senha inicial, senha atual, rotação de sessão e invalidação
  de tokens anteriores. Logout, expiração, token forjado e revisão antiga.
- Alteração de perfil, bloqueio de conta, redefinição administrativa e conflito
  de revisão. Último administrador preservado, inclusive em requisições concorrentes.
- Limite de login persistente, renovação da janela e IP bloqueado sem criar novos
  contadores de contas. Origens externas não podem usar login/cookie para alterações.
- Nome forjado no formulário não substitui a autoria da sessão. Tentativa,
  conclusão, recusa e falha de entrada no registro de auditoria; indisponibilidade
  ao iniciar a auditoria impede gravar o negócio.
- Eventos e consulta paginada não copiam senha/certificado/corpos de requisição.
  Datas/limites inválidos são recusados. Dados legados sem autenticação ficam
  explicitamente identificados como tal.
- Conversas vinculadas à conta, inacessíveis a outro suporte ou administrador;
  conversa antiga sem dono preservada sem atribuição silenciosa.
- Manifesto SQL inclui as quatro tabelas e o empacotador aceita backups novos e
  anteriores, recusando grupos de contas incompletos.

Bancos novos `controle_notas_pr1_test_auth070_*`, exclusivamente em
`127.0.0.1:5433`. Dados, senhas e respostas são fictícios. Não foram usados bancos
de clientes, certificados ou credenciais reais, nem chamadas aos provedores de IA.
A CLI foi exercitada em terminal interativo separado, também com banco fictício.

## Limites da validação

Não há telas novas nesta entrega; portanto não se afirma validação de navegação
real de login/cadastro. A integração visual, HTTPS/endereço definitivo e ativação
na instalação serão conferidos depois dos exemplos do usuário. A implantação
Docker/Windows não foi executada nesta rodada; a alteração Windows fica limitada
a usar a rota pública de saúde em vez da lista autenticada de clientes.

Auditoria é de atividade da API, com início persistido antes da escrita e
conclusão registrada após a resposta; não representa uma transação única com a
alteração do negócio nem comparação de todas as linhas. Se a conclusão falhar,
o evento continua INICIADO. Históricos de revisões existentes são preservados.
O modo de preparação false mantém as rotas antigas anônimas; não é proteção de
uma instalação exposta. Administração permanece protegida nesse modo.

Minor preparada em `minor/0-7-0-autenticacao-auditoria`, sem tag ou publicação na
distribuição. Exige autorização de publicação conforme [AGENTS.md](AGENTS.md).
[Contrato e ativação](AUTENTICACAO_AUDITORIA.md).
