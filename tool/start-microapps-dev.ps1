param(
  [Parameter(Mandatory = $false)]
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
  throw 'pnpm is not installed or not in PATH.'
}

# Script moved under tool/, so project directories are one level up.
$workspaceRoot = Split-Path -Parent $PSScriptRoot
$projects = @(
  'vmicro-app-login',
  'vmicro-app-fly-contrl',
  'vmicro-app-resource',
  'vmicro-app-system',
  'vmicro-app-main'
)

$launchTargets = New-Object System.Collections.Generic.List[object]

foreach ($project in $projects) {
  $projectPath = Join-Path $workspaceRoot $project

  if (-not (Test-Path $projectPath)) {
    Write-Warning "Project directory not found: $projectPath"
    continue
  }

  $packageJsonPath = Join-Path $projectPath 'package.json'
  if (-not (Test-Path $packageJsonPath)) {
    Write-Warning "package.json not found, skipped: $projectPath"
    continue
  }

  $launchTargets.Add([PSCustomObject]@{
      Name = $project
      Path = $projectPath
    })
}

if ($launchTargets.Count -eq 0) {
  Write-Host 'No project was started.' -ForegroundColor Yellow
  exit 1
}

$wtCommand = Get-Command wt -ErrorAction SilentlyContinue
if (-not $wtCommand) {
  throw 'Windows Terminal (wt) is not installed or not in PATH. Please install Windows Terminal first.'
}

$wtArgs = New-Object System.Collections.Generic.List[string]

for ($i = 0; $i -lt $launchTargets.Count; $i++) {
  $target = $launchTargets[$i]

  if ($i -gt 0) {
    $wtArgs.Add(';')
  }

  $wtArgs.Add('new-tab')
  $wtArgs.Add('--title')
  $wtArgs.Add($target.Name)
  $wtArgs.Add('--startingDirectory')
  $wtArgs.Add($target.Path)
  $wtArgs.Add('powershell')
  $wtArgs.Add('-NoExit')
  $wtArgs.Add('-ExecutionPolicy')
  $wtArgs.Add('Bypass')
  $wtArgs.Add('-Command')
  $wtArgs.Add('pnpm run dev')
}

if ($DryRun) {
  $quotedArgs = $wtArgs | ForEach-Object {
    if ($_ -match '^[A-Za-z0-9_\-\.]+$' -or $_ -eq ';') {
      $_
    }
    else {
      '"' + ($_ -replace '"', '""') + '"'
    }
  }

  Write-Host '[DryRun] Windows Terminal command:' -ForegroundColor Cyan
  Write-Host ("wt " + ($quotedArgs -join ' ')) -ForegroundColor Cyan
  Write-Host ''
  Write-Host 'Tabs to start:' -ForegroundColor Cyan
  $launchTargets | ForEach-Object { Write-Host ("- {0} => {1}" -f $_.Name, $_.Path) -ForegroundColor Cyan }
  exit 0
}

Start-Process -FilePath $wtCommand.Source -ArgumentList $wtArgs | Out-Null

Write-Host ''
Write-Host 'Done. Started projects:' -ForegroundColor Green
$launchTargets | ForEach-Object { Write-Host ("- {0}" -f $_.Name) -ForegroundColor Green }
