param(
  [Parameter(Mandatory = $false)]
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

$workspaceRoot = $PSScriptRoot

$initScript = Join-Path $workspaceRoot 'init-microapps.ps1'
$buildScript = Join-Path $workspaceRoot 'build-microapps.ps1'
$startScript = Join-Path $workspaceRoot 'start-microapps-dev.ps1'

$requiredScripts = @($initScript, $buildScript, $startScript)
foreach ($scriptPath in $requiredScripts) {
  if (-not (Test-Path $scriptPath)) {
    throw "Required script not found: $scriptPath"
  }
}

function Invoke-Step {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Title,

    [Parameter(Mandatory = $true)]
    [string]$ScriptPath,

    [Parameter(Mandatory = $false)]
    [switch]$PassDryRun
  )

  Write-Host "`n=== $Title ===" -ForegroundColor Cyan

  $args = @(
    '-NoProfile',
    '-ExecutionPolicy',
    'Bypass',
    '-File',
    $ScriptPath
  )

  if ($PassDryRun -and $DryRun) {
    $args += '-DryRun'
  }

  & powershell @args
  if ($LASTEXITCODE -ne 0) {
    throw "$Title failed with exit code $LASTEXITCODE"
  }
}

Invoke-Step -Title 'Step 1/3: Init repositories and install dependencies' -ScriptPath $initScript -PassDryRun

if ($DryRun) {
  Write-Host "`n=== Step 2/3: Build all microapps ===" -ForegroundColor Cyan
  Write-Host '[DryRun] Skip build-microapps.ps1 because it has no DryRun mode.' -ForegroundColor Yellow
}
else {
  Invoke-Step -Title 'Step 2/3: Build all microapps' -ScriptPath $buildScript
}

Invoke-Step -Title 'Step 3/3: Start all microapps' -ScriptPath $startScript -PassDryRun

Write-Host "`nDone. Bootstrap workflow completed." -ForegroundColor Green
