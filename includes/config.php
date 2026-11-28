<?php
/**
 * File: includes/config.php
 * Purpose: Load environment configuration (.env or host environment variables),
 *          parse managed PostgreSQL DATABASE_URL, and expose runtime settings.
 * Author: [Your Name / DIU ID]
 */

declare(strict_types=1);

function jh_load_env(string $envPath): void
{
    if (!is_file($envPath) || !is_readable($envPath)) {
        return;
    }

    $lines = file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if ($lines === false) {
        return;
    }

    foreach ($lines as $line) {
        $trimmed = trim($line);
        if ($trimmed === '' || str_starts_with($trimmed, '#')) {
            continue;
        }
        $pos = strpos($trimmed, '=');
        if ($pos === false) {
            continue;
        }
        $key = trim(substr($trimmed, 0, $pos));
        $val = trim(substr($trimmed, $pos + 1));

        if (
            (str_starts_with($val, '"') && str_ends_with($val, '"')) ||
            (str_starts_with($val, "'") && str_ends_with($val, "'"))
        ) {
            $val = substr($val, 1, -1);
        }

        if (getenv($key) === false) {
            putenv($key . '=' . $val);
            $_ENV[$key] = $val;
        }
    }
}

function jh_env(string $key, string $default = ''): string
{
    $val = getenv($key);
    if ($val === false) {
        return $_ENV[$key] ?? $default;
    }
    return (string) $val;
}

function jh_parse_database_url(string $url): ?array
{
    if ($url === '') {
        return null;
    }
    $parts = parse_url($url);
    if ($parts === false || empty($parts['host'])) {
        return null;
    }
    $query = [];
    if (!empty($parts['query'])) {
        parse_str($parts['query'], $query);
    }
    return [
        'host'    => $parts['host'],
        'port'    => (string) ($parts['port'] ?? 5432),
        'dbname'  => ltrim((string) ($parts['path'] ?? ''), '/'),
        'user'    => isset($parts['user']) ? urldecode($parts['user']) : '',
        'pass'    => isset($parts['pass']) ? urldecode($parts['pass']) : '',
        'sslmode' => isset($query['sslmode']) ? (string) $query['sslmode'] : null,
    ];
}

function jh_config(): array
{
    static $cfg = null;
    if ($cfg !== null) {
        return $cfg;
    }

    $root = dirname(__DIR__);
    jh_load_env($root . DIRECTORY_SEPARATOR . '.env');

    $dbUrl = jh_parse_database_url(jh_env('DATABASE_URL'));

    $host    = $dbUrl['host'] ?? jh_env('DB_HOST', jh_env('PGHOST', '127.0.0.1'));
    $port    = $dbUrl['port'] ?? jh_env('DB_PORT', jh_env('PGPORT', '5432'));
    $dbname  = ($dbUrl && $dbUrl['dbname'] !== '') ? $dbUrl['dbname'] : jh_env('DB_NAME', jh_env('PGDATABASE', 'justicehammer_bd'));
    $sslmode = $dbUrl['sslmode'] ?? jh_env('DB_SSLMODE', 'prefer');

    $adminUser = jh_env('DB_ADMIN_USER', $dbUrl['user'] ?? jh_env('PGUSER', 'postgres'));
    $adminPass = jh_env('DB_ADMIN_PASSWORD', $dbUrl['pass'] ?? jh_env('PGPASSWORD', ''));

    $appUser = jh_env('DB_APP_USER', 'jh_app');
    $appPass = jh_env('DB_APP_PASSWORD', '');
    if ($appPass === '' && $dbUrl !== null) {
        // Fallback for single-role managed PostgreSQL providers that disallow CREATEROLE
        $appUser = $adminUser;
        $appPass = $adminPass;
    }

    $reportUser = jh_env('DB_REPORT_USER', 'jh_report');
    $reportPass = jh_env('DB_REPORT_PASSWORD', '');
    if ($reportPass === '' && $dbUrl !== null) {
        $reportUser = $adminUser;
        $reportPass = $adminPass;
    }

    $rawStorage = jh_env('EVIDENCE_STORAGE_DIR', 'storage/evidence');
    $storageDir = str_starts_with($rawStorage, '/') || preg_match('/^[A-Za-z]:[\\\\\/]/', $rawStorage)
        ? $rawStorage
        : $root . DIRECTORY_SEPARATOR . str_replace(['/', '\\'], DIRECTORY_SEPARATOR, $rawStorage);

    $cfg = [
        'root'              => $root,
        'app_env'           => jh_env('APP_ENV', 'production'),
        'app_url'           => jh_env('APP_URL', ''),
        'session_name'      => jh_env('SESSION_NAME', 'jh_bd_session'),
        'cookie_secure'     => jh_env('COOKIE_SECURE', 'auto'),
        'trust_proxy'       => jh_env('TRUST_PROXY_HEADERS', 'true') === 'true',
        'storage_dir'       => $storageDir,
        'max_evidence_bytes'=> (int) jh_env('MAX_EVIDENCE_BYTES', '5242880'),
        'db' => [
            'host'        => $host,
            'port'        => $port,
            'dbname'      => $dbname,
            'sslmode'     => $sslmode,
            'admin_user'  => $adminUser,
            'admin_pass'  => $adminPass,
            'app_user'    => $appUser,
            'app_pass'    => $appPass,
            'report_user' => $reportUser,
            'report_pass' => $reportPass,
        ],
    ];

    return $cfg;
}
