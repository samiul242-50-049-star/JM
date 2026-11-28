<?php
/**
 * File: api/evidence.php
 * Purpose: Authorized evidence upload, streaming download from private storage,
 *          and real SHA-256 disk integrity verification.
 * Author: [Your Name / DIU ID]
 */

declare(strict_types=1);

function handle_evidence_action(string $action): void
{
    $pdo = get_app_pdo();
    $user = require_auth($pdo);

    if ($action === 'evidence_upload') {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            json_error('Method not allowed.', 405);
        }
        verify_csrf_token_or_abort();

        $caseId = (int) ($_POST['caseId'] ?? 0);
        $desc   = trim((string) ($_POST['description'] ?? ''));
        if ($caseId <= 0) {
            json_error('Invalid case ID.', 400);
        }

        // Verify caller is the case's litigant or selected lawyer
        $authStmt = $pdo->prepare(
            'SELECT case_id, litigant_id, selected_lawyer_id FROM cases WHERE case_id = :cid AND is_deleted = FALSE'
        );
        $authStmt->execute([':cid' => $caseId]);
        $c = $authStmt->fetch();
        if (!$c) {
            json_error('Case not found.', 404);
        }
        $isAllowed = ((int) $c['litigant_id'] === $user['id'])
            || ($c['selected_lawyer_id'] !== null && (int) $c['selected_lawyer_id'] === $user['id']);
        if (!$isAllowed) {
            json_error('Only the case litigant or selected lawyer can upload evidence.', 403);
        }

        if (empty($_FILES['evidence'])) {
            json_error('Please choose a PDF, JPG, or PNG file.', 422);
        }

        try {
            $stored = store_uploaded_evidence($_FILES['evidence']);
        } catch (RuntimeException $e) {
            json_error($e->getMessage(), 422);
        }

        try {
            $pdo->beginTransaction();
            set_pg_actor_id($pdo, $user['id']);
            $evStmt = $pdo->prepare(load_sql_query('evidence_insert'));
            $evStmt->execute([
                ':case_id'           => $caseId,
                ':uploaded_by'       => $user['id'],
                ':original_filename' => $stored['original_filename'],
                ':stored_filename'   => $stored['stored_filename'],
                ':mime_type'         => $stored['mime_type'],
                ':file_size_bytes'   => $stored['file_size_bytes'],
                ':sha256_hash'       => $stored['sha256_hash'],
                ':description'       => $desc !== '' ? mb_substr($desc, 0, 255) : 'Uploaded case document',
            ]);
            $row = $evStmt->fetch();
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            if (is_file($stored['disk_path'])) {
                @unlink($stored['disk_path']);
            }
            json_error('Failed to record evidence metadata in database.', 500);
        }

        json_response([
            'ok'       => true,
            'evidence' => $row,
            'message'  => 'Evidence uploaded and hashed securely.',
        ], 201);
    }

    if ($action === 'evidence_download' || $action === 'evidence_verify') {
        $evidenceId = (int) ($_GET['evidence_id'] ?? $_POST['evidence_id'] ?? 0);
        if ($evidenceId <= 0) {
            json_error('Invalid evidence ID.', 400);
        }

        $stmt = $pdo->prepare(load_sql_query('evidence_get_authorized'));
        $stmt->execute([
            ':evidence_id'        => $evidenceId,
            ':viewer_id'          => $user['id'],
            ':viewer_role'        => $user['role'],
            ':viewer_district_id' => $user['districtId'],
        ]);
        $ev = $stmt->fetch();

        if (!$ev) {
            json_error('Evidence not found or access denied.', 403);
        }

        try {
            $diskPath = safe_evidence_path($ev['stored_filename']);
        } catch (RuntimeException $e) {
            json_error($e->getMessage(), 404);
        }

        $actualSha = hash_file('sha256', $diskPath);
        $verified = $actualSha !== false && hash_equals(strtolower($ev['sha256_hash']), strtolower($actualSha));

        if ($action === 'evidence_verify') {
            if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
                json_error('Method not allowed.', 405);
            }
            verify_csrf_token_or_abort();
            json_response([
                'ok'           => true,
                'verified'     => $verified,
                'expectedHash' => $ev['sha256_hash'],
                'actualHash'   => $actualSha,
                'message'      => $verified
                    ? 'Integrity verified: disk SHA-256 matches stored database hash.'
                    : 'Integrity warning: file hash on disk does not match stored database record.',
            ]);
        }

        // Stream authorized download
        $safeDownloadName = preg_replace('/[^A-Za-z0-9._-]/', '_', (string) $ev['original_filename']);
        header('Content-Type: ' . $ev['mime_type']);
        header('Content-Length: ' . (string) filesize($diskPath));
        header('Content-Disposition: attachment; filename="' . $safeDownloadName . '"');
        header('X-Content-Type-Options: nosniff');
        header('Cache-Control: private, no-store');
        readfile($diskPath);
        exit;
    }
}
