<?php
/**
 * File: api/cases.php
 * Purpose: Role-scoped case listing, atomic case filing with optional evidence,
 *          and server-authorized case detail retrieval.
 * Author: [Your Name / DIU ID]
 */

declare(strict_types=1);

function format_case_row(array $row): array
{
    return [
        'id'                      => (int) $row['case_id'],
        'trackingCode'            => $row['tracking_code'],
        'title'                   => $row['title'],
        'category'                => $row['category'],
        'description'             => $row['description'] ?? null,
        'status'                  => $row['status'],
        'priority'                => $row['priority'],
        'prioritySource'          => $row['priority_source'],
        'priorityRank'            => (int) $row['priority_rank'],
        'incidentDate'            => $row['incident_date'],
        'createdOn'               => $row['created_on'],
        'lastUpdatedOn'           => $row['last_updated_on'],
        'solvedOn'                => $row['solved_on'],
        'closedOn'                => $row['closed_on'],
        'ageDays'                 => (float) $row['age_days'],
        'districtId'              => (int) $row['district_id'],
        'districtName'            => $row['district_name'],
        'divisionName'            => $row['division_name'],
        'litigantId'              => (int) $row['litigant_id'],
        'litigantName'            => $row['litigant_name'],
        'assignedOfficialId'      => $row['assigned_official_id'] !== null ? (int) $row['assigned_official_id'] : null,
        'officialName'            => $row['official_name'],
        'selectedLawyerId'        => $row['selected_lawyer_id'] !== null ? (int) $row['selected_lawyer_id'] : null,
        'lawyerName'              => $row['lawyer_name'],
        'evidenceCount'           => (int) $row['evidence_count'],
        'interestedLawyersCount'  => (int) $row['interested_lawyers_count'],
        'hasMyPendingInterest'    => isset($row['has_my_pending_interest']) ? (bool) $row['has_my_pending_interest'] : false,
    ];
}

