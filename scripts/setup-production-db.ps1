$ErrorActionPreference = "Stop"

function Read-SecretText {
  param([Parameter(Mandatory = $true)][string]$Prompt)

  $secure = Read-Host $Prompt -AsSecureString
  $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try {
    return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
  }
  finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
  }
}

$repoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$environmentNames = @(
  "NODE_ENV",
  "DATABASE_URL",
  "DIRECT_URL",
  "SEED_ADMIN_EMAIL",
  "SEED_ADMIN_PASSWORD"
)
$previousEnvironment = @{}
foreach ($name in $environmentNames) {
  $previousEnvironment[$name] = [Environment]::GetEnvironmentVariable($name, "Process")
}

Push-Location $repoRoot
try {
  $env:NODE_ENV = "production"
  $env:DATABASE_URL = Read-SecretText "Cole a URL pooled do Neon (connection pooling ligado)"
  $env:DIRECT_URL = Read-SecretText "Cole a URL direta do Neon (connection pooling desligado)"
  $env:SEED_ADMIN_EMAIL = Read-Host "E-mail para entrar no painel administrativo"
  $env:SEED_ADMIN_PASSWORD = Read-SecretText "Senha forte para o painel (mínimo 16 caracteres)"

  if ([string]::IsNullOrWhiteSpace($env:SEED_ADMIN_EMAIL)) {
    throw "O e-mail do administrador não pode ficar vazio."
  }
  if ($env:SEED_ADMIN_PASSWORD.Length -lt 16) {
    throw "A senha do administrador precisa ter pelo menos 16 caracteres."
  }
  if ($env:DATABASE_URL -notmatch "-pooler\.") {
    throw "DATABASE_URL deve ser a conexão pooled do Neon."
  }
  if ($env:DIRECT_URL -match "-pooler\.") {
    throw "DIRECT_URL deve ser a conexão direta do Neon, sem pooler."
  }

  & npm.cmd run db:push
  if ($LASTEXITCODE -ne 0) {
    throw "Falha ao preparar o schema; o seed não foi executado."
  }

  & npm.cmd run db:seed
  if ($LASTEXITCODE -ne 0) {
    throw "Falha ao criar os dados iniciais."
  }

  Write-Host "Banco preparado. A loja está fechada até você revisá-la no painel."
}
finally {
  foreach ($name in $environmentNames) {
    $previousValue = $previousEnvironment[$name]
    if ($null -eq $previousValue) {
      [Environment]::SetEnvironmentVariable($name, $null, "Process")
    }
    else {
      [Environment]::SetEnvironmentVariable($name, $previousValue, "Process")
    }
  }
  Pop-Location
}
