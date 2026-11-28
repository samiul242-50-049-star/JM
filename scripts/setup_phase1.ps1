# ============================================================================
# File: scripts/setup_phase1.ps1
# Purpose: Idempotent Phase 1 database setup script for Windows PowerShell.
#          Safe to run multiple times without erasing existing data.
# Author: [Your Name / DIU ID]
# ============================================================================

[CmdletBinding()]
param()

$ErrorActionPreference = "Stop"

$ProjectRoot = Split-Path -Parent $PSScriptRoot
$EnvFile = Join-Path $ProjectRoot ".env"

if (-not (Test-Path $EnvFile)) {
    Write-Error "Missing .env file at $EnvFile. Copy .env.example to .env and set DB passwords first."
    exit 1
}

# Load key=value pairs from .env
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

$DbHost           = if ($EnvMap["DB_HOST"]) { $EnvMap["DB_HOST"] } else { "127.0.0.1" }
$DbPort           = if ($EnvMap["DB_PORT"]) { $EnvMap["DB_PORT"] } else { "5432" }
$DbName           = if ($EnvMap["DB_NAME"]) { $EnvMap["DB_NAME"] } else { "justicehammer_bd" }
$DbAdminUser      = if ($EnvMap["DB_ADMIN_USER"]) { $EnvMap["DB_ADMIN_USER"] } else { "postgres" }
$DbAdminPassword  = $EnvMap["DB_ADMIN_PASSWORD"]
$DbAppPassword    = $EnvMap["DB_APP_PASSWORD"]
$DbReportPassword = $EnvMap["DB_REPORT_PASSWORD"]

if ($DbName -notmatch '^[a-zA-Z0-9_]+$') {
    Write-Error "DB_NAME must contain only letters, digits, and underscores."
    exit 1
}

if ([string]::IsNullOrWhiteSpace($DbAdminPassword) -or
    [string]::IsNullOrWhiteSpace($DbAppPassword) -or
    [string]::IsNullOrWhiteSpace($DbReportPassword)) {
    Write-Error "DB_ADMIN_PASSWORD, DB_APP_PASSWORD, and DB_REPORT_PASSWORD must all be set in .env."
    exit 1
}

if (-not (Get-Command psql -ErrorAction SilentlyContinue)) {
    Write-Error "psql was not found on PATH. Add PostgreSQL bin directory (e.g. C:\Program Files\PostgreSQL\16\bin) to PATH."
    exit 1
}

$env:PGPASSWORD = $DbAdminPassword

try {
    Write-Host "Checking database '$DbName' on ${DbHost}:${DbPort}..." -ForegroundColor Cyan
    $dbExists = & psql -h $DbHost -p $DbPort -U $DbAdminUser -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$DbName';"
    if ($LASTEXITCODE -ne 0) { throw "Failed to connect to PostgreSQL server." }

    if ($dbExists.Trim() -ne "1") {
        Write-Host "Creating database '$DbName'..." -ForegroundColor Yellow
        & psql -h $DbHost -p $DbPort -U $DbAdminUser -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE $DbName ENCODING 'UTF8';"
        if ($LASTEXITCODE -ne 0) { throw "Failed to create database '$DbName'." }
    } else {
        Write-Host "Database '$DbName' already exists (preserving existing data)." -ForegroundColor Green
    }

    $SqlSteps = @(
        @{ File = "schema\01_extensions.sql";        Args = @() },
        @{ File = "schema\02_tables.sql";            Args = @() },
        @{ File = "schema\03_indexes_and_views.sql"; Args = @() },
        @{ File = "schema\04_roles_and_grants.sql";  Args = @("-v", "app_password=$DbAppPassword", "-v", "report_password=$DbReportPassword") },
        @{ File = "seed\01_districts.sql";           Args = @() },
        @{ File = "scripts\verify_phase1.sql";       Args = @() }
    )

    foreach ($step in $SqlSteps) {
        $fullPath = Join-Path $ProjectRoot $step.File
        Write-Host "Running $($step.File)..." -ForegroundColor Cyan
        & psql -h $DbHost -p $DbPort -U $DbAdminUser -d $DbName -v ON_ERROR_STOP=1 @($step.Args) -f $fullPath
        if ($LASTEXITCODE -ne 0) {
            throw "Execution failed in $($step.File)."
        }
    }

    Write-Host "Phase 1 setup and verification completed successfully." -ForegroundColor Green
}
finally {
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}
