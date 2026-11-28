<?php
/**
 * File: scripts/create_staff_user.php
 * Purpose: CLI provisioning tool for ADMIN and OFFICIAL accounts (since public
 *          registration allows only LITIGANT and LAWYER).
 * Author: [Your Name / DIU ID]
 *
 * Usage:
 *   php scripts/create_staff_user.php --role=ADMIN --name="System Admin" --email="admin@example.bd" --phone="+8801700000401" --district="BD-DHK-DHK" --password="StrongPassword123!"
 *   php scripts/create_staff_user.php --role=OFFICIAL --name="Md. Kamrul Hasan" --email="kamrul@example.bd" --phone="+8801700000301" --district="BD-DHK-DHK" --password="StrongPassword123!"
 */

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    fwrite(STDERR, "Run this script from CLI only.\n");
    exit(1);
}

require_once dirname(__DIR__) . '/includes/config.php';
require_once dirname(__DIR__) . '/includes/db.php';

$opts = getopt('', ['role:', 'name:', 'email:', 'phone:', 'district:', 'password:']);
$role     = strtoupper(trim((string) ($opts['role'] ?? '')));
$name     = trim((string) ($opts['name'] ?? ''));
$email    = strtolower(trim((string) ($opts['email'] ?? '')));
$phone    = trim((string) ($opts['phone'] ?? ''));
$distCode = strtoupper(trim((string) ($opts['district'] ?? 'BD-DHK-DHK')));
$password = (string) ($opts['password'] ?? '');

if (!in_array($role, ['ADMIN', 'OFFICIAL'], true)) {
    fwrite(STDERR, "Error: --role must be ADMIN or OFFICIAL.\n");
    exit(1);
}
if (mb_strlen($name) < 2 || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 8) {
    fwrite(STDERR, "Error: Valid --name, --email, and --password (min 8 chars) are required.\n");
    exit(1);
}

$pdo = get_admin_pdo();
$dStmt = $pdo->prepare('SELECT district_id, name_en FROM districts WHERE district_code = :code OR LOWER(name_en) = LOWER(:name)');
$dStmt->execute([':code' => $distCode, ':name' => $distCode]);
$dist = $dStmt->fetch();

if (!$dist) {
    fwrite(STDERR, "Error: Unknown district code or name '{$distCode}'.\n");
    exit(1);
}

try {
    $stmt = $pdo->prepare(
        "INSERT INTO users (full_name, email, phone, password_hash, role, district_id, is_verified)
         VALUES (:name, :email, :phone, fn_hash_password(:pw), :role, :did, TRUE)
         RETURNING user_id"
    );
    $stmt->execute([
        ':name'  => $name,
        ':email' => $email,
        ':phone' => $phone !== '' ? $phone : '+8801700000000',
        ':pw'    => $password,
        ':role'  => $role,
        ':did'   => (int) $dist['district_id'],
    ]);
    $uid = $stmt->fetchColumn();
    echo "Provisioned {$role} account #{$uid}: {$email} in {$dist['name_en']} District.\n";
} catch (PDOException $e) {
    if ($e->getCode() === '23505') {
        fwrite(STDERR, "Error: Email {$email} is already registered.\n");
        exit(1);
    }
    throw $e;
}
