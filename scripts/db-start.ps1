$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$clusterPath = Join-Path $projectRoot ".postgres-data"
$port = 5433
$user = "postgres"
$dbName = "orders_db"

function Test-PgReady {
  param(
    [string]$Database = "postgres"
  )

  & pg_isready -h localhost -p $port -U $user -d $Database *> $null
  return ($LASTEXITCODE -eq 0)
}

if (!(Test-Path $clusterPath)) {
  Write-Output "[db] Inicializando cluster PostgreSQL local..."
  & initdb -D $clusterPath --username=$user --auth-local=trust --auth-host=trust *> $null
}

if (-not (Test-PgReady)) {
  Write-Output "[db] Iniciando PostgreSQL local na porta $port..."
  $process = Start-Process -FilePath postgres -ArgumentList "-D `"$clusterPath`" -p $port" -PassThru
  Start-Sleep -Seconds 2

  if (-not (Test-PgReady)) {
    throw "Não foi possível iniciar o PostgreSQL local na porta $port."
  }

  Write-Output "[db] PostgreSQL local iniciado (PID $($process.Id))."
} else {
  Write-Output "[db] PostgreSQL local já está em execução."
}

$existsQuery = "SELECT 1 FROM pg_database WHERE datname = '$dbName';"
$existsRaw = & psql -w -h localhost -p $port -U $user -d postgres -t -A -c $existsQuery
if ($LASTEXITCODE -ne 0) {
  throw "Falha ao verificar se o banco '$dbName' existe."
}

$existsText = ""
if ($null -ne $existsRaw) {
  $existsText = ($existsRaw -join "`n").Trim()
}

if ($existsText -ne "1") {
  Write-Output "[db] Criando banco '$dbName'..."
  & createdb -h localhost -p $port -U $user $dbName
  if ($LASTEXITCODE -ne 0) {
    throw "Falha ao criar o banco '$dbName'."
  }
}

Write-Output "[db] Banco local pronto."
