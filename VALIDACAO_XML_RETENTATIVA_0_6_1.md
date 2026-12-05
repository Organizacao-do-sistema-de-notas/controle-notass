# Validação do patch 0.6.1

Em 05/12/2026, o usuário mostrou uma rejeição 640 com certificado inadequado e,
ao selecionar outro certificado, CNPJ identificado e UF vazia com botão inativo.
O código exigia uma UF para habilitar a consulta, mesmo com certificado válido.

O patch remove o preenchimento manual e a condição indevida. O backend aceita UF
opcional, usa a UF do certificado quando conhecida e omite cUFAutor na ausência.
Não deduz a UF do interessado pela UF do emitente na chave. Mantém a validação de
UF explícita dos clientes antigos e todas as cotas/intervalos da SEFAZ.

A ocorrência opcional foi conferida no esquema distDFeInt_v1.01, espelhado por
[NFePHP](https://raw.githubusercontent.com/nfephp-org/sped-nfe/master/schemes/PL_009_V4/distDFeInt_v1.01.xsd):
`<xs:element name="cUFAutor" type="TCodUfIBGE" minOccurs="0">`.
SHA-256 do arquivo consultado: `790458e851c9a4dfb4602f3bc4fea393bad1927cb83c954c3702b2a850e1e24d`.
O arquivo não é dependência de execução nem é baixado pelos testes.

| Verificação | Resultado |
| --- | --- |
| Backend completo em banco novo fictício | 150 testes aprovados |
| Casos novos do backend | Dois, incluídos nos 150 |
| Navegador: XML, ferramentas e ideias | 20 cenários aprovados |
| Casos novos de retentativa/máscara | Três, incluídos nos 20 |
| TypeScript backend e build frontend | Aprovados |

O backend testa omissão da UF, manutenção de UF conhecida e recusa de UF inválida.
Um A1 fictício é gerado sem ST; sua identificação retorna UF nula e a consulta
sem UF recebe rejeição 640 simulada. Uma nova tentativa retorna ZIP com XML,
provando liberação da fila e preservação da contagem de consultas.

O navegador reproduz o primeiro certificado com rejeição 640 e a troca para outro
sem UF, verificando habilitação do botão, nova impressão digital, limpeza do
resultado antigo, ausência do seletor e ausência de UF no POST. Também testa erro
HTTP 503 seguido de nova tentativa com o mesmo certificado, conservando as chaves.
Em 1440/390 px confere os oito pontos escuros, valor vazio no campo da senha
padrão e ausência de senha no POST. A senha real permanece exclusivamente no servidor.

O teste do Kanban confere ausência de Mover para nos cartões, arraste, edição da
coluna pelo formulário, persistência e confirmação/cancelamento da exclusão.
Demais cenários cobrem CNPJ, respostas antigas, FTP opcional, cota, limites e ZIP.

Dados e certificados fictícios em `controle_notas_pr1_test_xml061_*`, somente em
`127.0.0.1:5433`. Nenhuma consulta fiscal real, certificado do usuário ou credencial
real foi usado no desenvolvimento. O relato do usuário confirma retorno real da
SEFAZ, incluindo 640; não confirma ainda um XML completo baixado com o certificado
correto. Sem migrações ou dependências novas: permanecem 11 migrações e 17 tabelas.

Publicação na distribuição `teste/controle-basico-linux`, tag `v0.6.1`, pela
política de patches autorizada pelo usuário. Logs e capturas ficam fora do Git.
