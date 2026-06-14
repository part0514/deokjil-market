$ErrorActionPreference = "Stop"

$projectRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$dataDir = Join-Path $projectRoot "data"
$distDir = Join-Path $projectRoot "dist"
$stagingRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("deokjil-market-package-" + [Guid]::NewGuid().ToString("N"))
$stagingDir = Join-Path $stagingRoot "deokjil-market"
$sourceDb = Join-Path $projectRoot "prisma\dev.db"
$targetDb = Join-Path $dataDir "dev.db"
$archivePath = Join-Path $distDir "deokjil-market-deploy.zip"

New-Item -ItemType Directory -Force -Path $dataDir | Out-Null
New-Item -ItemType Directory -Force -Path $distDir | Out-Null

if (Test-Path $sourceDb) {
  Copy-Item -Force -Path $sourceDb -Destination $targetDb
  Write-Host "Copied current database to data/dev.db"
} else {
  Write-Host "No prisma/dev.db found. The server will create an empty database on first run."
}

if (Test-Path $archivePath) {
  Remove-Item -Force $archivePath
}

if (Test-Path $stagingDir) {
  Remove-Item -Recurse -Force $stagingDir
}

New-Item -ItemType Directory -Force -Path $stagingDir | Out-Null

$excludeNames = @(
  ".git",
  ".next",
  "node_modules",
  "dist",
  ".env",
  "public-tunnel.log",
  "public-tunnel.err.log",
  "dev-server.log",
  "dev-server.err.log"
)

Get-ChildItem -Path $projectRoot -Force |
  Where-Object { $excludeNames -notcontains $_.Name } |
  ForEach-Object {
    Copy-Item -Path $_.FullName -Destination $stagingDir -Recurse -Force
  }

Remove-Item -Force -ErrorAction SilentlyContinue (Join-Path $stagingDir "prisma\dev.db")
Remove-Item -Force -ErrorAction SilentlyContinue (Join-Path $stagingDir "prisma\dev.db-journal")

Compress-Archive -Path (Join-Path $stagingDir "*") -DestinationPath $archivePath -Force
Remove-Item -Recurse -Force $stagingDir
Remove-Item -Recurse -Force $stagingRoot

Write-Host "Created deploy package:"
Write-Host $archivePath
