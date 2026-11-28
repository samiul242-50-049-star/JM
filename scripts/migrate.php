<?php
/**
 * File: scripts/migrate.php
 * Purpose: Safe, idempotent PostgreSQL migration runner for deployment.
 *          Applies extensions, tables, indexes/views, 64 districts, routines,
 *          and optional least-privilege role grants without erasing existing data.
 *          Redacts secrets from any error output and exits non-zero on failure.
 * Author: [Your Name / DIU ID]
 *
 * Usage:
 *   php scripts/migrate.php
 */

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    fwrite(STDERR, "This migration script must be run from CLI.\n");
    exit(1);
}

require_once dirname(__DIR__) . '/includes/config.php';
require_once dirname(__DIR__) . '/includes/db.php';

function jh_redact_secrets(string $message): string
{
    $redacted = preg_replace('#(postgres(?:ql)?://[^:/\s]+:)[^@\s]+@#i', '$1***@', $message) ?? $message;
    $secretVars = [
        'DATABASE_URL',
        'DB_ADMIN_PASSWORD',
        'DB_APP_PASSWORD',
        'DB_REPORT_PASSWORD',
        'PGPASSWORD',
        'INITIAL_ADMIN_PASSWORD',
    ];
    foreach ($secretVars as $var) {
        $val = jh_env($var);
        if ($val !== '' && strlen($val) >= 3) {
            $redacted = str_replace($val, '***', $redacted);
        }
    }
    return $redacted;
}

$cfg = jh_config();
$root = $cfg['root'];

$pdo = null;
$maxAttempts = 5;
for ($attempt = 1; $attempt <= $maxAttempts; $attempt++) {
    try {
        $pdo = get_admin_pdo();
        break;
    } catch (Throwable $e) {
        $safeMsg = jh_redact_secrets($e->getMessage());
        if ($attempt === $maxAttempts) {
            fwrite(STDERR, "Database connection failed after {$maxAttempts} attempts: {$safeMsg}\n");
            exit(1);
        }
        fwrite(STDERR, "Database not ready (attempt {$attempt}/{$maxAttempts}): {$safeMsg}. Retrying in 2s...\n");
        sleep(2);
    }
}

