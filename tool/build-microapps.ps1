$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

# Script moved under tool/, so project directories are one level up.
$workspaceRoot = Split-Path -Parent $PSScriptRoot
$htmlRoot = Join-Path $workspaceRoot 'html'

$projects = @(
  'vmicro-app-base-ctrl',
  'vmicro-app-login',
  'vmicro-app-resource',
  'vmicro-app-system',
  'vmicro-app-main'
)

if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
  throw 'pnpm is not installed or not in PATH.'
}

New-Item -ItemType Directory -Path $htmlRoot -Force | Out-Null

foreach ($project in $projects) {
  $projectPath = Join-Path $workspaceRoot $project
  if (-not (Test-Path $projectPath)) {
    throw "Project directory not found: $projectPath"
  }

  Write-Host "`n[1/2] Building: $project" -ForegroundColor Cyan
  Push-Location $projectPath
  try {
    pnpm run build
    if ($LASTEXITCODE -ne 0) {
      throw "Build failed: $project"
    }
  }
  finally {
    Pop-Location
  }

  $distPath = Join-Path $projectPath 'dist'
  if (-not (Test-Path $distPath)) {
    throw "Build finished but dist directory not found: $distPath"
  }

  $targetPath = Join-Path $htmlRoot $project
  if (Test-Path $targetPath) {
    Remove-Item -Path $targetPath -Recurse -Force
  }
  New-Item -ItemType Directory -Path $targetPath -Force | Out-Null

  Write-Host "[2/2] Syncing build output to: $targetPath" -ForegroundColor Yellow
  Get-ChildItem -Path $distPath -Force | ForEach-Object {
    Copy-Item -Path $_.FullName -Destination $targetPath -Recurse -Force
  }
}

Write-Host "`nDone. All 5 projects are built and synced to html." -ForegroundColor Green
