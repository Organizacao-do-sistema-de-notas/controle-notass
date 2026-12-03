[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)][string]$Arquivo,
    [string]$Autor = '',
    [switch]$Aplicar
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$EnvPath = Join-Path $ProjectRoot '.env.docker'
$SavedEnvironment = @{}
$script:DockerPrefix = @()
$TemporaryPath = $null
$WindowsHost = [Environment]::OSVersion.Platform -eq [PlatformID]::Win32NT

function Invoke-Docker {
    param([string[]]$Arguments)
    & docker @script:DockerPrefix @Arguments
    if ($LASTEXITCODE -ne 0) { throw 'Docker nao concluiu a operacao. Confira a mensagem acima.' }
}
function Invoke-Compose {
    param([string[]]$Arguments)
    Invoke-Docker -Arguments ($script:ComposePrefix + $Arguments)
}

Push-Location $ProjectRoot
try {
    if ($Aplicar -and [string]::IsNullOrWhiteSpace($Autor)) { throw 'Informe -Autor com o nome do operador para aplicar a importacao.' }
    $InputPath = (Resolve-Path -LiteralPath $Arquivo).Path
    $inputInfo = Get-Item -LiteralPath $InputPath
    if ($inputInfo.PSIsContainer -or $inputInfo.Length -gt 6291456 -or $inputInfo.Extension -ne '.json') { throw 'Informe o arquivo JSON preparado, de ate 6 MiB.' }
    if (!(Test-Path -LiteralPath $EnvPath -PathType Leaf)) { throw '.env.docker ausente. Use a instalacao existente.' }
    $projectLines = @(Get-Content -LiteralPath $EnvPath | Where-Object { $_ -match '^\s*COMPOSE_PROJECT_NAME\s*=' })
    if ($projectLines.Count -ne 1 -or $projectLines[0] -notmatch '^\s*COMPOSE_PROJECT_NAME\s*=\s*([a-z0-9][a-z0-9_-]{0,62})\s*$') { throw 'Nome do projeto ausente ou invalido em .env.docker.' }
    $projectName = $Matches[1]
    foreach ($key in @('DOCKER_HOST', 'DOCKER_CONTEXT', 'DOCKER_TLS', 'DOCKER_TLS_VERIFY', 'DOCKER_CERT_PATH')) {
        $SavedEnvironment[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
        [Environment]::SetEnvironmentVariable($key, $null, 'Process')
    }
    $script:DockerPrefix = @('--host', 'unix:///var/run/docker.sock')
    if ($WindowsHost) {
        $script:DockerPrefix = @()
        $contexts = @(Invoke-Docker -Arguments @('context', 'ls', '--format', '{{.Name}}'))
        if ($contexts -contains 'desktop-linux') { $localContext = 'desktop-linux' } else { $localContext = 'default' }
        $endpoint = ((Invoke-Docker -Arguments @('context', 'inspect', $localContext, '--format', '{{.Endpoints.docker.Host}}')) -join '').Trim()
        if ($endpoint -notmatch '^npipe:////\./pipe/(dockerDesktopLinuxEngine|docker_engine)$') { throw 'Use o Docker Desktop local com Linux containers.' }
        $script:DockerPrefix = @('--context', $localContext)
    }
    $script:ComposePrefix = @('compose', '--project-directory', $ProjectRoot, '--env-file', $EnvPath, '-f', (Join-Path $ProjectRoot 'compose.yaml'), '-p', $projectName)
    # Resolved configuration contains credentials and stays in memory.
    $config = ((Invoke-Compose -Arguments @('config', '--format', 'json')) -join "`n") | ConvertFrom-Json
    $uri = $null
    try { $uri = [Uri]([string]$config.services.backend.environment.DATABASE_URL) } catch { throw 'DATABASE_URL local invalida.' }
    if ($uri.Scheme -ne 'postgresql' -or $uri.Host -ne 'db' -or $uri.Port -ne 5432 -or $uri.AbsolutePath -ne '/controle_notas' -or $uri.Query -or $uri.Fragment -or $config.services.backend.environment.CONTROLE_NOTAS_AMBIENTE -ne 'docker-local') { throw 'Destino recusado: use somente o banco local do Controle de Notas.' }
    $ids = @(Invoke-Compose -Arguments @('ps', '--status', 'running', '--quiet', 'backend'))
    if ($ids.Count -ne 1) { throw 'O backend atualizado precisa estar em execucao. Nenhum servico foi iniciado.' }
    $suffix = [Guid]::NewGuid().ToString('N')
    $TemporaryPath = '/tmp/controle-notas-anotacoes-' + $suffix + '.json'
    $TemporaryReport = '/tmp/controle-notas-anotacoes-' + $suffix + '-relatorio.json'
    Invoke-Compose -Arguments @('cp', $InputPath, ('backend:' + $TemporaryPath)) | Out-Host
    Invoke-Compose -Arguments @('exec', '-T', 'backend', 'chmod', '600', '--', $TemporaryPath) | Out-Host
    $cli = @('exec', '-T', 'backend', 'npm', 'run', 'importar:anotacoes', '--', '--arquivo', $TemporaryPath, '--relatorio', $TemporaryReport)
    if ($Aplicar) { $cli += @('--aplicar', '--autor', $Autor) }
    & docker @script:DockerPrefix @script:ComposePrefix @cli
    $importExit = $LASTEXITCODE
    if ($importExit -notin @(0, 2)) { throw 'Comando interrompido. Confira a atualizacao 0.2.0, o formato do arquivo e repita a simulacao antes de tentar gravar.' }
    $reportFolder = Join-Path $ProjectRoot 'backend/importacoes/anotacoes'
    if (!(Test-Path -LiteralPath $reportFolder)) { New-Item -ItemType Directory -Path $reportFolder | Out-Null }
    $reportPath = Join-Path $reportFolder ('relatorio-' + $suffix + '.json')
    Invoke-Compose -Arguments @('cp', ('backend:' + $TemporaryReport), $reportPath) | Out-Host
    if (!$WindowsHost) { & chmod 600 -- $reportPath }
    Write-Host ('Relatorio salvo: ' + $reportPath)
    if ($importExit -eq 2) { throw 'Ha divergencias no relatorio. Nenhuma anotacao do lote foi gravada.' }
    if ($Aplicar) { Write-Host 'Importacao de anotacoes concluida.' } else { Write-Host 'Simulacao concluida. Use -Aplicar -Autor para gravar apos conferir a previa.' }
} finally {
    if ($TemporaryPath) {
        try { Invoke-Compose -Arguments @('exec', '-T', 'backend', 'rm', '-f', '--', $TemporaryPath, $TemporaryReport) | Out-Null }
        catch { Write-Warning 'Nao foi possivel remover os arquivos temporarios da importacao no container.' }
    }
    foreach ($key in $SavedEnvironment.Keys) { [Environment]::SetEnvironmentVariable($key, $SavedEnvironment[$key], 'Process') }
    Pop-Location
}