try {
    // Track applied schema migrations safely
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS schema_migrations (
            migration_id SERIAL PRIMARY KEY,
            script_name  VARCHAR(160) NOT NULL UNIQUE,
            applied_on   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
        );"
    );

    $idempotentFiles = [
        'schema/01_extensions.sql',
        'schema/02_tables.sql',
        'schema/03_indexes_and_views.sql',
        'routines/01_functions.sql',
        'routines/02_triggers.sql',
        'routines/03_procedures.sql',
        'seed/01_districts.sql',
    ];

    foreach ($idempotentFiles as $relPath) {
        $fullPath = $root . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relPath);
        if (!is_file($fullPath)) {
            throw new RuntimeException("Missing SQL file: {$relPath}");
        }
        echo "Applying {$relPath}...\n";
        $sql = file_get_contents($fullPath);
        if ($sql === false) {
            throw new RuntimeException("Failed reading {$relPath}");
        }
        $pdo->exec($sql);

        $mark = $pdo->prepare(
            "INSERT INTO schema_migrations (script_name) VALUES (:name)
             ON CONFLICT (script_name) DO UPDATE SET applied_on = NOW()"
        );
        $mark->execute([':name' => $relPath]);
    }

    // Optional role & routine grant provisioning when DB_APP_PASSWORD & DB_REPORT_PASSWORD are set
    $appUser    = $cfg['db']['app_user'];
    $appPass    = $cfg['db']['app_pass'];
    $reportUser = $cfg['db']['report_user'];
    $reportPass = $cfg['db']['report_pass'];
    $adminUser  = $cfg['db']['admin_user'];

    if ($appUser !== $adminUser && $appPass !== '' && $reportUser !== $adminUser && $reportPass !== '') {
        echo "Applying least-privilege roles and grants...\n";
        try {
            foreach ([$appUser => $appPass, $reportUser => $reportPass] as $roleName => $rolePass) {
                if (!preg_match('/^[a-z_][a-z0-9_]*$/', $roleName)) {
                    throw new RuntimeException("Invalid role name: {$roleName}");
                }
                $exists = $pdo->prepare('SELECT 1 FROM pg_roles WHERE rolname = :r');
                $exists->execute([':r' => $roleName]);
                $quotedPass = $pdo->quote($rolePass);
                if (!$exists->fetchColumn()) {
                    $pdo->exec("CREATE ROLE {$roleName} WITH LOGIN PASSWORD {$quotedPass} NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT");
                } else {
                    $pdo->exec("ALTER ROLE {$roleName} WITH LOGIN PASSWORD {$quotedPass}");
                }
            }

            $pdo->exec("REVOKE CREATE ON SCHEMA public FROM PUBLIC");
            $pdo->exec("GRANT USAGE ON SCHEMA public TO {$appUser}");
            $pdo->exec("GRANT SELECT ON districts TO {$appUser}");
            $pdo->exec("GRANT SELECT, INSERT, UPDATE ON users TO {$appUser}");
            $pdo->exec("GRANT SELECT, INSERT, UPDATE, DELETE ON cases, evidence, case_lawyer_interests, chat_messages, lawyer_ratings, notifications TO {$appUser}");
            $pdo->exec("GRANT SELECT, INSERT ON timeline, case_history TO {$appUser}");
            $pdo->exec("GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO {$appUser}");
            $pdo->exec("GRANT SELECT ON v_case_overview, v_lawyer_leaderboard, mv_district_stats, mv_monthly_trends TO {$appUser}");

            $pdo->exec("REVOKE ALL ON ALL TABLES IN SCHEMA public FROM {$reportUser}");
            $pdo->exec("GRANT USAGE ON SCHEMA public TO {$reportUser}");
            $pdo->exec("GRANT SELECT ON v_case_overview, v_lawyer_leaderboard, mv_district_stats, mv_monthly_trends TO {$reportUser}");

            $routineGrants = file_get_contents($root . DIRECTORY_SEPARATOR . 'routines' . DIRECTORY_SEPARATOR . '04_routine_grants.sql');
            if ($routineGrants !== false) {
                $pdo->exec($routineGrants);
            }
            echo "Least-privilege roles jh_app and jh_report configured.\n";
        } catch (Throwable $e) {
            fwrite(STDERR, "Warning: Could not provision separate DB roles (common on single-role managed Postgres hosts): " . jh_redact_secrets($e->getMessage()) . "\n");
            fwrite(STDERR, "Continuing using primary DATABASE_URL role.\n");
        }
    }

    // Optional initial Admin bootstrap if INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD are set
    $initAdminEmail = strtolower(trim(jh_env('INITIAL_ADMIN_EMAIL')));
    $initAdminPass  = jh_env('INITIAL_ADMIN_PASSWORD');
    if ($initAdminEmail !== '' && $initAdminPass !== '') {
        $check = $pdo->prepare('SELECT user_id FROM users WHERE LOWER(email) = :email');
        $check->execute([':email' => $initAdminEmail]);
        if (!$check->fetchColumn()) {
            $distCode = jh_env('INITIAL_ADMIN_DISTRICT_CODE', 'BD-DHK-DHK');
            $dStmt = $pdo->prepare('SELECT district_id FROM districts WHERE district_code = :code');
            $dStmt->execute([':code' => $distCode]);
            $distId = (int) ($dStmt->fetchColumn() ?: 18);

            $ins = $pdo->prepare(
                "INSERT INTO users (full_name, email, phone, password_hash, role, district_id, is_verified)
                 VALUES (:name, :email, :phone, fn_hash_password(:pw), 'ADMIN', :did, TRUE)"
            );
            $ins->execute([
                ':name'  => jh_env('INITIAL_ADMIN_NAME', 'System Administrator'),
                ':email' => $initAdminEmail,
                ':phone' => jh_env('INITIAL_ADMIN_PHONE', '+8801700000401'),
                ':pw'    => $initAdminPass,
                ':did'   => $distId,
            ]);
            echo "Initial ADMIN account created for {$initAdminEmail}.\n";
        } else {
            echo "Initial ADMIN account {$initAdminEmail} already exists (preserved).\n";
        }
    }

    echo "Database migration completed safely.\n";
} catch (Throwable $e) {
    fwrite(STDERR, "Migration failed: " . jh_redact_secrets($e->getMessage()) . "\n");
    exit(1);
}
