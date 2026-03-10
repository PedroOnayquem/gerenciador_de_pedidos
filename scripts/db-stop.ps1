$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$pidFile = Join-Path $projectRoot ".postgres-data\\postmaster.pid"

if (!(Test-Path $pidFile)) {
  Write-Output "[db] PostgreSQL local não está em execução (pid file não encontrado)."
  exit 0
}

$pidText = (Get-Content $pidFile -First 1).Trim()
$dbPid = 0
if (-not [int]::TryParse($pidText, [ref]$dbPid)) {
  Write-Output "[db] PID inválido no arquivo postmaster.pid."
  exit 1
}

try {
  Stop-Process -Id $dbPid -Force -ErrorAction Stop
  Write-Output "[db] PostgreSQL local encerrado (PID $dbPid)."
} catch {
  Write-Output "[db] Processo PostgreSQL já não estava ativo."
}

