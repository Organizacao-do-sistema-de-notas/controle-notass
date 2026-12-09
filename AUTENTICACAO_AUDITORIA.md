# Contas, login, permissões e auditoria — 0.7.0

Branch `minor/0-7-0-autenticacao-auditoria`, baseada na distribuição 0.6.2.
Implementação de 09/12/2026. Publicação autorizada pelo usuário nessa data na
distribuição `teste/controle-basico-linux`, tag `v0.7.0`, mantendo a exigência
de login desativada até cadastrar o administrador e planejar a ativação. A tela de login e a janela de senha inicial foram implementadas
conforme o exemplo enviado pelo usuário, com marca Master Suporte e fundo de
pontos/conexões. Cadastro administrativo e auditoria visual ainda aguardam
suas referências; os respectivos endpoints estão preparados.

## Decisões iniciais

- Cadastro de usuários restrito ao administrador. Não há cadastro público,
  aprovação automática nem primeiro administrador criado pela Internet.
- Perfis iniciais: Administrador, Suporte e Consulta. O usuário decidiu mantê-los
  por enquanto; o acesso de cada área será revisado com mais cuidado depois.
- Entrada por nome de login ou e-mail, à escolha do administrador no cadastro.
  E-mail é opcional. Se for informado apenas o nome, ele passa a ser o login;
  também é possível definir um login específico diferente do nome exibido.
  Uma conta pode ter os dois identificadores e entrar por qualquer um deles.
- Nenhuma conta, senha padrão ou dono de conversa antiga é criado pela migração.
- Novos usuários recebem senha inicial do administrador e precisam alterá-la
  antes de operar o sistema. Até lá, podem consultar sua conta, trocar senha e sair.
- Administração pode bloquear/desbloquear contas, alterar perfil e redefinir
  senha. Contas e sua referência na auditoria são preservadas; não há exclusão.

## Perfis

| Área/operação | Administrador | Suporte | Consulta |
| --- | --- | --- | --- |
| Ler clientes, contabilidades, Controle, anotações e ideias | Sim | Sim | Sim |
| Alterar cadastros, Controle, anotações e ideias | Sim | Sim | Não |
| Revisar anotações | Sim | Sim | Não |
| Usar acessos remotos, XML e IA | Sim | Sim | Não |
| Administrar contas/perfis | Sim | Não | Não |
| Consultar auditoria | Sim | Não | Não |

As permissões são conferidas pelo backend em cada solicitação. Esconder um botão
não é controle de acesso. Rotas em maiúsculas ou com barra final recebem a mesma
verificação. Campos de autor dos formulários são substituídos pelo nome da sessão
nas operações com histórico. A trilha central usa o ID da conta autenticada.

Mudanças de perfil, senha ou estado revogam sessões. A sessão também carrega a
revisão da conta, para não validar tokens antigos gravados durante uma alteração
concorrente. Bloquear ou rebaixar o último administrador ativo é recusado sob
lock de banco, inclusive em operações concorrentes. A permissão administrativa
é conferida novamente dentro da transação que altera contas.

## Preparação e ativação

`AUTENTICACAO_OBRIGATORIA=false` é a configuração de preparação, compatível com
a instalação anterior à ativação das contas. **Nesse modo, visitantes sem
sessão continuam usando as rotas antigas; não existe proteção global de acesso.**
A auditoria identifica essas operações como `LEGADO_SEM_AUTENTICACAO`, sem
atribuir uma identidade autenticada ao nome digitado. Rotas administrativas
sempre exigem uma sessão administradora, mesmo nesse modo. A entrada está
disponível em `/login` e pelo link Entrar no topo. Com a exigência habilitada,
a própria abertura do site apresenta o formulário até autenticar.

Para ativar efetivamente o controle de acesso depois de integrar as telas:

1. Aplicar a atualização/migração com o atualizador habitual e backup.
2. Criar o primeiro administrador no terminal da instalação (comando abaixo).
3. Conferir entrada, troca da senha inicial, logout e usuários cadastrados.
   A tela de login, a janela obrigatória e o retorno após 401 já estão integrados.
