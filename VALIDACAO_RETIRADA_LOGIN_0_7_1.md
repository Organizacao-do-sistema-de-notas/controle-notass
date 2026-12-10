# Validação do patch 0.7.1

Data: 10/12/2026. Base: 0.7.0. Branch de implementação:
`patch/0-7-1-login-interacoes`. Distribuição: `teste/controle-basico-linux`.
Publicação de patch autorizada pelas instruções permanentes do usuário.

Foram usados dois bancos novos e isolados `controle_notas_pr1_test_071_*`, em
`127.0.0.1:5433`, com dados fictícios. Nenhum banco da empresa foi acessado.
A migração aditiva foi aplicada sobre dados legados sintéticos. O schema tem
15 migrações e 21 tabelas; preserva cadastros, credenciais e volumes existentes.

Validação limitada às partes alteradas, conforme instrução do usuário:

- Cinco casos de integração da retirada mensal: preservação integral da ficha,
  vínculos e outro mês; mensagem/status/histórico mantidos; idempotência;
  reinclusão do mesmo ID pelo Painel e Excel; retirada de linha mensal automática;
  rejeição de IDs, meses e nomes inválidos; homônimos e requisições concorrentes;
  rejeição de gravações atrasadas; permissões e autoria/auditoria autenticada.
- Sete regressões da API de exclusão global, que permanece separada do botão
  mensal, incluindo preservação dos dados e bloqueio de edições atrasadas.
- Quatro cenários Chromium do controle mensal: retirada pelo Excel conservando
  cadastro/outro mês, cancelamento, seleção após erro de rede, rascunho preservado
  após retirada em outro computador e cartões/totais após falha na atualização.
- Seis cenários Chromium do login: desktop/celular, login e sessão reais,
  escolha obrigatória da primeira senha, checkbox 16 × 16 com mouse/teclado,
  placeholders exatos e comparação de pixels do leão após cliques/arraste.
  O fundo muda com o hover e permanece igual ao clicar no mesmo ponto com
  movimento reduzido. Captura desktop inspecionada visualmente.
- TypeScript de backend e frontend e build Vite aprovados. Nenhuma dependência
  adicionada. Não foi executada a suíte completa nem testes de IA, XML ou ideias.

Arquivos dos testes: `backend/test/retirada-mensal.integration.test.ts`,
`backend/test/exclusao-clientes.integration.test.ts`,
`frontend/tests/exclusao-clientes.spec.ts` e casos selecionados de
`frontend/tests/autenticacao-visual.spec.ts`.

A validação não restaura cadastros excluídos na instalação do usuário antes do
patch. Esse diagnóstico exige identificar os cadastros afetados. O modo de
preparação mantém `AUTENTICACAO_OBRIGATORIA=false`, conforme aprovação anterior.
