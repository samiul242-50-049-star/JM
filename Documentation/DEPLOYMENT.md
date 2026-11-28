# JusticeHammer-BD Deployment & Hosting Guide

**Stack:** PHP 8.1+ (`pdo_pgsql`, `fileinfo`, `mbstring`, `openssl`), PostgreSQL 15+ (`pgcrypto`), Bootstrap 5, Vanilla ES Modules, Chart.js.  
**Web Root:** `public/` (must be the only directory exposed to HTTP traffic).

---

## 1. Hosting Requirements

1. **PHP Host (PHP 8.1+):**
   - Required extensions: `pdo_pgsql`, `pgsql`, `fileinfo`, `mbstring`, `openssl`, `session`, `json`.
   - Web server document root (`DocumentRoot` / root directory) set to `public/`.
   - Writable persistent directory **outside** `public/` for `EVIDENCE_STORAGE_DIR` (default `storage/evidence`).
   - Upload limits in `php.ini` / `.htaccess`: `upload_max_filesize >= 8M`, `post_max_size >= 10M`.
2. **Managed PostgreSQL 15+ Database:**
   - Supports Neon, Render Postgres, Railway Postgres, Supabase, or self-hosted PostgreSQL 15+ (Windows/Linux).
   - Must allow the `pgcrypto` extension (`CREATE EXTENSION IF NOT EXISTS pgcrypto;`).

---

## 2. Environment Variables (`.env`)

Copy `.env.example` to `.env` in the project root (or set these in your hosting dashboard):

```env
# Managed PostgreSQL URI (recommended on Render/Neon/Railway/Supabase)
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DBNAME?sslmode=require

# Optional least-privilege roles (leave passwords blank on single-role managed hosts)
DB_APP_USER=jh_app
DB_APP_PASSWORD=
DB_REPORT_USER=jh_report
DB_REPORT_PASSWORD=

# Runtime & HTTPS Session Security
APP_ENV=production
APP_URL=https://your-domain.example.com
SESSION_NAME=jh_bd_session
COOKIE_SECURE=auto
TRUST_PROXY_HEADERS=true

# Private Evidence Storage (must point outside public/ on a durable volume)
EVIDENCE_STORAGE_DIR=/var/data/justicehammer-evidence
MAX_EVIDENCE_BYTES=5242880

# Optional Initial Admin Bootstrap (consumed safely on first migrate.php run)
INITIAL_ADMIN_NAME=System Administrator
INITIAL_ADMIN_EMAIL=admin@yourdomain.example
INITIAL_ADMIN_PASSWORD=ReplaceWithStrongAdminPassword!
INITIAL_ADMIN_PHONE=+8801700000401
INITIAL_ADMIN_DISTRICT_CODE=BD-DHK-DHK
```

> **Note:** Never commit `.env` or put real credentials in the repository.

---

## 3. Safe Database Migration & Initial Staff Setup

`scripts/migrate.php` is **idempotent and non-destructive** (`CREATE TABLE IF NOT EXISTS`, `CREATE OR REPLACE`, `ON CONFLICT DO NOTHING / DO UPDATE`, tracked in `schema_migrations`). Running it on future deployments updates views/routines safely without erasing existing accounts, cases, or evidence records.

Run once after deploying code and setting environment variables:

```bash
php scripts/migrate.php
```

What `scripts/migrate.php` does:
1. Applies `schema/01_extensions.sql`, `schema/02_tables.sql`, `schema/03_indexes_and_views.sql`.
2. Installs PL/pgSQL functions, triggers, and procedures (`routines/01_functions.sql`..`03_procedures.sql`).
3. Seeds all 64 districts of Bangladesh (`seed/01_districts.sql`) safely with `ON CONFLICT`.
4. Optionally configures least-privilege `jh_app` and `jh_report` PostgreSQL roles if `DB_APP_PASSWORD` and `DB_REPORT_PASSWORD` are set (automatically falls back to the `DATABASE_URL` role on single-role managed hosts).
5. Creates the initial `ADMIN` account if `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` are set and no account with that email exists yet.

### Provisioning Additional Admin or District Official Accounts

