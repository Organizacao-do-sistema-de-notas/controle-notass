# Tela de entrada e sessão — 0.7.0

Implementação e verificações em 09/12/2026, conforme as imagens enviadas pelo
usuário. O vídeo excedeu o limite de transferência de 32 MiB; o layout e a
referência de pontos/conexões foram obtidos nas imagens. Não se afirma reprodução
quadro a quadro do vídeo.

| Verificação | Resultado |
| --- | --- |
| Backend: autenticação, identificadores, sessão e migração | 38 testes aprovados |
| Navegador: interface e integração reais de login | Dez cenários aprovados |
| Navegador: nota/IA, edição e navegação no modo de preparação | Três cenários aprovados |
| Frontend TypeScript/Vite | Build aprovado |
| Backend TypeScript | Aprovado |

Somente testes relacionados à mudança; sem suíte completa de funcionalidades
antigas. O login e a troca de senha usam o backend e o PostgreSQL reais dos testes,
com contas e senhas fictícias. Não há resposta de autenticação simulada. Apenas
o cenário de indisponibilidade intercepta a configuração para conferir a recusa
de acesso e a nova tentativa. Não houve chamada a IA ou SEFAZ reais.

## Resultado visual

- Duas colunas no computador, com apresentação e marca à esquerda e formulário
  à direita. No celular, apresentação compacta acima da entrada.
- Marca Master Suporte, leão já existente e azul/ciano. Reutiliza o PNG do leão
  com apresentação CSS; o arquivo original não foi redesenhado.
- Canvas de pontos e conexões em movimento somente na área esquerda, resposta
  suave ao ponteiro e versão estática para movimento reduzido.
- Inputs e botões próprios da entrada, sem a moldura usada no restante do site.
- Capturas de 1440/390 px e da janela de senha em computador/celular inspecionadas.
  Sem transbordamento horizontal. A janela de senha cabe no viewport de 390×844.

## Fluxos conferidos

- Entrada por nome, erro de senha, sessão real, recarregamento e saída.
- Entrada por e-mail no mesmo formulário.
- Cookie HttpOnly de sessão desmarcado e com expiração quando marcado, respeitando
  as mesmas 12 horas no servidor. Troca da senha preserva a escolha.
- Janela de senha inicial obrigatória, Escape bloqueado, validação da confirmação,
  gravação da nova senha e acesso posterior. Sair antes de concluir não libera áreas.
- Expiração/revogação retorna ao login sem exibir a área do sistema.
- Falha na configuração não libera a aplicação; Tentar novamente recupera a entrada.
- Ajuda para redefinição pelo administrador e mostrar/ocultar senha.
- Usuário correto no Painel com autoria não editável durante a sessão.
- Navegação e conversa da IA preservadas no modo de preparação, sem regressão na
  referência da nota nem na edição da revisão.

Arquivos do navegador: `autenticacao-visual.spec.ts` e `ia-anotacao.spec.ts`.
A configuração `playwright.autenticacao.config.ts` testa login obrigatório em
banco isolado; a configuração habitual mantém o modo legado para seus cenários.
O preparador `backend/test/helpers/autenticacao-ui.ts` exige o banco guardado e
cria somente conta fictícia identificada para os testes. Não é inicializador
público ou semente da instalação da empresa.

Backend: `autenticacao.test.ts`, `autenticacao.integration.test.ts`,
`identificadores-login.test.ts`, `login-nome-migracao.integration.test.ts`.
A migração adicional `20261209140000_sessao_persistente` guarda a preferência do
cookie; total de 14 migrações e 21 tabelas, sem alteração das migrações anteriores.
Bancos novos `controle_notas_pr1_test_login_ui070_*`, exclusivamente em
`127.0.0.1:5433`, com banco separado para backend/compatibilidade.

## Situação da entrega

A entrada pode ser vista em `/login`; o topo oferece Entrar em modo de preparação
e mostra usuário/Sair com sessão. A configuração obrigatória false foi preservada:
esse modo continua permitindo acesso anônimo às áreas antigas. A interface está
integrada para true, mas ativar exige criar o administrador e ajustar a instalação.
Cadastro administrativo e auditoria visual aguardam seus próprios modelos.

Sem dependências novas. Sem execução de Docker/Windows ou implantação em dados
reais nesta rodada. Publicação autorizada pelo usuário em 09/12/2026 na
distribuição `teste/controle-basico-linux`, tag `v0.7.0`. A configuração
AUTENTICACAO_OBRIGATORIA=false foi mantida, conforme a autorização recebida.
