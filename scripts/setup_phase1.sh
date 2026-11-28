#!/usr/bin/env bash
# ============================================================================
# File: scripts/setup_phase1.sh
# Purpose: Idempotent Phase 1 database setup script for Bash / WSL / Linux.
#          Safe to run multiple times without erasing existing data.
# Author: [Your Name / DIU ID]
# ============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
ENV_FILE="${PROJECT_ROOT}/.env"

if [[ ! -f "${ENV_FILE}" ]]; then
    echo "Error: Missing .env file at ${ENV_FILE}. Copy .env.example to .env and set DB passwords first." >&2
    exit 1
fi

set -a
# shellcheck disable=SC1090
source "${ENV_FILE}"
set +a

DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${DB_NAME:-justicehammer_bd}"
DB_ADMIN_USER="${DB_ADMIN_USER:-postgres}"

if [[ ! "${DB_NAME}" =~ ^[a-zA-Z0-9_]+$ ]]; then
    echo "Error: DB_NAME must contain only letters, digits, and underscores." >&2
    exit 1
fi

if [[ -z "${DB_ADMIN_PASSWORD:-}" || -z "${DB_APP_PASSWORD:-}" || -z "${DB_REPORT_PASSWORD:-}" ]]; then
    echo "Error: DB_ADMIN_PASSWORD, DB_APP_PASSWORD, and DB_REPORT_PASSWORD must all be set in .env." >&2
    exit 1
fi

export PGPASSWORD="${DB_ADMIN_PASSWORD}"
trap 'unset PGPASSWORD' EXIT

echo "Checking database '${DB_NAME}' on ${DB_HOST}:${DB_PORT}..."
DB_EXISTS="$(psql -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_ADMIN_USER}" -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '${DB_NAME}';")"

if [[ "${DB_EXISTS}" != "1" ]]; then
    echo "Creating database '${DB_NAME}'..."
    psql -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_ADMIN_USER}" -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE ${DB_NAME} ENCODING 'UTF8';"
else
    echo "Database '${DB_NAME}' already exists (preserving existing data)."
fi

psql -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_ADMIN_USER}" -d "${DB_NAME}" -v ON_ERROR_STOP=1 -f "${PROJECT_ROOT}/schema/01_extensions.sql"
psql -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_ADMIN_USER}" -d "${DB_NAME}" -v ON_ERROR_STOP=1 -f "${PROJECT_ROOT}/schema/02_tables.sql"
psql -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_ADMIN_USER}" -d "${DB_NAME}" -v ON_ERROR_STOP=1 -f "${PROJECT_ROOT}/schema/03_indexes_and_views.sql"
psql -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_ADMIN_USER}" -d "${DB_NAME}" -v ON_ERROR_STOP=1 \
    -v "app_password=${DB_APP_PASSWORD}" \
    -v "report_password=${DB_REPORT_PASSWORD}" \
    -f "${PROJECT_ROOT}/schema/04_roles_and_grants.sql"
psql -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_ADMIN_USER}" -d "${DB_NAME}" -v ON_ERROR_STOP=1 -f "${PROJECT_ROOT}/seed/01_districts.sql"
psql -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_ADMIN_USER}" -d "${DB_NAME}" -v ON_ERROR_STOP=1 -f "${PROJECT_ROOT}/scripts/verify_phase1.sql"

echo "Phase 1 setup and verification completed successfully."