function handle_cases_action(string $action): void
{
    $pdo = get_app_pdo();
    $user = require_auth($pdo);

    if ($action === 'cases_list') {
        $filterDistrict = isset($_GET['district_id']) && $_GET['district_id'] !== '' && $_GET['district_id'] !== 'ALL'
            ? (int) $_GET['district_id']
            : null;
        $filterStatus = isset($_GET['status']) && $_GET['status'] !== '' && $_GET['status'] !== 'ALL'
            ? strtoupper(trim((string) $_GET['status']))
            : null;
        $filterPriority = isset($_GET['priority']) && $_GET['priority'] !== '' && $_GET['priority'] !== 'ALL'
            ? strtoupper(trim((string) $_GET['priority']))
            : null;
        $searchTerm = isset($_GET['search']) && trim((string) $_GET['search']) !== ''
            ? trim((string) $_GET['search'])
            : null;

        $stmt = $pdo->prepare(load_sql_query('cases_list_scoped'));
        $stmt->bindValue(':viewer_id', $user['id'], PDO::PARAM_INT);
        $stmt->bindValue(':viewer_role', $user['role'], PDO::PARAM_STR);
        $stmt->bindValue(':viewer_district_id', $user['districtId'], PDO::PARAM_INT);
        $stmt->bindValue(':viewer_verified', $user['isVerified'], PDO::PARAM_BOOL);
        $stmt->bindValue(':filter_district_id', $filterDistrict, $filterDistrict === null ? PDO::PARAM_NULL : PDO::PARAM_INT);
        $stmt->bindValue(':filter_status', $filterStatus, $filterStatus === null ? PDO::PARAM_NULL : PDO::PARAM_STR);
        $stmt->bindValue(':filter_priority', $filterPriority, $filterPriority === null ? PDO::PARAM_NULL : PDO::PARAM_STR);
        $stmt->bindValue(':search_term', $searchTerm, $searchTerm === null ? PDO::PARAM_NULL : PDO::PARAM_STR);
        $stmt->execute();

        $rows = $stmt->fetchAll();

        $notifStmt = $pdo->prepare(load_sql_query('notifications_list'));
        $notifStmt->execute([':user_id' => $user['id']]);
        $notifs = array_map(static fn(array $n): array => [
            'id'        => (int) $n['notification_id'],
            'caseId'    => $n['case_id'] !== null ? (int) $n['case_id'] : null,
            'title'     => $n['title'],
            'message'   => $n['message'],
            'isRead'    => (bool) $n['is_read'],
            'createdOn' => $n['created_on'],
        ], $notifStmt->fetchAll());

        json_response([
            'ok'            => true,
            'cases'         => array_map('format_case_row', $rows),
            'notifications' => $notifs,
        ]);
    }

    if ($action === 'case_create') {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            json_error('Method not allowed.', 405);
        }
        verify_csrf_token_or_abort();
        if ($user['role'] !== 'LITIGANT') {
            json_error('Only Litigant accounts can file new cases.', 403);
        }

        $title        = trim((string) ($_POST['title'] ?? ''));
        $category     = strtoupper(trim((string) ($_POST['category'] ?? 'OTHER')));
        $districtId   = (int) ($_POST['districtId'] ?? 0);
        $incidentDate = trim((string) ($_POST['incidentDate'] ?? ''));
        $priority     = strtoupper(trim((string) ($_POST['priority'] ?? 'MEDIUM')));
        $description  = trim((string) ($_POST['description'] ?? ''));
        $evDesc       = trim((string) ($_POST['evidenceDesc'] ?? ''));

        $allowedCats = [
            'LAND_DISPUTE', 'DOMESTIC_VIOLENCE', 'CYBER_CRIME', 'LABOR_RIGHTS',
            'CONSUMER_FRAUD', 'FAMILY_LAW', 'CRIMINAL_COMPLAINT',
            'CIVIL_CONTRACT', 'ENVIRONMENTAL', 'OTHER',
        ];
        if (mb_strlen($title) < 5) {
            json_error('Case title must be at least 5 characters.', 422);
        }
        if (mb_strlen($description) < 15) {
            json_error('Please enter at least 15 characters describing the case.', 422);
        }
        if ($districtId <= 0) {
            json_error('Please select a valid Bangladesh district.', 422);
        }
        if (!in_array($category, $allowedCats, true)) {
            $category = 'OTHER';
        }
        if (!in_array($priority, ['LOW', 'MEDIUM', 'HIGH'], true)) {
            $priority = 'MEDIUM';
        }
        $prioritySource = $priority === 'MEDIUM' ? 'DEFAULT' : 'RULE';
        $incidentVal = ($incidentDate !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $incidentDate))
            ? $incidentDate
            : null;

        $storedEvidence = null;
        if (!empty($_FILES['evidence']) && ($_FILES['evidence']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
            try {
                $storedEvidence = store_uploaded_evidence($_FILES['evidence']);
            } catch (RuntimeException $e) {
                json_error($e->getMessage(), 422);
            }
        }

        try {
            $pdo->beginTransaction();
            set_pg_actor_id($pdo, $user['id']);

            $stmt = $pdo->prepare(load_sql_query('case_insert'));
            $stmt->execute([
                ':litigant_id'     => $user['id'],
                ':district_id'     => $districtId,
                ':title'           => $title,
                ':category'        => $category,
                ':description'     => $description,
                ':incident_date'   => $incidentVal,
                ':priority'        => $priority,
                ':priority_source' => $prioritySource,
            ]);
            $created = $stmt->fetch();
            $caseId = (int) $created['case_id'];

            if ($storedEvidence !== null) {
                $evStmt = $pdo->prepare(load_sql_query('evidence_insert'));
                $evStmt->execute([
                    ':case_id'           => $caseId,
                    ':uploaded_by'       => $user['id'],
                    ':original_filename' => $storedEvidence['original_filename'],
                    ':stored_filename'   => $storedEvidence['stored_filename'],
                    ':mime_type'         => $storedEvidence['mime_type'],
                    ':file_size_bytes'   => $storedEvidence['file_size_bytes'],
                    ':sha256_hash'       => $storedEvidence['sha256_hash'],
                    ':description'       => $evDesc !== '' ? mb_substr($evDesc, 0, 255) : 'Initial supporting evidence',
                ]);
            }

            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            if ($storedEvidence !== null && is_file($storedEvidence['disk_path'])) {
                @unlink($storedEvidence['disk_path']);
            }
            json_error('Failed to save case in database. Please verify your inputs.', 400);
        }

        json_response([
            'ok'           => true,
            'caseId'       => $caseId,
            'trackingCode' => $created['tracking_code'],
            'message'      => 'Case saved in PostgreSQL. Tracking code: ' . $created['tracking_code'],
        ], 201);
    }

    if ($action === 'case_detail') {
        $caseId = (int) ($_GET['case_id'] ?? 0);
        if ($caseId <= 0) {
            json_error('Invalid case ID.', 400);
        }

        $stmt = $pdo->prepare(load_sql_query('case_get_authorized'));
        $stmt->bindValue(':case_id', $caseId, PDO::PARAM_INT);
        $stmt->bindValue(':viewer_id', $user['id'], PDO::PARAM_INT);
        $stmt->bindValue(':viewer_role', $user['role'], PDO::PARAM_STR);
        $stmt->bindValue(':viewer_district_id', $user['districtId'], PDO::PARAM_INT);
        $stmt->bindValue(':viewer_verified', $user['isVerified'], PDO::PARAM_BOOL);
        $stmt->execute();
        $caseRow = $stmt->fetch();

        if (!$caseRow) {
            json_error('Case not found or you are not authorized to view it.', 403);
        }

        $tlStmt = $pdo->prepare(load_sql_query('case_timeline'));
        $tlStmt->execute([':case_id' => $caseId]);
        $timeline = array_map(static fn(array $t): array => [
            'id'        => (int) $t['timeline_id'],
            'eventType' => $t['event_type'],
            'actorName' => $t['actor_name'] ?? 'System',
            'summary'   => $t['summary'],
            'createdOn' => $t['created_on'],
        ], $tlStmt->fetchAll());

        $evStmt = $pdo->prepare(load_sql_query('case_evidence'));
        $evStmt->execute([':case_id' => $caseId]);
        $evidence = array_map(static fn(array $e): array => [
            'id'               => (int) $e['evidence_id'],
            'originalFilename' => $e['original_filename'],
            'mimeType'         => $e['mime_type'],
            'fileSizeBytes'    => (int) $e['file_size_bytes'],
            'sha256Hash'       => $e['sha256_hash'],
            'description'      => $e['description'],
            'uploaderName'     => $e['uploader_name'],
            'createdOn'        => $e['created_on'],
        ], $evStmt->fetchAll());

        $intStmt = $pdo->prepare(load_sql_query('case_interests'));
        $intStmt->execute([':case_id' => $caseId]);
        $interests = array_map(static fn(array $i): array => [
            'lawyerId'       => (int) $i['lawyer_id'],
            'lawyerName'     => $i['lawyer_name'],
            'barCouncilNo'   => $i['bar_council_no'],
            'avgRating'      => (float) $i['avg_rating'],
            'totalRatings'   => (int) $i['total_ratings'],
            'proposalNote'   => $i['proposal_note'],
            'interestStatus' => $i['interest_status'],
            'createdOn'      => $i['created_on'],
        ], $intStmt->fetchAll());

        // Chat messages are visible only to the case litigant and selected lawyer
        $messages = [];
        $canViewChat = ((int) $caseRow['litigant_id'] === $user['id'])
            || ($caseRow['selected_lawyer_id'] !== null && (int) $caseRow['selected_lawyer_id'] === $user['id']);
        if ($canViewChat) {
            $chatStmt = $pdo->prepare(load_sql_query('case_chat'));
            $chatStmt->execute([':case_id' => $caseId]);
            $messages = array_map(static fn(array $m): array => [
                'id'          => (int) $m['message_id'],
                'senderId'    => (int) $m['sender_id'],
                'senderName'  => $m['sender_name'],
                'messageText' => $m['message_text'],
                'createdOn'   => $m['created_on'],
            ], $chatStmt->fetchAll());
        }

        $rateStmt = $pdo->prepare(load_sql_query('case_rating'));
        $rateStmt->execute([':case_id' => $caseId]);
        $rateRow = $rateStmt->fetch();
        $rating = $rateRow ? [
            'id'            => (int) $rateRow['rating_id'],
            'rating'        => (int) $rateRow['rating'],
            'reviewComment' => $rateRow['review_comment'],
            'createdOn'     => $rateRow['created_on'],
        ] : null;

        // If Admin, also include officials in the same district for assignment dropdown
        $districtOfficials = [];
        if ($user['role'] === 'ADMIN') {
            $offStmt = $pdo->prepare(
                "SELECT user_id, full_name, email FROM users
                 WHERE role = 'OFFICIAL' AND district_id = :did AND is_deleted = FALSE
                 ORDER BY full_name ASC"
            );
            $offStmt->execute([':did' => (int) $caseRow['district_id']]);
            $districtOfficials = array_map(static fn(array $o): array => [
                'id'       => (int) $o['user_id'],
                'fullName' => $o['full_name'],
                'email'    => $o['email'],
            ], $offStmt->fetchAll());
        }

        json_response([
            'ok'                => true,
            'case'              => format_case_row($caseRow),
            'timeline'          => $timeline,
            'evidence'          => $evidence,
            'interests'         => $interests,
            'messages'          => $messages,
            'rating'            => $rating,
            'districtOfficials' => $districtOfficials,
        ]);
    }
}
