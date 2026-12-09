# Validação da preparação 0.7.0

Verificações de 09/12/2026. O usuário definiu cadastro pelo administrador, login
por nome ou e-mail (opcional) e troca da senha provisória no primeiro acesso.
Permissões atuais mantidas. Testes limitados à parte atualizada; não foi executada
a suíte completa nem testes de XML, clientes, Excel ou ideias separados.

| Verificação desta rodada | Resultado |
| --- | --- |
| Autenticação, perfis, sessões, autoria e identificação por nome/e-mail | 35 casos Node aprovados |
| Migração de conta por e-mail para o novo modelo, sem alterar senha/sessão/conversa | Um caso Node aprovado |
| TypeScript do backend | Aprovado |
| Comparação schema × banco novo migrado | Sem diferenças, migrate diff vazio |
| CLI interativa do primeiro administrador | Nome como login e e-mail vazio; senha sem eco |

Arquivos: `autenticacao.test.ts`, `autenticacao.integration.test.ts`,
`identificadores-login.test.ts` e `login-nome-migracao.integration.test.ts`.
Total desta rodada: 36 testes. O caso de migração usa seu próprio banco fictício
novo, podendo rodar sem depender da ordem dos demais arquivos.

## Comportamentos conferidos

- Primeiro administrador e contas da equipe sem e-mail obrigatório. Cadastro
  apenas com nome, login específico diferente do nome exibido, somente e-mail
  ou nome de login acompanhado de e-mail para a mesma conta.
- Entrada por nome ou e-mail no campo login, compatibilidade com o pedido antigo
  por email, normalização de maiúsculas/espaços/Unicode e unicidade.
- Recusa de entrada ambígua, identificadores conflitantes e nomes inválidos.
  Alterar o nome exibido não altera silenciosamente o login definido.
- Troca da senha inicial antes de acessar qualquer área, escolha de senha nova,
  invalidação da senha provisória e revogação da sessão antiga. Bloqueio continua
  no backend, independentemente da futura tela.
- Nome e e-mail da mesma conta compartilham o limite de tentativas; alterná-los
  não contorna o bloqueio. IP bloqueado não cria novos contadores de contas.
- Alteração de login revoga sessões. Não se pode apagar o último identificador
  disponível. Conversão de conta por e-mail para conta por nome conserva o ID.
- Migração adicional preserva conta antiga por e-mail, hash da senha, revisão,
  sessão e conversa; o e-mail antigo continua funcionando.
- Perfis continuam distinguindo Administrador, Suporte e Consulta. Não há
  cadastro público ou criação anônima de contas. O último administrador ativo é
  preservado mesmo sob operações concorrentes.
- Saúde/configuração públicas e proteção das áreas existentes, inclusive aliases
  de maiúsculas e barra final. Cookie HttpOnly/SameSite, só hash do token no banco,
  logout/expiração, redefinição de senha e revisão da conta.
- Autor vem da sessão, não do formulário. Auditoria de atividades com identificação,
  resultado, filtragem e recusa de escrita se a tentativa não puder ser registrada.
  Eventos não copiam senhas, certificados ou corpos de requisição.
- Conversas da IA vinculadas à conta; outro usuário, inclusive administrador, não
  pode ler ou arquivar uma conversa por conhecer o UUID.
- Modo de preparação mantém as rotas antigas anônimas de forma explícita e não
  libera administração anônima.

Na etapa inicial, também passaram 19 regressões de anotações/IA e três casos
Python dos metadados de backup. Eles não foram repetidos por esta rodada alterar
somente login/identificadores. A migração continua preservando os dados legados.

Bancos fictícios novos `controle_notas_pr1_test_login070_*` e
`controle_notas_pr1_test_mig_login_*`, somente em `127.0.0.1:5433`. Não foram usados
bancos de clientes, credenciais reais, certificados ou chamadas a provedores de IA.
A verificação de schema resultou em migração vazia. Permanecem 21 tabelas, agora
com 13 migrações aditivas; a migração anterior de autenticação não foi reescrita.

Não há telas novas nesta entrega; o frontend aguarda exemplos do usuário.
A integração visual, HTTPS/endereço definitivo e ativação na instalação serão
conferidos depois. Docker/Windows não foram executados nesta rodada.

Auditoria acompanha a atividade da API, não é uma transação única com a alteração
do negócio nem comparação de todas as linhas. Se a conclusão falhar, o início
permanece registrado como INICIADO. No modo de preparação, visitantes sem sessão
continuam usando as rotas antigas; esse modo não oferece proteção global.

Validação anterior à interface de login, implementada em
`minor/0-7-0-autenticacao-auditoria`. A publicação final foi autorizada pelo
usuário em 09/12/2026 na distribuição `teste/controle-basico-linux`, tag `v0.7.0`. [Contrato](AUTENTICACAO_AUDITORIA.md).
