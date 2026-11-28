<?php
/**
 * File: includes/security.php
 * Purpose: Session hardening, HTTPS cookie configuration, CSRF validation,
 *          RBAC authorization helpers, and path-confined evidence storage helpers.
 * Author: [Your Name / DIU ID]
 */

declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/query_loader.php';

function is_https_request(): bool
{
    $cfg = jh_config();
    if ($cfg['cookie_secure'] === 'true') {
        return true;
    }
    if ($cfg['cookie_secure'] === 'false') {
        return false;
    }
    if (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') {
        return true;
    }
    if ($cfg['trust_proxy']) {
        $proto = strtolower((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? ''));
        if ($proto === 'https') {
            return true;
        }
    }
    return false;
}

function send_security_headers(): void
{
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    if (is_https_request()) {
        header('Strict-Transport-Security: max-age=31536000; includeSubDomains');
    }
}

function start_secure_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    $cfg = jh_config();
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');

    session_name($cfg['session_name']);
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'domain'   => '',
        'secure'   => is_https_request(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);

    session_start();
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
}

function get_csrf_token(): string
{
    start_secure_session();
    return (string) $_SESSION['csrf_token'];
}

function verify_csrf_token_or_abort(): void
{
    start_secure_session();
    $sessionToken = (string) ($_SESSION['csrf_token'] ?? '');
    $headerToken  = (string) ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
    $postToken    = (string) ($_POST['csrf_token'] ?? '');
    $supplied     = $headerToken !== '' ? $headerToken : $postToken;

    if ($sessionToken === '' || $supplied === '' || !hash_equals($sessionToken, $supplied)) {
        json_error('Invalid or missing CSRF token. Refresh the page and try again.', 403);
    }
}

function json_response(array $payload, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function json_error(string $message, int $status = 400): never
{
    json_response(['ok' => false, 'error' => $message], $status);
}

function read_json_input(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function current_authenticated_user(PDO $pdo): ?array
{
    start_secure_session();
    if (empty($_SESSION['user_id'])) {
        return null;
    }

    $stmt = $pdo->prepare(load_sql_query('auth_user_by_id'));
    $stmt->execute([':user_id' => (int) $_SESSION['user_id']]);
    $user = $stmt->fetch();

    if (!$user) {
        $_SESSION = [];
        return null;
    }

    return [
        'id'            => (int) $user['user_id'],
        'fullName'      => $user['full_name'],
        'email'         => $user['email'],
        'phone'         => $user['phone'],
        'role'          => $user['role'],
        'districtId'    => (int) $user['district_id'],
        'districtName'  => $user['district_name'],
        'barCouncilNo'  => $user['bar_council_no'],
        'isVerified'    => (bool) $user['is_verified'],
        'avgRating'     => (float) $user['avg_rating'],
        'totalRatings'  => (int) $user['total_ratings'],
    ];
}

function require_auth(PDO $pdo, array $allowedRoles = []): array
{
    $user = current_authenticated_user($pdo);
    if (!$user) {
        json_error('Authentication required. Please sign in.', 401);
    }
    if (!empty($allowedRoles) && !in_array($user['role'], $allowedRoles, true)) {
        json_error('Access denied for your account role.', 403);
    }
    return $user;
}

function ensure_storage_dir(): string
{
    $dir = jh_config()['storage_dir'];
    if (!is_dir($dir)) {
        if (!mkdir($dir, 0750, true) && !is_dir($dir)) {
            throw new RuntimeException('Unable to initialize private evidence storage directory.');
        }
    }
    $real = realpath($dir);
    if ($real === false) {
        throw new RuntimeException('Unable to resolve private evidence storage directory.');
    }
    return $real;
}

function safe_evidence_path(string $storedFilename): string
{
    $baseName = basename($storedFilename);
    if ($baseName !== $storedFilename || !preg_match('/^ev_[a-f0-9]+\.(pdf|jpg|png)$/', $baseName)) {
        throw new RuntimeException('Invalid stored evidence filename.');
    }

    $baseDir = ensure_storage_dir();
    $candidate = $baseDir . DIRECTORY_SEPARATOR . $baseName;
    if (!is_file($candidate)) {
        throw new RuntimeException('Evidence file missing from private storage.');
    }

    $realFile = realpath($candidate);
    if ($realFile === false || !str_starts_with($realFile, $baseDir . DIRECTORY_SEPARATOR)) {
        throw new RuntimeException('Path traversal blocked.');
    }

    return $realFile;
}

function store_uploaded_evidence(array $file): array
{
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        throw new RuntimeException('Evidence file upload failed (code ' . (int) ($file['error'] ?? -1) . ').');
    }

    $maxBytes = jh_config()['max_evidence_bytes'];
    $size = (int) ($file['size'] ?? 0);
    if ($size <= 0 || $size > $maxBytes) {
        throw new RuntimeException('Evidence file must be between 1 byte and 5 MB.');
    }

    $tmpPath = (string) ($file['tmp_name'] ?? '');
    if ($tmpPath === '' || !is_uploaded_file($tmpPath)) {
        throw new RuntimeException('Invalid uploaded file source.');
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = (string) $finfo->file($tmpPath);
    $extMap = [
        'application/pdf' => 'pdf',
        'image/jpeg'      => 'jpg',
        'image/png'       => 'png',
    ];
    if (!isset($extMap[$mime])) {
        throw new RuntimeException('Only PDF, JPG, and PNG evidence files are allowed.');
    }

    $storageDir = ensure_storage_dir();
    $storedFilename = 'ev_' . bin2hex(random_bytes(16)) . '.' . $extMap[$mime];
    $destPath = $storageDir . DIRECTORY_SEPARATOR . $storedFilename;

    if (!move_uploaded_file($tmpPath, $destPath)) {
        throw new RuntimeException('Failed to store evidence file securely.');
    }
    @chmod($destPath, 0640);

    $sha256 = hash_file('sha256', $destPath);
    if ($sha256 === false) {
        @unlink($destPath);
        throw new RuntimeException('Failed to compute SHA-256 hash.');
    }

    return [
        'original_filename' => mb_substr(basename((string) ($file['name'] ?? 'evidence')), 0, 255),
        'stored_filename'   => $storedFilename,
        'mime_type'         => $mime,
        'file_size_bytes'   => $size,
        'sha256_hash'       => $sha256,
        'disk_path'         => $destPath,
    ];
}
