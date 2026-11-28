<?php
/**
 * File: api/admin.php
 * Purpose: Admin analytics (via jh_report PDO), lawyer verification, official
 *          assignment lists, SQL Query Explorer, real Rollback & Cascade Delete demos.
 * Author: [Your Name / DIU ID]
 */

declare(strict_types=1);

function handle_admin_action(string $action): void
{
    $appPdo = get_app_pdo();
    $user = require_auth($appPdo, ['ADMIN']);

    if ($action === 'admin_dashboard_data') {
        // Refresh materialized views so Admin analytics reflect latest database state
        $appPdo->exec('CALL sp_refresh_reporting_views()');

        $reportPdo = get_report_pdo();
        $districtStats = $reportPdo->query(load_sql_query('admin_district_stats_report'))->fetchAll();
        $monthlyTrends = $reportPdo->query(load_sql_query('admin_monthly_trends_report'))->fetchAll();

        $summaryRow = $reportPdo->query(
            "SELECT
                COUNT(*)::INTEGER AS total_cases,
                COUNT(*) FILTER (WHERE status IN ('FILED', 'ASSIGNED', 'IN_PROGRESS'))::INTEGER AS open_cases,
                COUNT(*) FILTER (WHERE status IN ('SOLVED', 'CLOSED'))::INTEGER AS solved_cases,
                COUNT(*) FILTER (WHERE status = 'FILED')::INTEGER AS filed_cases,
                COUNT(*) FILTER (WHERE status = 'ASSIGNED')::INTEGER AS assigned_cases,
                COUNT(*) FILTER (WHERE status = 'IN_PROGRESS')::INTEGER AS in_progress_cases,
                COUNT(*) FILTER (WHERE status = 'SOLVED')::INTEGER AS only_solved_cases,
                COUNT(*) FILTER (WHERE status = 'CLOSED')::INTEGER AS closed_cases
             FROM v_case_overview"
        )->fetch();

        $lawyers = $appPdo->query(load_sql_query('admin_lawyers_list'))->fetchAll();
        $officials = $appPdo->query(load_sql_query('admin_officials_list'))->fetchAll();

        json_response([
            'ok'            => true,
            'summary'       => $summaryRow,
            'districtStats' => $districtStats,
            'monthlyTrends' => $monthlyTrends,
            'lawyers'       => array_map(static fn(array $l): array => [
                'id'           => (int) $l['user_id'],
                'fullName'     => $l['full_name'],
                'email'        => $l['email'],
                'districtId'   => (int) $l['district_id'],
                'districtName' => $l['district_name'],
                'barCouncilNo' => $l['bar_council_no'],
                'isVerified'   => (bool) $l['is_verified'],
                'avgRating'    => (float) $l['avg_rating'],
                'totalRatings' => (int) $l['total_ratings'],
            ], $lawyers),
            'officials'     => array_map(static fn(array $o): array => [
                'id'           => (int) $o['user_id'],
                'fullName'     => $o['full_name'],
                'email'        => $o['email'],
                'districtId'   => (int) $o['district_id'],
                'districtName' => $o['district_name'],
            ], $officials),
        ]);
    }

    if ($action === 'verify_lawyer') {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            json_error('Method not allowed.', 405);
        }
        verify_csrf_token_or_abort();
        $data = read_json_input();
        $lawyerId = (int) ($data['lawyerId'] ?? 0);
        if ($lawyerId <= 0) {
            json_error('Invalid lawyer ID.', 400);
        }

        $appPdo->beginTransaction();
        $stmt = $appPdo->prepare(load_sql_query('admin_verify_lawyer'));
        $stmt->execute([':lawyer_id' => $lawyerId]);
        if ($stmt->rowCount() === 0) {
            $appPdo->rollBack();
            json_error('Lawyer account not found.', 404);
        }

        $nt = $appPdo->prepare(
            "INSERT INTO notifications (user_id, case_id, title, message)
             VALUES (:uid, NULL, 'Bar Council account verified', 'An administrator verified your lawyer account. You can now express interest in cases.')"
        );
        $nt->execute([':uid' => $lawyerId]);
        $appPdo->commit();

        json_response(['ok' => true, 'message' => 'Lawyer account verified.']);
    }

    if ($action === 'sql_explorer') {
        $queryId = (string) ($_GET['query_id'] ?? 'q1_case_overview');
        $districtId = isset($_GET['district_id']) && $_GET['district_id'] !== '' && $_GET['district_id'] !== 'ALL'
            ? (int) $_GET['district_id']
            : null;
        $status = isset($_GET['status']) && $_GET['status'] !== '' && $_GET['status'] !== 'ALL'
            ? strtoupper(trim((string) $_GET['status']))
            : null;
        $searchQuery = trim((string) ($_GET['search'] ?? 'land'));

        $allowedMap = [
            'q1_case_overview'      => ['file' => 'explorer_q1_case_overview',      'params' => ['district', 'status']],
            'q2_district_having'    => ['file' => 'explorer_q2_district_having',    'params' => ['district']],
            'q3_top_lawyers'        => ['file' => 'explorer_q3_top_lawyers',        'params' => ['district']],
            'q4_no_interest'        => ['file' => 'explorer_q4_no_interest',        'params' => ['district']],
            'q5_older_than_avg'     => ['file' => 'explorer_q5_older_than_avg',     'params' => ['district']],
            'q6_participants_union' => ['file' => 'explorer_q6_participants_union', 'params' => ['district']],
            'q7_district_except'    => ['file' => 'explorer_q7_district_except',    'params' => []],
            'q8_monthly_cte_window' => ['file' => 'explorer_q8_monthly_cte_window', 'params' => []],
            'q9_full_text_search'   => ['file' => 'explorer_q9_full_text_search',   'params' => ['district', 'status', 'search']],
        ];

        if (!isset($allowedMap[$queryId])) {
            json_error('Unknown SQL explorer query.', 400);
        }

        $meta = $allowedMap[$queryId];
        $sql = load_sql_query($meta['file']);
        $stmt = $appPdo->prepare($sql);

        if (in_array('district', $meta['params'], true)) {
            $stmt->bindValue(':district_id', $districtId, $districtId === null ? PDO::PARAM_NULL : PDO::PARAM_INT);
        }
        if (in_array('status', $meta['params'], true)) {
            $stmt->bindValue(':status', $status, $status === null ? PDO::PARAM_NULL : PDO::PARAM_STR);
        }
        if (in_array('search', $meta['params'], true)) {
            $stmt->bindValue(':search_query', $searchQuery, PDO::PARAM_STR);
        }

        $stmt->execute();
        $rows = $stmt->fetchAll();
        $columns = !empty($rows) ? array_keys($rows[0]) : [];

        json_response([
            'ok'      => true,
            'sql'     => $sql,
            'columns' => $columns,
            'rows'    => $rows,
        ]);
    }

    if ($action === 'rollback_demo') {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            json_error('Method not allowed.', 405);
        }
        verify_csrf_token_or_abort();
        $data = read_json_input();
        $simulateFailure = (bool) ($data['simulateFailure'] ?? true);

        $countFn = static function () use ($appPdo): array {
            $row = $appPdo->query(
                "SELECT
                    (SELECT COUNT(*)::INTEGER FROM cases) AS cases,
                    (SELECT COUNT(*)::INTEGER FROM timeline) AS timeline,
                    (SELECT COUNT(*)::INTEGER FROM case_history) AS case_history"
            )->fetch();
            return [
                'cases'       => (int) $row['cases'],
                'timeline'    => (int) $row['timeline'],
                'caseHistory' => (int) $row['case_history'],
            ];
        };

        $before = $countFn();
        $steps = ['BEGIN; -- Start PostgreSQL transaction'];
        $outcome = '';
        $mode = 'COMMIT';

        try {
            $appPdo->beginTransaction();
            set_pg_actor_id($appPdo, $user['id']);

            // Stage a real case insert inside the transaction
            $ins = $appPdo->prepare(load_sql_query('case_insert'));
            $ins->execute([
                ':litigant_id'     => $user['id'],
                ':district_id'     => $user['districtId'],
                ':title'           => 'Rollback Transaction Verification Case',
                ':category'        => 'OTHER',
                ':description'     => 'Temporary case staged inside PostgreSQL transaction to verify atomic rollback.',
                ':incident_date'   => null,
                ':priority'        => 'MEDIUM',
                ':priority_source' => 'DEFAULT',
            ]);
            $staged = $ins->fetch();
            $stagedId = (int) $staged['case_id'];
            $steps[] = 'INSERT INTO cases (...) RETURNING case_id=' . $stagedId . '; -- Triggers staged timeline & case_history rows';

            if ($simulateFailure) {
                $steps[] = 'INSERT INTO lawyer_ratings (..., rating) VALUES (..., 9); -- Intentional chk_ratings_score violation';
                $bad = $appPdo->prepare(
                    'INSERT INTO lawyer_ratings (case_id, litigant_id, lawyer_id, rating) VALUES (:cid, :lit_id, :law_id, 9)'
                );
                $bad->execute([':cid' => $stagedId, ':lit_id' => $user['id'], ':law_id' => $user['id']]);
            }

            $appPdo->commit();
            $steps[] = 'COMMIT; -- Persisted staged rows atomically';
            $outcome = 'Transaction committed successfully.';
        } catch (PDOException $e) {
            if ($appPdo->inTransaction()) {
                $appPdo->rollBack();
            }
            $mode = 'ROLLBACK';
            $steps[] = 'PostgreSQL raised constraint error (' . $e->getCode() . ') -> ROLLBACK executed';
            $outcome = 'PostgreSQL rolled back all staged writes in cases, timeline, and case_history.';
        }

        $after = $countFn();

        json_response([
            'ok'         => true,
            'mode'       => $mode,
            'executedAt' => date('H:i:s'),
            'before'     => $before,
            'after'      => $after,
            'steps'      => $steps,
            'outcome'    => $outcome,
        ]);
    }

    if ($action === 'cascade_preview') {
        $caseId = (int) ($_GET['case_id'] ?? 0);
        if ($caseId <= 0) {
            json_error('Invalid case ID.', 400);
        }
        $stmt = $appPdo->prepare(load_sql_query('admin_cascade_preview'));
        $stmt->execute([':case_id' => $caseId]);
        $counts = $stmt->fetch();
        json_response(['ok' => true, 'counts' => $counts]);
    }

    if ($action === 'cascade_delete') {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            json_error('Method not allowed.', 405);
        }
        verify_csrf_token_or_abort();
        $data = read_json_input();
        $caseId = (int) ($data['caseId'] ?? 0);
        if ($caseId <= 0) {
            json_error('Invalid case ID.', 400);
        }

        $prevStmt = $appPdo->prepare(load_sql_query('admin_cascade_preview'));
        $prevStmt->execute([':case_id' => $caseId]);
        $counts = $prevStmt->fetch();

        $appPdo->beginTransaction();
        $delStmt = $appPdo->prepare(load_sql_query('admin_cascade_delete'));
        $delStmt->execute([':case_id' => $caseId]);
        $deleted = $delStmt->fetch();
        if (!$deleted) {
            $appPdo->rollBack();
            json_error('Case not found.', 404);
        }
        $appPdo->commit();

        $totalRemoved = 1 + array_sum(array_map('intval', $counts ?: []));
        json_response([
            'ok'                 => true,
            'trackingCode'       => $deleted['tracking_code'],
            'title'              => $deleted['title'],
            'deletedChildCounts' => $counts,
            'totalRowsRemoved'   => $totalRemoved,
            'executedAt'         => date('H:i:s'),
            'message'            => 'Deleted ' . $deleted['tracking_code'] . ' and ' . ($totalRemoved - 1) . ' child rows via ON DELETE CASCADE.',
        ]);
    }
}
