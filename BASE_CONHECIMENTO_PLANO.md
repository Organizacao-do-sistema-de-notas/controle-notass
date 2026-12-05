# Base de conhecimento e ferramentas de suporte

**Situação atual:** a distribuição publicada é 0.6.1, com a anotação aberta fornecida à IA (incluindo rascunho identificado), Gemini funcionando e CNPJ do certificado identificado, conforme confirmação do usuário. A minor 0.5.0 teve publicação autorizada pelo usuário em 05/12/2026: cadastro/edição/revisão das notas pela interface, histórico e importação de textos com prévia. As anotações importadas permanecem rascunhos até revisão. Anexos continuam futuros. Guias: [EDICAO_ANOTACOES.md](EDICAO_ANOTACOES.md) e [FERRAMENTAS_SUPORTE.md](FERRAMENTAS_SUPORTE.md). As definições abaixo registram as entregas anteriores.

A minor 0.6.0 teve publicação autorizada em 05/12/2026: busca por assunto e prioridade
de revisadas relevantes, com rascunhos como sugestões a verificar. Guia em
[CONSULTA_IA_ANOTACOES.md](CONSULTA_IA_ANOTACOES.md).


Este documento organiza a implementação seguinte ao controle básico. O usuário
autorizou em 02/12/2026 preparar apenas o backend das anotações, preservando
HTML/CSS e deixando o layout e AnyDesk para depois.

A minor **0.2.0**, implementada em `minor/0-2-0-backend-anotacoes`, teve a
publicação autorizada em 03/12/2026. Inclui anotações textuais, procedimentos,
erros/soluções, contexto, revisões e apoio à identificação de origem. O contrato
está em [BACKEND_ANOTACOES.md](BACKEND_ANOTACOES.md).

Em 03/12/2026 o usuário forneceu duas planilhas e definiu Windows local como
destino. As capturas posteriores do usuário mostram as 14 orientações importadas no Windows. Os 46 acessos remotos
seguem reservados para a etapa futura. Guia: [IMPORTACAO_ANOTACOES_WINDOWS.md](IMPORTACAO_ANOTACOES_WINDOWS.md).

Depois, em 03/12/2026, o usuário definiu a navegação no topo entre Suporte e
Controle, com destaque da página selecionada. A minor 0.3.0 acrescenta essa navegação
e a primeira consulta das anotações em Suporte, com publicação autorizada em seguida.
Detalhes em [SUPORTE_E_NAVEGACAO.md](SUPORTE_E_NAVEGACAO.md).

Na 0.3.0, cadastro/edição pela página, anexos, AnyDesk e assistente de IA eram futuros.
Esta preparação não se conecta ao banco anterior nem atribui vínculos de cliente automaticamente.

## Primeira entrega

Criar uma área própria no menu do sistema para consultar, cadastrar e revisar
procedimentos, instruções de instalação e respostas a dúvidas. Cada conteúdo
deve registrar título, descrição, etapas ordenadas, sistema, versão aplicável,
contexto de cliente e autor da revisão. Capturas de tela devem ser anexadas ao
procedimento correspondente, com descrição e armazenamento no ambiente local.

O conteúdo deve declarar se é geral ou específico de um cliente. A consulta
deve filtrar por sistema, versão e cliente antes de apresentar as instruções.
Quando a versão não for conhecida, deve pedir essa informação, sem escolher
automaticamente uma orientação de outra versão.

Separar rascunhos de conteúdos revisados. Edições devem conservar as revisões
anteriores e detectar alterações concorrentes. A remoção da lista deve preservar
o conteúdo no histórico e usar a confirmação central existente do sistema.

## Persistência e configuração

Usar tabelas próprias no PostgreSQL para documentos, revisões e anexos. A ficha
do cliente deve referenciar o mesmo ID de Cliente, sem criar outro cadastro ou
copiar informações confidenciais automaticamente. A estrutura compartilhada do
Excel permanece dedicada ao controle de notas e aos avisos.

A migração deve ser aditiva. A entrega deve incluir atualização das verificações
de backup e recuperação para abranger as tabelas e anexos novos antes de uso real.
O ambiente segue React/TypeScript, Node/Express, PostgreSQL e Docker, com imagens
e limites de anexos documentados e verificados em ambiente fictício.

## Entrega seguinte: assistente

Integrar somente conteúdos revisados e compatíveis com o contexto selecionado.
Cada resposta deve indicar os documentos e revisões consultados. Sem conteúdo
suficiente, o assistente deve explicar o que falta e pedir esclarecimentos.
Ele não deve alterar clientes, executar instalações ou enviar dados a outros
sistemas como efeito de uma consulta.

Definição posterior: OpenAI principal, Gemini e Claude alternativos, com modelo configurável por provedor. Chaves
devem existir somente no backend, fornecidas fora do Git e da interface pública.
Nenhuma configuração de IA ativa ou envio de dados externos é criado pelo plano.

## Acessos remotos — próxima definição

Em 03/12/2026 o usuário definiu o botão Acessar ↗ laranja no canto inferior
direito dos cartões do Painel. O patch visual 0.3.1 reserva esse botão e o mantém
indisponível. Quando os cadastros e vínculos estiverem prontos, ele deverá abrir
uma tela com as opções de acesso do cliente por AnyDesk e RustDesk.

A minor 0.4.0 implementa essa ativação para IDs cadastrados e vinculados. Não atribuir os IDs da planilha pelo nome, pela
posição ou pelo código de origem como se fosse o ID interno do cliente.
Os acessos reais permanecem no material privado até definir e conferir seus vínculos.

## Validação prevista

- Cadastrar e revisar conteúdo fictício; recarregar e consultar em outro navegador.
- Distinguir instruções de clientes, sistemas e versões diferentes.
- Conferir conflito de revisão e preservação de anexos e históricos.
- Recuperar documentos e anexos de um backup em banco separado.
- Na fase de IA, verificar a correspondência entre resposta, contexto e fontes,
  além dos casos em que o conteúdo disponível é insuficiente.
