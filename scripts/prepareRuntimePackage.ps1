$ErrorActionPreference = "Stop"

$projectRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$distDir = Join-Path $projectRoot "dist"
$archivePath = Join-Path $distDir "deokjil-market-runtime.tar.gz"
$stagingRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("deokjil-runtime-" + [Guid]::NewGuid().ToString("N"))
$stagingDir = Join-Path $stagingRoot "deokjil-market-runtime"

New-Item -ItemType Directory -Force -Path $distDir | Out-Null

Push-Location $projectRoot
try {
  npm run build

  if (-not (Test-Path ".next\standalone\server.js")) {
    throw "Next standalone output was not found. Check next.config.ts output: 'standalone'."
  }

  if (Test-Path $archivePath) {
    Remove-Item -Force $archivePath
  }

  New-Item -ItemType Directory -Force -Path $stagingDir | Out-Null

  robocopy ".next\standalone" $stagingDir /MIR /XF ".env" | Out-Null
  if ($LASTEXITCODE -ge 8) {
    throw "robocopy failed while copying .next\standalone"
  }

  New-Item -ItemType Directory -Force -Path (Join-Path $stagingDir ".next") | Out-Null

  robocopy ".next\static" (Join-Path $stagingDir ".next\static") /MIR | Out-Null
  if ($LASTEXITCODE -ge 8) {
    throw "robocopy failed while copying .next\static"
  }

  robocopy "public" (Join-Path $stagingDir "public") /MIR | Out-Null
  if ($LASTEXITCODE -ge 8) {
    throw "robocopy failed while copying public"
  }

  Remove-Item -Force -ErrorAction SilentlyContinue (Join-Path $stagingDir ".env")

  Push-Location $stagingRoot
  try {
    tar -czf $archivePath "deokjil-market-runtime"
  } finally {
    Pop-Location
  }

  Write-Host "Created runtime package:"
  Write-Host $archivePath
} finally {
  Pop-Location
  if (Test-Path $stagingRoot) {
    Remove-Item -Recurse -Force $stagingRoot
  }
}