Public registration is restricted to `LITIGANT` and `LAWYER`. Provision `ADMIN` and `OFFICIAL` accounts via CLI:

```bash
php scripts/create_staff_user.php \
  --role=OFFICIAL \
  --name="Md. Kamrul Hasan" \
  --email="kamrul.dhaka@yourdomain.example" \
  --phone="+8801700000301" \
  --district="BD-DHK-DHK" \
  --password="ReplaceWithStrongOfficialPassword!"
```

---

## 4. Web Server & HTTPS Configuration

### Apache (`DocumentRoot` -> `/path/to/app/public`)

`public/.htaccess` disables directory indexing (`Options -Indexes`), sets `DirectoryIndex index.php`, blocks dotfiles, and attaches `X-Content-Type-Options`, `X-Frame-Options`, and `Referrer-Policy` headers.

### Nginx Example

```nginx
server {
    listen 443 ssl http2;
    server_name your-domain.example.com;
    root /var/www/justicehammer-bd/public;
    index index.php;

    client_max_body_size 10M;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ \.php$ {
        include fastcgi_params;
        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
        fastcgi_pass unix:/run/php/php8.2-fpm.sock;
    }

    location ~ /\. {
        deny all;
    }
}
```

### Local Windows / Linux Execution (with PHP 8 + PostgreSQL 15+)

```bash
cp .env.example .env
# Edit .env with your local PostgreSQL credentials
php scripts/migrate.php
php -S 127.0.0.1:8000 -t public
```

Open `http://127.0.0.1:8000/`. On HTTPS hosts behind TLS termination (Render, Railway, Cloudflare, Nginx), keep `COOKIE_SECURE=auto` and `TRUST_PROXY_HEADERS=true` so PHP emits `Secure`, `HttpOnly`, `SameSite=Lax` session cookies and HSTS headers.

### Railway Deployment (`Dockerfile` + `railway.toml`)

1. Create a Railway project and add a **PostgreSQL** service and a **Web Service** linked to this repository (Railway automatically builds using `Dockerfile` and `railway.toml`).
2. In the Web Service **Variables** tab, configure:
   - `DATABASE_URL=${{Postgres.DATABASE_URL}}`
   - `APP_ENV=production`
   - `COOKIE_SECURE=auto`
   - `TRUST_PROXY_HEADERS=true`
   - `EVIDENCE_STORAGE_DIR=/var/data/evidence` (attach a Railway persistent Volume mounted at `/var/data/evidence` so uploads persist across restarts/redeploys)
   - Optional one-time admin bootstrap: `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD`
3. On container boot, `docker/start.sh`:
   - Configures Apache to expose **only** `public/` and listen on Railway's `PORT` environment variable.
   - Runs `php scripts/migrate.php` before starting Apache (aborting startup with a secret-redacted error if migration fails).
   - Verifies `/api.php?action=health` via Railway's configured healthcheck.

---

## 5. Post-Deployment Verification Checklist (Public URL)

After deploying to your live PHP + PostgreSQL host, verify all four checks against the public URL:

1. **Cross-Browser Account Persistence:**
   - Register a new `LITIGANT` test account at the public URL (and confirm registering the same email again shows a clear duplicate-email error).
   - Sign out, then sign in with the new credentials in an incognito window or second device.
2. **Case Filing & Persistence:**
   - File a test case with a synthetic PDF/JPG/PNG evidence file (<= 5 MB), note the generated `JH-YYYY-NNNN` tracking code, refresh the page, and sign in from the second browser to confirm the case, tracking code, and evidence persist.
3. **Server Restart Durability:**
   - Restart the PHP/web service on your host, sign back in, and confirm the test account, filed case, and private evidence download + SHA-256 verification still succeed.
4. **Authorization & Cross-User Isolation:**
   - Register a second `LITIGANT` account in a second browser and confirm that attempting to call `?action=case_detail&case_id=<FIRST_CASE_ID>` or `?action=evidence_download&evidence_id=<FIRST_EVIDENCE_ID>` returns HTTP `403` and exposes zero private case or evidence data.
