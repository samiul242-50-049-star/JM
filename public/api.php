<?php
/**
 * File: public/api.php
 * Purpose: Single JSON API front controller under public/ web root routing actions
 *          to modular backend handlers outside public/.
 * Author: [Your Name / DIU ID]
 */

declare(strict_types=1);

require_once dirname(__DIR__) . '/includes/config.php';
require_once dirname(__DIR__) . '/includes/db.php';
require_once dirname(__DIR__) . '/includes/query_loader.php';
require_once dirname(__DIR__) . '/includes/security.php';
require_once dirname(__DIR__) . '/api/auth.php';
require_once dirname(__DIR__) . '/api/cases.php';
require_once dirname(__DIR__) . '/api/evidence.php';
require_once dirname(__DIR__) . '/api/workflow.php';
require_once dirname(__DIR__) . '/api/admin.php';

send_security_headers();
start_secure_session();

$action = (string) ($_GET['action'] ?? '');

try {
    switch ($action) {
        case 'health':
            get_app_pdo()->query('SELECT 1')->fetchColumn();
            json_response(['ok' => true, 'status' => 'healthy']);
            break;

        case 'bootstrap':
        case 'register':
        case 'login':
        case 'logout':
            handle_auth_action($action);
            break;

        case 'cases_list':
        case 'case_create':
        case 'case_detail':
            handle_cases_action($action);
            break;

        case 'evidence_upload':
        case 'evidence_download':
        case 'evidence_verify':
            handle_evidence_action($action);
            break;

        case 'assign_official':
        case 'express_interest':
        case 'withdraw_interest':
        case 'select_lawyer':
        case 'send_chat':
        case 'official_update':
        case 'mark_solved':
        case 'submit_rating':
        case 'mark_notification_read':
        case 'mark_all_read':
            handle_workflow_action($action);
            break;

        case 'admin_dashboard_data':
        case 'verify_lawyer':
        case 'sql_explorer':
        case 'rollback_demo':
        case 'cascade_preview':
        case 'cascade_delete':
            handle_admin_action($action);
            break;

        default:
            json_error('Unknown API action.', 404);
    }
} catch (PDOException $e) {
    $cfg = jh_config();
    $msg = ($cfg['app_env'] === 'development')
        ? 'Database error: ' . $e->getMessage()
        : 'Database request failed. Please check server logs.';
    json_error($msg, 500);
} catch (Throwable $e) {
    $cfg = jh_config();
    $msg = ($cfg['app_env'] === 'development')
        ? 'Server error: ' . $e->getMessage()
        : 'Unexpected server error.';
    json_error($msg, 500);
}
