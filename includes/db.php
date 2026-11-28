<?php
/**
 * File: includes/db.php
 * Purpose: Provide separate native PDO PostgreSQL connections for application CRUD
 *          (jh_app) and read-only reporting (jh_report), plus migration admin CLI.
 * Author: [Your Name / DIU ID]
 */

declare(strict_types=1);

require_once __DIR__ . '/config.php';

function jh_build_pdo(string $user, string $password): PDO
{
    $cfg = jh_config()['db'];
    $dsn = sprintf(
        'pgsql:host=%s;port=%s;dbname=%s;sslmode=%s',
        $cfg['host'],
        $cfg['port'],
        $cfg['dbname'],
        $cfg['sslmode']
    );

    return new PDO($dsn, $user, $password, [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);
}

function get_app_pdo(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $cfg = jh_config()['db'];
        $pdo = jh_build_pdo($cfg['app_user'], $cfg['app_pass']);
    }
    return $pdo;
}

function get_report_pdo(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $cfg = jh_config()['db'];
        $pdo = jh_build_pdo($cfg['report_user'], $cfg['report_pass']);
    }
    return $pdo;
}

function get_admin_pdo(?string $overrideDbName = null): PDO
{
    $cfg = jh_config()['db'];
    $dsn = sprintf(
        'pgsql:host=%s;port=%s;dbname=%s;sslmode=%s',
        $cfg['host'],
        $cfg['port'],
        $overrideDbName ?? $cfg['dbname'],
        $cfg['sslmode']
    );
    return new PDO($dsn, $cfg['admin_user'], $cfg['admin_pass'], [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);
}

function set_pg_actor_id(PDO $pdo, ?int $userId): void
{
    $stmt = $pdo->prepare("SELECT set_config('app.current_user_id', :uid, true)");
    $stmt->execute([':uid' => $userId !== null ? (string) $userId : '']);
}
