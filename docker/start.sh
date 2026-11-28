#!/usr/bin/env bash
# File: docker/start.sh
# Purpose: Configure Apache on Railway's dynamic PORT, prepare private evidence
#          storage outside public/, run idempotent PostgreSQL migrations, and
#          abort container startup if migration fails without exposing secrets.
# Author: [Your Name / DIU ID]

set -euo pipefail

PORT_NUM="${PORT:-8080}"
if ! [[ "${PORT_NUM}" =~ ^[0-9]+$ ]] || [ "${PORT_NUM}" -lt 1 ] || [ "${PORT_NUM}" -gt 65535 ]; then
  echo "[startup] ERROR: Invalid PORT value supplied." >&2
  exit 1
fi

# Bind Apache exclusively to Railway's assigned PORT
printf "Listen %s\n" "${PORT_NUM}" > /etc/apache2/ports.conf
sed -i -E "s/<VirtualHost \*:[0-9]+>/<VirtualHost *:${PORT_NUM}>/" /etc/apache2/sites-available/000-default.conf

# Ensure private evidence storage directory outside public/ exists and is writable by Apache
RAW_STORAGE="${EVIDENCE_STORAGE_DIR:-storage/evidence}"
if [[ "${RAW_STORAGE}" = /* ]]; then
  STORAGE_PATH="${RAW_STORAGE}"
else
  STORAGE_PATH="/var/www/html/${RAW_STORAGE}"
fi
mkdir -p "${STORAGE_PATH}"
chown -R www-data:www-data "${STORAGE_PATH}"
chmod 750 "${STORAGE_PATH}"

echo "[startup] Running PostgreSQL schema and seed migrations..."
if ! php /var/www/html/scripts/migrate.php; then
  echo "[startup] ERROR: Database migration failed. Stopping startup before Apache launch." >&2
  exit 1
fi

echo "[startup] Migrations completed. Starting Apache (web root: public/, port: ${PORT_NUM})..."
exec apache2-foreground
