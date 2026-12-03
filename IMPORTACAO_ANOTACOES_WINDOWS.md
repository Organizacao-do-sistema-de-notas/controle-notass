# Importação de anotações no Windows — minor 0.2.0

O usuário escolheu **Windows local** como destino em 03/12/2026. O importador
foi implementado em `minor/0-2-0-backend-anotacoes`, com publicação da 0.2.0
autorizada em seguida na distribuição `teste/controle-basico-linux`.
HTML/CSS e os componentes da interface foram preservados.

O material de Problemas.xlsx foi organizado em um JSON privado com **14 rascunhos**,
textos e categorias preservados. Remote ID.xlsx permanece reservado para a etapa
futura de acessos remotos. Seus dados não são aceitos por este importador.

## Funcionamento

- Sem `-Aplicar`, o comando faz somente uma simulação em transação de leitura.
- `-Aplicar -Autor` grava as anotações novas e suas primeiras revisões na mesma
  transação. Uma falha desfaz as gravações do lote inteiro.
- A importação aceita somente rascunhos gerais com origem/referência preenchidas.
  Não cria clientes nem define vínculos pelo nome ou pela ordem da planilha.
- A origem e sua referência são conferidas no cadastro e no histórico. Repetir
  um arquivo já aplicado preserva as edições manuais e as notas arquivadas,
  sem criar outra cópia ou novos eventos de revisão.
- Se a origem do arquivo divergir da primeira revisão, houver mais de uma nota
  correspondente ou não for possível conferir o histórico, o lote é bloqueado
  para revisão humana. O importador não substitui conteúdo existente.
- O relatório contém modo, destino, hash, contagens e referências/IDs das ações;
  não inclui textos, soluções ou senhas. No Windows ele fica em
  `backend/importacoes/anotacoes/`, pasta já ignorada pelo Git.

## Arquivo de entrada

Usar o JSON preparado, e não o XLSX original. O leitor aceita UTF-8 com ou sem
BOM, até **6 MiB** e **200 registros** por lote. O formato é:

```json
{
  "versaoFormato": 1,
  "status": "PREPARADO_NAO_IMPORTADO",
  "registros": [
    {
      "linhaOrigem": 2,
      "rascunhoParaAPI": {
        "titulo": "Orientação fictícia",
        "descricao": "Categoria de origem: FICTÍCIA\n\nTexto da orientação.",
        "tipo": "ANOTACAO",
        "estado": "RASCUNHO",
        "clienteId": null,
        "origem": "base-ficticia",
        "referenciaOrigem": "nota-42",
        "autor": "Autor da preparação"
      }
    }
  ]
}
```

O formato também aceita os metadados de origem e validação do arquivo preparado.
Eles permanecem como dados de conferência; nenhuma instrução de seu conteúdo é
executada. Os textos seguem a validação de campos do backend, incluindo limite
agregado de 512 KiB por anotação. Origem/referência duplicadas no mesmo arquivo,
campos desconhecidos, notas revisadas e vínculos de cliente são recusados antes
da conexão com o banco.

O `autor` do payload identifica a preparação do arquivo. A gravação no banco
usa o operador informado em `-Autor`. Os IDs internos são atribuídos pelo sistema;
os identificadores da planilha ficam em `referenciaOrigem`.

## Comandos para a instalação Windows

Executar **depois da atualização para 0.2.0**, com Docker Desktop
e os serviços existentes em execução. O script usa o projeto definido no
`.env.docker` da pasta instalada e seleciona apenas Docker Desktop local com
Linux containers. Ele não inicia/paralisa serviços, executa migrações nem altera
a configuração.

1. Atualizar a instalação existente, com Docker Desktop iniciado em Linux containers:

```powershell
Set-Location "D:\Projetos\controle-notass"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\ATUALIZAR-WINDOWS.ps1
```

2. Salvar o arquivo privado `Problemas.rascunhos.json` em Downloads ou ajustar
   o caminho de `-Arquivo` abaixo.
3. No PowerShell, executar a prévia:

```powershell
Set-Location "D:\Projetos\controle-notass"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\scripts\Importar-Anotacoes.ps1 -Arquivo "$env:USERPROFILE\Downloads\Problemas.rascunhos.json"
```

4. Conferir o relatório. Na primeira execução sobre um destino sem essas notas,
   a prévia será **14 para criar e zero conflitos**. Se o arquivo já tiver sido
   aplicado, os registros correspondentes aparecem como preservados.
5. Para gravar após conferir, informar o nome de quem está fazendo a importação:

```powershell
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\scripts\Importar-Anotacoes.ps1 -Arquivo "$env:USERPROFILE\Downloads\Problemas.rascunhos.json" -Aplicar -Autor "Guilherme"
```

Ajustar o nome do operador se for outra pessoa. O arquivo é copiado como bytes
para um nome temporário exclusivo no backend e os temporários são removidos
no fim, inclusive após falhas. O JSON original permanece no Windows. As variáveis
de seleção de Docker do terminal são restauradas depois da execução.

Quando há divergências, o relatório é salvo e o comando termina com erro sem
gravar o lote. Se a geração do relatório falhar depois de uma gravação confirmada,
a saída do CLI informa esse resultado; repetir a simulação confere o que já foi
aplicado sem duplicar registros.

## CLI do backend

O comando equivalente dentro do backend já configurado é:

```bash
npm run importar:anotacoes -- --arquivo /caminho/rascunhos.json --relatorio /caminho/novo-relatorio.json
npm run importar:anotacoes -- --arquivo /caminho/rascunhos.json --aplicar --autor "Nome do operador"
```

O destino é limitado ao PostgreSQL do Compose local (`db:5432/controle_notas`,
ambiente `docker-local`) ou a bancos de teste novos `controle_notas_pr1_test_*`
em `127.0.0.1:5433`. O relatório usa criação exclusiva e não sobrescreve o arquivo
de entrada nem relatórios anteriores. A saída do terminal mostra apenas contagens,
hash e destino sem credenciais.

## Situação dos dados reais

O JSON das 14 anotações foi conferido localmente pelo leitor do importador, sem
conectar à API ou ao banco. Os dados reais continuam fora do Git. A aplicação no
Windows aguarda a atualização para a minor e a execução dos comandos no
computador escolhido pelo usuário. Nenhum acesso remoto foi iniciado.

## Verificações

- Backend completo: **99 testes aprovados**, incluindo 11 cenários novos de
  importação. Usaram exclusivamente dados fictícios em PostgreSQL novo.
- PowerShell: **seis testes aprovados** com Docker simulado, caminhos com espaços,
  cópia binária, relatórios, limpeza após falhas, operador, destinos inválidos e
  restauração das variáveis de ambiente.
- As verificações PowerShell rodaram em Linux com PowerShell 7.4.13 e modo nativo
  `Legacy`. A execução física no Docker Desktop/PowerShell 5.1 do Windows continua
  para o computador do usuário.
- TypeScript do backend e `git diff --check` aprovados. Sem alteração de schema,
  dependências ou arquivos do frontend nesta continuação.

O contrato das anotações está em [BACKEND_ANOTACOES.md](BACKEND_ANOTACOES.md).