4. Habilitar `AUTENTICACAO_OBRIGATORIA=true` na configuração privada e recriar
   o backend. Conferir a entrada, permissões e expiração da sessão pela interface.
5. Usar HTTPS no endereço definitivo e manter `AUTENTICACAO_COOKIE_SEGURO=true`.
   Para testes locais por HTTP, pode ser `false`. Não há valor de senha em arquivo
   público nem instrução para enviá-la pelo chat.

Configuração privada, repassada pelo Compose:

```dotenv
AUTENTICACAO_OBRIGATORIA=false
AUTENTICACAO_COOKIE_SEGURO=true
AUTENTICACAO_ORIGENS_PERMITIDAS=
```

Origens extras são URLs completas explícitas, separadas por vírgula; vazio
significa a própria origem. A lista de suporte já existente também é reconhecida.
Não há confiança automática em `X-Forwarded-For` ou `X-Forwarded-Host` enviados
pelo cliente. O IP usado no limite vem da conexão direta; em proxy, o limite por
origem é compartilhado pela conexão do proxy e deve ser revisto na implantação.

Primeiro administrador no Docker, depois da publicação/aplicação desta versão:

```powershell
docker compose --env-file .env.docker exec backend npm run criar:administrador
```

O comando é o mesmo no Linux. Sem Docker: `npm --prefix backend run criar:administrador`
com `DATABASE_URL` da instalação já configurada. Exige terminal interativo e pede
nome, login ou e-mail e senha duas vezes, sem exibir a senha. O login pode ficar
em branco para usar o nome; o e-mail não é exigido. Recusa instalações que já
tenham contas. Não existe endpoint HTTP de inicialização ou reset irrestrito.

A API e o Compose verificam `/saude`, que confirma somente conexão ao banco e
não depende de login. A verificação Windows também deixa de consultar clientes
anonimamente para testar disponibilidade. Configuração inválida de autenticação
impede iniciar em vez de desativar a proteção silenciosamente.

## Contrato para as telas

Os caminhos abaixo são os do backend; pelo site use o prefixo `/api`.
As chamadas do navegador usam `credentials: 'include'`. Sessão por cookie
HttpOnly, host-only, SameSite=Lax, validade máxima de 12 horas e Secure configurável.
Com Manter-me conectado desmarcado, usa cookie de sessão; marcado, define
expiração no navegador, conservando o mesmo limite de 12 horas no servidor.
A preferência é preservada na troca da senha inicial.
O token é aleatório, não fica em localStorage e não é devolvido no JSON.
No banco fica somente seu SHA-256. Logout revoga a sessão atual; redefinição,
troca de senha e alteração da conta revogam as sessões existentes.

| Método/caminho | Conteúdo/resultado |
| --- | --- |
| GET `/autenticacao/config` | Público: obrigatória, política de cadastro e cookie seguro |
| POST `/autenticacao/login` | `{ login, senha, manterConectado? }`, com login por nome ou e-mail → `{ usuario, expiraEm }` + cookie |
| GET `/autenticacao/me` | `{ usuario }` com perfil, permissões e trocaSenhaObrigatoria |
| POST `/autenticacao/senha` | `{ senhaAtual, novaSenha }` → usuário e sessão nova |
| POST `/autenticacao/logout` | `{}` → revoga sessão e limpa cookie |
| GET `/administracao/perfis` | Perfis e permissões, para administrador |
| GET `/administracao/usuarios` | Contas, sem hash ou credenciais |
| POST `/administracao/usuarios` | `{ nome, login?, email?, senha, perfil }` → conta criada, HTTP 201 |
| PATCH `/administracao/usuarios/:id` | `{ revisaoAnterior, nome?, login?, email?, perfil?, ativo? }` |
| POST `/administracao/usuarios/:id/senha` | `{ revisaoAnterior, senha }` → exige troca no próximo acesso |
| GET `/administracao/auditoria` | Consulta paginada para administrador |

