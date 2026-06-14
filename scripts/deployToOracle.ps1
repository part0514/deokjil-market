param(
  [string]$ServerIp = "34.70.67.118",
  [string]$User = "deokjil-market-oracle"
)

$ErrorActionPreference = "Stop"

Write-Host "scripts\deployToOracle.ps1 is kept for compatibility."
Write-Host "Forwarding to scripts\deployToServer.ps1..."

powershell -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot "deployToServer.ps1") `
  -ServerIp $ServerIp `
  -User $User
