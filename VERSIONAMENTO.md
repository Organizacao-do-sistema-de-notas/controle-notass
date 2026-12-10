# Versões e publicação

A versão inicial do Controle de Notas é **0.0.1**, conforme definido pelo usuário.
O produto está em desenvolvimento, em uma versão preliminar/beta. Não há release
estável nem fase de homologação concluída. Os testes automatizados fazem parte
do desenvolvimento e não alteram essa classificação.

`VERSION` contém a versão do sistema. Os manifests de frontend e backend e os
metadados de raiz dos respectivos lockfiles devem refletir a mesma versão.
As versões das dependências são independentes.

| Tipo | Critério | Exemplo | Publicação |
| --- | --- | --- | --- |
| Patch | Corrigir comportamento existente ou ajustar sua usabilidade, sem acrescentar funcionalidade | 0.1.0 → 0.1.1 | Autorizada pelo usuário sem nova pergunta, após validação adequada |
| Minor | Acrescentar funcionalidade ao sistema | 0.1.0 → 0.2.0 | Preparar e validar; pedir autorização antes de publicar |

Uma minor inicia seu contador de patch em zero. Mudanças incompatíveis ou a
passagem para uma versão estável serão combinadas quando forem necessárias.

## Fluxo

1. Identificar se o pedido é patch ou minor. Separar correções de funcionalidades
   novas quando estiverem no mesmo lote.
2. Implementar em branch própria e executar as verificações adequadas à mudança.
3. Atualizar a versão e o changelog para a entrega correspondente.
4. Para patches, publicar diretamente. Para minors, apresentar o resultado e
   perguntar se pode publicar; a aprovação se refere à entrega preparada.
5. Publicar na branch `teste/controle-basico-linux`, por fast-forward e push normal.
   Confirmar o commit no GitHub e informar os comandos dos atualizadores.

O nome da branch é histórico; o projeto continua em desenvolvimento. O assistente
publica o código no GitHub, e a instalação é atualizada quando o usuário executa
o comando em seu computador. Os scripts existentes conservam configuração,
portas e volume e fazem backup antes de iniciar a versão nova.

A política e as ferramentas de segurança de atualização serão revistas quando
o projeto avançar, conforme combinado. As proteções existentes de preservação
de dados e backup continuam em uso.

## Primeira versão e lote separado

A entrega **0.0.1** estabeleceu a numeração inicial e incorporou o patch de Salvar
ficha sempre visível no rodapé. Ela está publicada e identificada pela tag
`v0.0.1`. A documentação descreve a situação de cada branch.

O arrasto dos clientes no Excel é uma funcionalidade nova, classificada como
minor. A implementação da branch `minor/0-1-0-ordem-excel` teve a publicação
autorizada pelo usuário como **0.1.0**, na branch `teste/controle-basico-linux`.
Essa entrega foi identificada pela tag `v0.1.0`; a versão do checkout atual está em `VERSION`.
O patch do botão não depende dessa funcionalidade e já foi distribuído na 0.0.1.

## Backend de anotações — minor 0.2.0

O usuário autorizou em 03/12/2026 publicar a versão 0.2.0, implementada na branch
`minor/0-2-0-backend-anotacoes`, na distribuição `teste/controle-basico-linux`,
com a tag `v0.2.0`. Inclui o backend das anotações e o importador para Windows.
Os manifests de frontend/backend e os lockfiles refletem 0.2.0, sem alterar
dependências. HTML/CSS e componentes da interface foram preservados. Contrato
em [BACKEND_ANOTACOES.md](BACKEND_ANOTACOES.md).

## Navegação e consulta no Suporte — minor 0.3.0

O usuário definiu em 03/12/2026 a navegação Suporte/Controle no topo da página.
A branch `minor/0-3-0-area-suporte` implementou a versão 0.3.0 com essa navegação
e a leitura/pesquisa das anotações. O usuário autorizou a publicação na distribuição
`teste/controle-basico-linux`, com a tag `v0.3.0`, em 03/12/2026.
Não há mudança de dependências ou schema.

## Ferramentas de suporte — minor 0.4.0

O usuário autorizou em 04/12/2026 publicar a entrega validada da branch `minor/0-4-0-ferramentas-suporte` na distribuição `teste/controle-basico-linux`, com a tag `v0.4.0`. Inclui a nova área de ferramentas, IA persistente, acessos, XML e ideias. VERSION e manifests/lockfiles indicam 0.4.0. A configuração das credenciais e os testes reais das integrações continuam na instalação do usuário. Guia: [FERRAMENTAS_SUPORTE.md](FERRAMENTAS_SUPORTE.md).

## Identidade e seleção de certificado — patch 0.4.1

O pedido de layout e seleção local ajusta funções existentes da 0.4.0. O patch 0.4.1 segue a autorização permanente para patches, após validação, na distribuição `teste/controle-basico-linux` e tag `v0.4.1`. Sem novas migrações ou dependências.

## Modelo e diagnóstico Gemini — patch 0.4.2

