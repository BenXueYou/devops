param(
  [Parameter(Mandatory = $false)]
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

# Script moved under tool/, so project directories are one level up.
$workspaceRoot = Split-Path -Parent $PSScriptRoot

$projects = @(
  @{ Name = 'vmicro-app-main'; Repo = 'http://192.168.1.100:8090/basic/frontend/vmicro-app-main.git'; Tag = 'v2.0.1' },
  @{ Name = 'vmicro-app-fly-contrl'; Repo = 'http://192.168.1.100:8090/basic/frontend/vmicro-app-fly-contrl.git'; Branch = 'feature/v1.0.6a' },
  @{ Name = 'vmicro-app-system'; Repo = 'http://192.168.1.100:8090/basic/frontend/vmicro-app-system.git'; Tag = 'v2.0.1' },
  @{ Name = 'vmicro-app-login'; Repo = 'http://192.168.1.100:8090/basic/frontend/vmicro-app-login.git'; Tag = 'v2.0.1' },
  @{ Name = 'vmicro-app-resource'; Repo = 'http://192.168.1.100:8090/basic/frontend/vmicro-app-fly-config.git'; Branch = 'feature/v1.0.6.a' }
)

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
  throw 'git is not installed or not in PATH.'
}

if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
  throw 'pnpm is not installed or not in PATH.'
}

foreach ($project in $projects) {
  $projectName = [string]$project.Name
  $projectRepo = [string]$project.Repo
  $projectBranch = if ($project.ContainsKey('Branch')) { [string]$project['Branch'] } else { '' }
  $projectTag = if ($project.ContainsKey('Tag')) { [string]$project['Tag'] } else { '' }
  $hasBranch = -not [string]::IsNullOrWhiteSpace($projectBranch)
  $hasTag = -not [string]::IsNullOrWhiteSpace($projectTag)

  if (($hasBranch -and $hasTag) -or (-not $hasBranch -and -not $hasTag)) {
    throw "Invalid project config: $projectName. Exactly one of Branch or Tag must be configured."
  }

  $projectRefType = if ($hasBranch) { 'Branch' } else { 'Tag' }
  $projectRef = if ($hasBranch) { $projectBranch } else { $projectTag }
  $projectPath = Join-Path $workspaceRoot $projectName

  Write-Host "`n=== $projectName ===" -ForegroundColor Cyan

  if (-not (Test-Path $projectPath)) {
    $cloneCmd = "git clone --branch $projectRef --single-branch $projectRepo $projectName"
    if ($DryRun) {
      Write-Host "[DryRun] $cloneCmd" -ForegroundColor Yellow
    }
    else {
      Push-Location $workspaceRoot
      try {
        git clone --branch $projectRef --single-branch $projectRepo $projectName
        if ($LASTEXITCODE -ne 0) {
          throw "git clone failed: $projectName ($projectRefType=$projectRef)"
        }
      }
      finally {
        Pop-Location
      }
    }
  }
  else {
    $gitFolder = Join-Path $projectPath '.git'
    if (-not (Test-Path $gitFolder)) {
      Write-Warning "Directory exists but is not a git repository, skipped clone/update: $projectPath"
    }
    else {
      if ($DryRun) {
        if ($hasBranch) {
          Write-Host "[DryRun] cd $projectPath; git fetch origin; git checkout $projectBranch; git pull origin $projectBranch" -ForegroundColor Yellow
        }
        else {
          Write-Host "[DryRun] cd $projectPath; git fetch --tags origin; git checkout --detach refs/tags/$projectTag" -ForegroundColor Yellow
        }
      }
      else {
        Push-Location $projectPath
        try {
          if ($hasBranch) {
            git fetch origin
            if ($LASTEXITCODE -ne 0) {
              throw "git fetch failed: $projectName"
            }

            git checkout $projectBranch
            if ($LASTEXITCODE -ne 0) {
              throw "git checkout failed: $projectName ($projectBranch)"
            }

            git pull origin $projectBranch
            if ($LASTEXITCODE -ne 0) {
              throw "git pull failed: $projectName ($projectBranch)"
            }
          }
          else {
            git fetch --tags origin
            if ($LASTEXITCODE -ne 0) {
              throw "git fetch --tags failed: $projectName"
            }

            git checkout --detach "refs/tags/$projectTag"
            if ($LASTEXITCODE -ne 0) {
              throw "git checkout tag failed: $projectName ($projectTag)"
            }
          }
        }
        finally {
          Pop-Location
        }
      }
    }
  }

  if ($DryRun) {
    Write-Host "[DryRun] cd $projectPath; pnpm install" -ForegroundColor Green
    continue
  }

  if (-not (Test-Path $projectPath)) {
    throw "Project directory not found after clone/update: $projectPath"
  }

  Push-Location $projectPath
  try {
    pnpm install
    if ($LASTEXITCODE -ne 0) {
      throw "pnpm install failed: $projectName"
    }
  }
  finally {
    Pop-Location
  }
}

Write-Host "`nDone. Initialization completed for all projects." -ForegroundColor Green
