# ============================================================================
# File: scripts/reset_dev_db.ps1
# Purpose: Explicit destructive reset wrapper for development databases only.
#          Requires -ConfirmReset to prevent accidental data loss.
# Author: [Your Name / DIU ID]
# ============================================================================

[CmdletBinding()]
param(
    [switch]$ConfirmReset
)

$ErrorActionPreference = "Stop"

if (-not $ConfirmReset) {
    Write-Host "Aborted: This script DROPS all tables and data in the development database." -ForegroundColor Red
    Write-Host "Re-run with -ConfirmReset if you genuinely intend to wipe and rebuild the dev schema." -ForegroundColor Yellow
    exit 1
}

$ProjectRoot = Split-Path -Parent $PSScriptRoot
$EnvFile = Join-Path $ProjectRoot ".env"

if (-not (Test-Path $EnvFile)) {
    Write-Error "Missing .env file at $EnvFile."
    exit 1
}

$EnvMap = @{}
Get-Content $EnvFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -eq "" -or $line.StartsWith("#")) { return }
    $idx = $line.IndexOf("=")
    if ($idx -gt 0) {
        $key = $line.Substring(0, $idx).Trim()
        $val = $line.Substring($idx + 1).Trim()
        if (($val.StartsWith('"') -and $val.EndsWith('"')) -or ($val.StartsWith("'") -and $val.EndsWith("'"))) {
            $val = $val.Substring(1, $val.Length - 2)
        }
        $EnvMap[$key] = $val
    }
}

$DbHost          = if ($EnvMap["DB_HOST"]) { $EnvMap["DB_HOST"] } else { "127.0.0.1" }
$DbPort          = if ($EnvMap["DB_PORT"]) { $EnvMap["DB_PORT"] } else { "5432" }
$DbName          = if ($EnvMap["DB_NAME"]) { $EnvMap["DB_NAME"] } else { "justicehammer_bd" }
$DbAdminUser     = if ($EnvMap["DB_ADMIN_USER"]) { $EnvMap["DB_ADMIN_USER"] } else { "postgres" }
$DbAdminPassword = $EnvMap["DB_ADMIN_PASSWORD"]

if ([string]::IsNullOrWhiteSpace($DbAdminPassword)) {
    Write-Error "DB_ADMIN_PASSWORD must be set in .env."
    exit 1
}

$env:PGPASSWORD = $DbAdminPassword
try {
    Write-Host "Dropping JusticeHammer-BD schema objects in '$DbName'..." -ForegroundColor Yellow
    & psql -h $DbHost -p $DbPort -U $DbAdminUser -d $DbName -v ON_ERROR_STOP=1 -f (Join-Path $ProjectRoot "scripts\reset_dev_db.sql")
    if ($LASTEXITCODE -ne 0) { throw "Failed to reset database objects." }

    Write-Host "Re-running Phase 1 idempotent setup..." -ForegroundColor Cyan
    & (Join-Path $PSScriptRoot "setup_phase1.ps1")
    if ($LASTEXITCODE -ne 0) { throw "Setup failed after reset." }
}
finally {
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}