O campo de entrada da futura tela é **Nome de usuário ou e-mail**. No pedido,
`login` aceita qualquer um deles. O formato anterior `{ email, senha }` continua
aceito, mas não se enviam os dois campos na mesma entrada.

No cadastro, `nome` é obrigatório para exibição/autoria. `login` e `email` são
opcionais: sem os dois, usa o nome como login. Login aceita letras, números,
espaços, ponto, hífen e sublinhado, sem diferenciar maiúsculas; espaços repetidos
são unificados e Unicode normalizado. O e-mail também é normalizado. Cada nome
de login e cada e-mail é único. Um valor com @ no campo login é tratado como
endereço de e-mail, evitando ambiguidade entre identificadores.

Exemplos de cadastro por administrador, com senha provisória própria:

```json
{ "nome": "Guilherme", "senha": "SENHA_PROVISORIA_DO_CADASTRO", "perfil": "SUPORTE" }
```

```json
{ "nome": "Guilherme", "login": "gui", "email": "gui@empresa.example", "senha": "SENHA_PROVISORIA_DO_CADASTRO", "perfil": "SUPORTE" }
```

O primeiro cria login guilherme sem exigir e-mail. O segundo aceita gui e o
endereço de e-mail para a mesma conta. Ambos exigem trocar a senha no primeiro
acesso, antes de operar as áreas. Não há cadastro público. Ao alterar a conta,
não é permitido apagar o último identificador disponível. O nome exibido pode
ser alterado sem mudar automaticamente um login já definido.

`perfil` aceita `ADMINISTRADOR`, `SUPORTE`, `CONSULTA`. Senhas têm de 12 a 128
caracteres, sem corte ou trim; armazenamento scrypt com sal aleatório, N=32768,
r=8, p=3. Respostas nunca incluem o hash. Tentativas de login têm mensagem
genérica para conta inexistente, senha errada ou conta bloqueada. Limites
persistem no PostgreSQL: cinco falhas por conta em 15 minutos e 30 tentativas por
origem nesse intervalo. Nome e e-mail da mesma conta compartilham o limite;
alternar os identificadores não o contorna. Estouro retorna 429. Contadores usam hashes dos
identificadores; não guardam e-mail ou IP em texto puro.

Erros retornam `{ erro }`: 400 campos inválidos, 401 sessão/credenciais inválidas,
403 falta de permissão ou troca de senha necessária, 409 conta duplicada/conflito
ou último administrador, 429 limite de tentativas, 503 indisponibilidade de
verificação/auditoria. JSON de autenticação/administração limitado a 16 KB.

Depois de entrar, se `usuario.trocaSenhaObrigatoria` for true, a tela abre a
janela de senha provisória, nova senha e confirmação antes de liberar as áreas. As permissões de `/me` servem
para apresentar as ações; o backend mantém as verificações independentemente da UI.

## Conversas da IA

Conversas novas ficam vinculadas à conta. Outra pessoa, inclusive administrador,
não pode ler ou arquivar a conversa só por conhecer seu UUID. Os documentos de
suporte continuam compartilhados conforme o perfil. Conversas antigas sem dono
são preservadas; não são entregues ou atribuídas automaticamente a contas novas.
O cliente deve iniciar uma conversa nova se o ID antigo retornar 404.

## Auditoria de atividade

Registra entrada/saída, falhas/limites de login, criação e alteração de contas,
troca/redefinição de senha e acessos recusados por autenticação/permissão.
Nas áreas existentes, registra solicitações de escrita e leituras sensíveis de
acessos remotos, XML e IA, com conta, nome, operação, recurso, alvo quando
identificado, horário e resultado HTTP. Não guarda corpos, cookies, tokens,
hashes de senha, certificados, senha de certificado, XML, chaves de acesso ou
conteúdo de conversa. O caminho é normalizado, sem query string nem segmentos
arbitrários fornecidos pelo cliente.