Correção do modelo padrão indisponível para novos usuários e do diagnóstico da integração, com manutenção da preferência explícita. A distribuição segue a autorização permanente para patches, com tag v0.4.2. Sem migração ou alteração de dependências.

## Edição de anotações — minor 0.5.0

Nova funcionalidade implementada em `minor/0-5-0-edicao-anotacoes`: criar, editar,
revisar, consultar histórico e importar textos na tela. VERSION e manifests indicam
0.5.0 neste checkout. O usuário autorizou em 05/12/2026 publicar na distribuição
`teste/controle-basico-linux`, com a tag `v0.5.0`. Os textos privados são aplicados
posteriormente na instalação Windows, após a atualização local.
Guia: [EDICAO_ANOTACOES.md](EDICAO_ANOTACOES.md).

## Ações e leitura das anotações — patch 0.5.1

Ajuste de usabilidade na edição existente: posição das ações, histórico em ícone
e dados técnicos recolhidos. Publicação na distribuição e tag `v0.5.1` pela
autorização permanente do usuário para patches. Sem mudança de IA ou banco.

## Contexto da anotação na IA — patch 0.5.2

Correção da integração existente que não recebia a nota aberta na tela e, por
isso, respondia genericamente. O patch liga a seleção e revisão ao backend e
fornece o texto completo, inclusive rascunho explicitamente identificado. Não
altera a regra da base geral revisada. Distribuição e tag `v0.5.2` pela autorização
permanente do usuário para patches.

## Formulário das anotações — patch 0.5.3

Simplificação da interface existente e adaptação da descrição como solução para
os três sistemas informados pelo usuário. Publicação pela política de patches,
com preservação das versões anteriores e dos arquivos de importação. A consulta
automática da IA com prioridade e rascunhos de reserva fica na minor 0.6.0.

## Prioridade das fontes da IA — minor 0.6.0

Funcionalidade implementada em `minor/0-6-0-prioridade-anotacoes-ia`: busca pelo
assunto e uso de rascunhos como alternativa às revisadas relevantes. Publicação
autorizada pelo usuário em 05/12/2026 na distribuição `teste/controle-basico-linux`,
tag `v0.6.0`. A simplificação do formulário foi publicada antes no patch 0.5.3.

## Retentativa XML e cartões de ideias — patch 0.6.1

Correção do bloqueio indevido por UF ausente no certificado, máscara da senha e
retirada do seletor Mover para dos cartões. Publicação na distribuição e tag
`v0.6.1` pela autorização permanente para patches. Sem migração ou dependências.

## Busca automática da IA — patch 0.6.2

Corrige em 06/12/2026 a busca que exigia produto selecionado ou anotação aberta.
A pergunta passa a consultar a base de qualquer tela, incluindo notas antigas
sem sistema cadastrado. Produto é filtro opcional e fontes não classificadas
continuam sem atribuição automática. Validação restrita a anotações e IA,
conforme instrução do usuário: 38 testes de backend e sete de navegador.
Sem migração ou dependências novas. Distribuição `teste/controle-basico-linux`,
tag `v0.6.2`, pela autorização permanente de patches.

## Contas, permissões e auditoria — minor 0.7.0

O usuário autorizou em 09/12/2026 publicar a 0.7.0 implementada em
`minor/0-7-0-autenticacao-auditoria`, baseada na 0.6.2. Distribuição
`teste/controle-basico-linux`, tag `v0.7.0`.

Inclui backend de contas, sessões, permissões e auditoria e a tela de login
conforme o modelo enviado: marca Master Suporte, apresentação com conexões
animadas à esquerda e formulário à direita. Entrada por nome ou e-mail opcional,
cadastro administrativo, senha provisória com troca inicial obrigatória,
persistência da sessão, expiração e logout. Perfis atuais mantidos.
Cadastro de equipe e auditoria visual aguardam seus próprios modelos.

A publicação mantém `AUTENTICACAO_OBRIGATORIA=false`, conforme aprovado:
a exigência de login será ativada após cadastrar o administrador e configurar
a instalação. A tela está disponível em `/login` e pelo link Entrar.
14 migrações aditivas e 21 tabelas, sem redefinir dados ou credenciais existentes.
Validação do código concluída antes da aprovação: 38 casos Node, dez cenários
novos de navegador, três de compatibilidade e builds. [Guia](AUTENTICACAO_AUDITORIA.md).


## Retirada mensal e correções do login — patch 0.7.1

Correções de comportamento existente, implementadas em
`patch/0-7-1-login-interacoes`, com publicação autorizada pela política de patches.
Distribuição `teste/controle-basico-linux`, tag `v0.7.1`.
O botão mensal passa a retirar somente da competência escolhida, preservando
cadastro e dados anteriores; corrige logo, checkbox e placeholder da entrada.
Migração aditiva da retirada mensal, sem alterar dados de clientes ou política
de acesso. Validação limitada às partes afetadas: 12 casos Node e dez de
navegador, TypeScript e build. [Relatório](VALIDACAO_RETIRADA_LOGIN_0_7_1.md).
