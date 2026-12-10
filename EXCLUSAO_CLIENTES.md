# Retirada mensal de clientes

Atualizado no patch **0.7.1**, em 10/12/2026.

No **Painel** e no **Excel**, o botão **Retirar do mês** remove somente a
participação do cliente na competência selecionada. A janela apresenta os
clientes das linhas/cartões exibidos, permite pesquisar pelo nome, apelido ou
número do cadastro e confirma o nome, ID e mês antes de gravar.

O cliente continua em Cadastros/Clientes, com a ficha, contabilidade, acessos
remotos, procedimentos e outros vínculos. Outros meses não são alterados.
O status, responsável, observação, mensagem e histórico da participação retirada
ficam preservados. **Incluir cliente** no mesmo mês recupera a mesma pendência,
com os dados anteriores, e registra a reinclusão no histórico.

Linhas automáticas de clientes com frequência Mensal também podem ser retiradas
somente daquele mês. A frequência cadastrada não muda.

A correção substitui a chamada incorreta a `DELETE /clientes/:id` pelo endpoint
`DELETE /pendencias/mes`, com `clienteId`, `competencia` e `nomeConfirmado`.
O endpoint global de exclusão lógica continua separado; os botões mensais não
o utilizam. Cadastros excluídos globalmente antes desta versão não são
restaurados automaticamente: precisam ser identificados e recuperados à parte.

A migração `20261210090000_retirada_mensal` adiciona `Pendencia.retiradaEm`
opcional e eventos `RETIRADA`/`REINCLUSAO` ao histórico, sem apagar ou alterar
os dados anteriores. As projeções do Painel/Excel respeitam a retirada, mesmo
quando houver registros antigos e inclusão automática por frequência.

A retirada usa as permissões do Controle. Com autenticação ativa, a autoria vem
da sessão e a auditoria registra usuário, cliente, rota e resultado. O histórico
registra o mês. Repetições são idempotentes, inclusive em solicitações
concorrentes, e nomes desatualizados exigem nova confirmação.

Gravações atrasadas de status, mensagem ou células do Excel são recusadas para
um mês retirado. Uma nova leitura não o reativa; só a inclusão explícita pode
fazê-lo. Rascunhos locais são conservados para cópia/descarte se outro computador
retirar a linha. Falhas de conexão conservam a seleção para nova tentativa; o
Painel atualiza os cartões e totais mesmo se a releitura de competências falhar.

[Validação direcionada da 0.7.1](VALIDACAO_RETIRADA_LOGIN_0_7_1.md).
