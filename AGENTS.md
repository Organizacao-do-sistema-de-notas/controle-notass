# Instruções do projeto

O sistema está em desenvolvimento. A versão inicial definida pelo usuário é
`0.0.1`; consulte `VERSION`, `VERSIONAMENTO.md` e `CHANGELOG.md`.

- O usuário autorizou implementar, validar e publicar **patches** (correções e
  ajustes de usabilidade sem funcionalidade nova) sem perguntar novamente.
  Depois, fornecer os comandos para atualizar Windows e Linux.
- Para **minors** (funcionalidades novas), preparar a implementação e validá-la
  em branch separada; apresentar a entrega concreta e pedir autorização antes
  de publicar na branch de distribuição.
- Separar lotes mistos: publicar o patch autorizado e manter a funcionalidade
  nova pendente da autorização de minor.
- A distribuição atual usa `teste/controle-basico-linux`, nome histórico usado
  pelos atualizadores. Ele não indica a fase do produto. Não fazer merge na main
  nem force push.
- Preservar dados, `.env.docker`, projeto e volume Docker. Continuar usando os
  atualizadores com backup; não adicionar novas etapas de segurança de releases
  sem necessidade da tarefa. Os testes devem usar dados fictícios em banco isolado.
- Executar somente os testes relacionados à atualização. Para mudanças em
  anotações e IA, não rodar toda a suíte nem testes de XML, clientes, Excel ou
  ideias, salvo se a alteração também afetar essas partes.

- Na etapa de contas/permissões/auditoria, preparar o backend. O usuário irá
  fornecer os exemplos das telas. A referência de login foi enviada em 09/12/2026
  e sua implementação está autorizada; o cadastro administrativo ainda aguarda
  um exemplo próprio. Usar Master Suporte como marca da entrada e fundo de
  pontos/conexões animados à esquerda.
  O usuário confirmou que fará o cadastro de cada pessoa com senha provisória;
  no primeiro acesso ela escolhe sua senha. Login por nome ou e-mail, com e-mail
  opcional. Os três perfis atuais ficam mantidos por enquanto; o detalhamento
  de acesso por área será revisto depois.

- A publicação da minor 0.7.0 foi autorizada em 09/12/2026, mantendo
  AUTENTICACAO_OBRIGATORIA=false até cadastrar o administrador e ativar o acesso.

Essas regras registram instruções do usuário e substituem anotações antigas
que exigiam autorização para publicar qualquer alteração.
