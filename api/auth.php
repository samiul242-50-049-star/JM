<?php
/**
 * File: api/auth.php
 * Purpose: Handle authentication bootstrap, public registration (Litigant/Lawyer),
 *          login via PostgreSQL pgcrypto, and logout with session regeneration.
 * Author: [Your Name / DIU ID]
 */

declare(strict_types=1);

function handle_auth_action(string $action): void
{
    $pdo = get_app_pdo();

    if ($action === 'bootstrap') {
        $districts = $pdo->query(load_sql_query('districts_all'))->fetchAll();
        $user = current_authenticated_user($pdo);
        json_response([
            'ok'        => true,
            'csrfToken' => get_csrf_token(),
            'user'      => $user,
            'districts' => array_map(static fn(array $d): array => [
                'id'       => (int) $d['district_id'],
                'code'     => $d['district_code'],
                'name'     => $d['name_en'],
                'division' => $d['division_en'],
            ], $districts),
        ]);
    }

    if ($action === 'register') {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            json_error('Method not allowed.', 405);
        }
        verify_csrf_token_or_abort();
        $data = read_json_input();

        $fullName  = trim((string) ($data['fullName'] ?? ''));
        $email     = strtolower(trim((string) ($data['email'] ?? '')));
        $phone     = trim((string) ($data['phone'] ?? ''));
        $password  = (string) ($data['password'] ?? '');
        $role      = strtoupper(trim((string) ($data['role'] ?? '')));
        $district  = (int) ($data['districtId'] ?? 0);
        $barNo     = trim((string) ($data['barCouncilNo'] ?? ''));

        if (mb_strlen($fullName) < 2) {
            json_error('Full name must be at least 2 characters.', 422);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            json_error('Please enter a valid email address.', 422);
        }
        if (!preg_match('/^\+?[0-9\- ]{8,20}$/', $phone)) {
            json_error('Phone number must be 8 to 20 digits (optional + or -).', 422);
        }
        if (strlen($password) < 8) {
            json_error('Password must be at least 8 characters.', 422);
        }
        if (!in_array($role, ['LITIGANT', 'LAWYER'], true)) {
            json_error('Public registration is limited to Litigant or Lawyer accounts.', 422);
        }
        if ($district <= 0) {
            json_error('Please select a valid district.', 422);
        }
        if ($role === 'LAWYER' && mb_strlen($barNo) < 4) {
            json_error('Bar Council enrollment number is required for lawyer accounts.', 422);
        }

        try {
            $stmt = $pdo->prepare(load_sql_query('auth_register'));
            $stmt->execute([
                ':full_name'      => $fullName,
                ':email'          => $email,
                ':phone'          => $phone,
                ':plain_password' => $password,
                ':role'           => $role,
                ':district_id'    => $district,
                ':bar_council_no' => $role === 'LAWYER' ? $barNo : null,
            ]);
            $row = $stmt->fetch();
            $newUserId = (int) ($row['user_id'] ?? 0);
        } catch (PDOException $e) {
            if ($e->getCode() === '23505') {
                json_error('That email address or Bar Council number is already registered.', 409);
            }
            if ($e->getCode() === '23503') {
                json_error('Selected district is invalid.', 422);
            }
            json_error('Registration failed while saving account. Please verify your details.', 400);
        }

        start_secure_session();
        session_regenerate_id(true);
        $_SESSION['user_id'] = $newUserId;
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));

        $user = current_authenticated_user($pdo);
        json_response([
            'ok'        => true,
            'csrfToken' => $_SESSION['csrf_token'],
            'user'      => $user,
            'message'   => $role === 'LAWYER'
                ? 'Account created. An administrator must verify your Bar Council profile before you can express interest in cases.'
                : 'Account created and signed in.',
        ], 201);
    }

    if ($action === 'login') {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            json_error('Method not allowed.', 405);
        }
        verify_csrf_token_or_abort();
        $data = read_json_input();

        $email    = strtolower(trim((string) ($data['email'] ?? '')));
        $password = (string) ($data['password'] ?? '');

        if ($email === '' || $password === '') {
            json_error('Please enter both email and password.', 422);
        }

        $stmt = $pdo->prepare(load_sql_query('auth_login'));
        $stmt->execute([
            ':email'          => $email,
            ':plain_password' => $password,
        ]);
        $row = $stmt->fetch();

        if (!$row) {
            json_error('Invalid email or password.', 401);
        }

        start_secure_session();
        session_regenerate_id(true);
        $_SESSION['user_id'] = (int) $row['user_id'];
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));

        $user = current_authenticated_user($pdo);
        json_response([
            'ok'        => true,
            'csrfToken' => $_SESSION['csrf_token'],
            'user'      => $user,
        ]);
    }

    if ($action === 'logout') {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            json_error('Method not allowed.', 405);
        }
        verify_csrf_token_or_abort();
        start_secure_session();

        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', [
                'expires'  => time() - 42000,
                'path'     => $params['path'] ?: '/',
                'domain'   => $params['domain'] ?: '',
                'secure'   => (bool) $params['secure'],
                'httponly' => true,
                'samesite' => $params['samesite'] ?: 'Lax',
            ]);
        }
        session_destroy();

        start_secure_session();
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));

        json_response([
            'ok'        => true,
            'csrfToken' => $_SESSION['csrf_token'],
        ]);
    }
}
