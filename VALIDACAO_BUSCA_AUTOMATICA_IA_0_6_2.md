# Validação do patch 0.6.2

Verificações em 06/12/2026, limitadas a anotações e IA conforme pedido do usuário.
Não foi executada a suíte completa, nem os testes de XML, clientes, Excel ou ideias.

| Verificação | Resultado |
| --- | --- |
| Backend: anotações, contexto, prioridade, busca automática e sistemas | 38 casos distintos aprovados |
| Chromium: IA, busca automática e referência da nota | Sete cenários aprovados, em 1440/390 px |
| Backend TypeScript | Aprovado |
| Frontend TypeScript/Vite | Build aprovado |

Arquivos do backend: `assistente-anotacao.integration.test.ts`,
`busca-rascunhos.integration.test.ts`, `busca-automatica-ia.integration.test.ts`,
`conhecimento.integration.test.ts` e `sistemas-anotacao.test.ts`.
Navegador: `ia-anotacao.spec.ts`, `ia-busca-automatica.spec.ts` e
`ia-prioridade.spec.ts`. Captura desktop inspecionada.

O caso de regressão reproduz a pergunta de duplicidade de NF-e no Controle,
sem produto ou anotação selecionada, com uma nota antiga sem sistema cadastrado.
Confere a entrega do procedimento inteiro ao transporte do Gemini, decodificação
Excel, aviso de rascunho e persistência das referências. Verifica ainda prioridade
de revisada pertinente, edição refletida na próxima consulta, filtro opcional,
fontes de produtos distintos com aviso de aplicabilidade, exclusão de arquivos,
versões incompatíveis e notas de outros clientes. Ausência de assunto compatível
pede detalhes, sem exigir abrir uma nota.

O navegador confere envio direto do Controle, opção automática inicial,
ausência de sistema/anotação no pedido, fonte sem classificação, indicação de
rascunho, resposta conservada ao navegar, filtro opcional e contextos de revisão
atualizados ao editar. Sem transbordamento horizontal em desktop/celular.

Banco fictício novo `controle_notas_pr1_test_ia062_*`, somente em
`127.0.0.1:5433`. Transportes/respostas do provedor são simulados nos testes;
não houve chamada a Gemini, OpenAI ou Claude reais, nem uso de chaves ou textos
privados. Os testes garantem seleção e conteúdo fornecido ao modelo; a resposta
real deverá ser conferida na instalação atualizada com uma nova pergunta.

Sem alteração de schema, migrações ou dependências. Permanecem 11 migrações e
17 tabelas. Distribuição `teste/controle-basico-linux`, tag `v0.6.2`, pela
autorização permanente de patches. [Guia](CONSULTA_IA_ANOTACOES.md).