A tentativa é persistida **antes** de liberar uma operação de escrita. Se isso
falhar, responde 503 antes de executar a operação. Ao terminar a resposta, registra
resultado e horário de conclusão. Se o processo cair ou a gravação da conclusão
falhar, permanece `INICIADO`, como atividade sem conclusão confirmada. Não deve
ser apresentado como alteração confirmada ou descartada.

Esse registro acompanha a solicitação da API; não é uma comparação antes/depois
de todas as linhas nem uma transação única com toda a alteração do negócio.
Os históricos existentes de notas e pendências continuam guardando suas revisões.
Importações feitas diretamente por CLI e alterações SQL fora da API não entram
na trilha HTTP. Não há rota de edição ou exclusão dos eventos.

Consulta: `usuarioId`, `recurso`, `estado`, `de`, `ate`, `pagina`, `limite`.
Datas ISO com fuso, limite padrão 30/máximo 100; ordenação por horário/ID.
`estado`: INICIADO, CONCLUIDO, RECUSADO, FALHA. Sem filtro, mostra todos os
recursos autorizados ao administrador. A tela de auditoria ainda será construída.

## Banco e operação

Migração aditiva `20261209120000_autenticacao_auditoria`: Usuario, SessaoUsuario,
LimiteLogin e EventoAuditoria, mais vínculo opcional da conversa. Total de
14 migrações e 21 tabelas, incluindo `_prisma_migrations`. Não redefine banco,
clientes, textos ou configuração. A migração seguinte,
`20261209130000_login_nome_email`, acrescenta o login e torna o e-mail opcional,
preservando contas, hashes de senha, sessões e conversas já existentes. Não
reescreve a migração anterior nem atribui automaticamente um login a contas
antigas por e-mail. A migração `20261209140000_sessao_persistente` guarda
a escolha de persistência da sessão. O dump completo já inclui todas as tabelas;
a verificação e o empacotador agora também reconhecem as quatro tabelas novas,
sem rejeitar backups anteriores. Senhas/configuração privada permanecem fora do Git.

Limpeza periódica de sessões expiradas/contadores antigos e retenção dos eventos
serão definidas com a política de operação da empresa. Nesta etapa não há
agendamento de exclusão. Também não há recuperação por e-mail, convites, MFA ou
integração com diretório externo. A redefinição disponível é a administrativa.

## Interface de entrada

- Duas colunas em computador: apresentação e marca à esquerda, entrada à direita.
- Azul e ciano, leão existente e marca Master Suporte. O produto Master Blue
  continua selecionável nas anotações de atendimento; o novo nome é da entrada.
- Fundo de pontos e linhas animadas restrito à área esquerda, com interação
  suave do ponteiro. Respeita movimento reduzido, pausa em aba oculta e libera
  os recursos ao sair da tela. Não depende de biblioteca externa.
- Formulário com nome/e-mail, senha, opção de mostrar a senha e persistência real.
  Ajuda de senha orienta falar com o administrador, sem simular envio de e-mail.
- Primeiro acesso abre janela obrigatória com senha provisória, nova senha e
  confirmação. Não fecha por Escape; permite sair para fazer a troca depois.
- As chamadas das áreas existentes enviam credenciais. Resposta 401 leva à
  entrada; não há acesso liberado se falhar a leitura da configuração. Falhas
  antigas de requisições não encerram uma sessão mais recente.
- Usuário aparece no topo com Sair. O autor do Painel exibe a identidade atual.
  Em modo legado, mantém o campo anterior. Conversa da IA continua entre telas.
- A versão não ativa login obrigatório silenciosamente: a configuração false
  permanece até o administrador preparar as contas e habilitar a exigência.

Validação anterior do backend: [VALIDACAO_AUTENTICACAO_0_7_0.md](VALIDACAO_AUTENTICACAO_0_7_0.md).
Interface e integração: [VALIDACAO_TELA_LOGIN_0_7_0.md](VALIDACAO_TELA_LOGIN_0_7_0.md).
