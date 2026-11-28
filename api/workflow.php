<?php
/**
 * File: api/workflow.php
 * Purpose: Server-authorized case lifecycle actions (official assignment, lawyer
 *          interest/selection, chat, status update, solve, rating, notifications).
 * Author: [Your Name / DIU ID]
 */

declare(strict_types=1);

function handle_workflow_action(string $action): void
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        json_error('Method not allowed.', 405);
    }
    verify_csrf_token_or_abort();

    $pdo = get_app_pdo();
    $user = require_auth($pdo);
    $data = read_json_input();

    if ($action === 'assign_official') {
        if ($user['role'] !== 'ADMIN') {
            json_error('Only administrators can assign district officials.', 403);
        }
        $caseId = (int) ($data['caseId'] ?? 0);
        $officialId = (int) ($data['officialId'] ?? 0);
        if ($caseId <= 0 || $officialId <= 0) {
            json_error('Select both a case and a district official.', 422);
        }

        try {
            $pdo->beginTransaction();
            $stmt = $pdo->prepare(load_sql_query('proc_assign_official'));
            $stmt->execute([
                ':case_id'     => $caseId,
                ':official_id' => $officialId,
                ':admin_id'    => $user['id'],
            ]);
            $pdo->commit();
        } catch (PDOException $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            json_error('Official assignment failed: district mismatch or invalid selection.', 422);
        }

        json_response(['ok' => true, 'message' => 'District official assigned and logged in timeline.']);
    }

    if ($action === 'express_interest') {
        if ($user['role'] !== 'LAWYER') {
            json_error('Only lawyer accounts can express interest.', 403);
        }
        if (!$user['isVerified']) {
            json_error('Your lawyer account must be verified by an Admin before expressing interest.', 403);
        }
        $caseId = (int) ($data['caseId'] ?? 0);
        $proposal = trim((string) ($data['proposalNote'] ?? ''));
        if ($caseId <= 0 || mb_strlen($proposal) < 5) {
            json_error('Please include a proposal note of at least 5 characters.', 422);
        }

        try {
            $pdo->beginTransaction();
            set_pg_actor_id($pdo, $user['id']);
            $stmt = $pdo->prepare(load_sql_query('interest_upsert'));
            $stmt->execute([
                ':case_id'       => $caseId,
                ':lawyer_id'     => $user['id'],
                ':proposal_note' => $proposal,
            ]);

            $cStmt = $pdo->prepare('SELECT litigant_id, tracking_code FROM cases WHERE case_id = :cid');
            $cStmt->execute([':cid' => $caseId]);
            $cRow = $cStmt->fetch();

            if ($cRow) {
                $tl = $pdo->prepare(
                    "INSERT INTO timeline (case_id, actor_id, event_type, summary)
                     VALUES (:cid, :uid, 'LAWYER_INTEREST', :summary)"
                );
                $tl->execute([
                    ':cid'     => $caseId,
                    ':uid'     => $user['id'],
                    ':summary' => $user['fullName'] . ' expressed interest in representing ' . $cRow['tracking_code'] . '.',
                ]);

                $nt = $pdo->prepare(
                    "INSERT INTO notifications (user_id, case_id, title, message)
                     VALUES (:lit_id, :cid, :title, :msg)"
                );
                $nt->execute([
                    ':lit_id' => (int) $cRow['litigant_id'],
                    ':cid'    => $caseId,
                    ':title'  => 'New lawyer interest on ' . $cRow['tracking_code'],
                    ':msg'    => $user['fullName'] . ' (' . ($user['barCouncilNo'] ?? '') . ') submitted a representation proposal.',
                ]);
            }
            $pdo->commit();
        } catch (PDOException $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            json_error('Could not express interest on this case (it may already be solved or assigned counsel).', 422);
        }

        json_response(['ok' => true, 'message' => 'Interest submitted to litigant.']);
    }

    if ($action === 'withdraw_interest') {
        if ($user['role'] !== 'LAWYER') {
            json_error('Lawyer role required.', 403);
        }
        $caseId = (int) ($data['caseId'] ?? 0);
        if ($caseId <= 0) {
            json_error('Invalid case ID.', 400);
        }

        $pdo->beginTransaction();
        $stmt = $pdo->prepare(load_sql_query('interest_withdraw'));
        $stmt->execute([':case_id' => $caseId, ':lawyer_id' => $user['id']]);
        if ($stmt->rowCount() === 0) {
            $pdo->rollBack();
            json_error('No pending interest found to withdraw.', 422);
        }
        $tl = $pdo->prepare(
            "INSERT INTO timeline (case_id, actor_id, event_type, summary)
             VALUES (:cid, :uid, 'NOTE_ADDED', :summary)"
        );
        $tl->execute([
            ':cid'     => $caseId,
            ':uid'     => $user['id'],
            ':summary' => $user['fullName'] . ' withdrew pending interest.',
        ]);
        $pdo->commit();

        json_response(['ok' => true, 'message' => 'Pending interest withdrawn.']);
    }

    if ($action === 'select_lawyer') {
        if ($user['role'] !== 'LITIGANT') {
            json_error('Only the case litigant can select a lawyer.', 403);
        }
        $caseId = (int) ($data['caseId'] ?? 0);
        $lawyerId = (int) ($data['lawyerId'] ?? 0);
        if ($caseId <= 0 || $lawyerId <= 0) {
            json_error('Invalid case or lawyer selection.', 422);
        }

        try {
            $pdo->beginTransaction();
            $stmt = $pdo->prepare(load_sql_query('proc_select_lawyer'));
            $stmt->execute([
                ':case_id'     => $caseId,
                ':lawyer_id'   => $lawyerId,
                ':litigant_id' => $user['id'],
            ]);
            $pdo->commit();
        } catch (PDOException $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            json_error('Unable to select lawyer. Ensure you own this case and no lawyer is selected yet.', 422);
        }

        json_response(['ok' => true, 'message' => 'Lawyer selected atomically. Case moved to IN_PROGRESS.']);
    }

    if ($action === 'send_chat') {
        $caseId = (int) ($data['caseId'] ?? 0);
        $msgText = trim((string) ($data['messageText'] ?? ''));
        if ($caseId <= 0 || $msgText === '') {
            json_error('Message text cannot be empty.', 422);
        }

        $cStmt = $pdo->prepare(
            'SELECT case_id, tracking_code, litigant_id, selected_lawyer_id FROM cases WHERE case_id = :cid AND is_deleted = FALSE'
        );
        $cStmt->execute([':cid' => $caseId]);
        $c = $cStmt->fetch();
        if (!$c || $c['selected_lawyer_id'] === null) {
            json_error('Chat is only available after a lawyer is selected.', 403);
        }
        $isParticipant = ((int) $c['litigant_id'] === $user['id']) || ((int) $c['selected_lawyer_id'] === $user['id']);
        if (!$isParticipant) {
            json_error('Only the case litigant and selected lawyer can send messages.', 403);
        }

        $pdo->beginTransaction();
        $stmt = $pdo->prepare(load_sql_query('chat_insert'));
        $stmt->execute([
            ':case_id'      => $caseId,
            ':sender_id'    => $user['id'],
            ':message_text' => $msgText,
        ]);

        $recipientId = ((int) $c['litigant_id'] === $user['id'])
            ? (int) $c['selected_lawyer_id']
            : (int) $c['litigant_id'];
        $nt = $pdo->prepare(
            'INSERT INTO notifications (user_id, case_id, title, message) VALUES (:uid, :cid, :title, :msg)'
        );
        $nt->execute([
            ':uid'   => $recipientId,
            ':cid'   => $caseId,
            ':title' => 'New message on ' . $c['tracking_code'],
            ':msg'   => $user['fullName'] . ': ' . mb_substr($msgText, 0, 80),
        ]);
        $pdo->commit();

        json_response(['ok' => true, 'message' => 'Message sent.']);
    }

    if ($action === 'official_update') {
        if ($user['role'] !== 'OFFICIAL') {
            json_error('District Official role required.', 403);
        }
        $caseId = (int) ($data['caseId'] ?? 0);
        $status = strtoupper(trim((string) ($data['status'] ?? '')));
        $priority = strtoupper(trim((string) ($data['priority'] ?? '')));
        $note = trim((string) ($data['note'] ?? ''));

        if (!in_array($status, ['FILED', 'ASSIGNED', 'IN_PROGRESS', 'SOLVED', 'CLOSED'], true)) {
            json_error('Invalid status value.', 422);
        }

        $cStmt = $pdo->prepare(
            'SELECT case_id, district_id, priority FROM cases WHERE case_id = :cid AND is_deleted = FALSE'
        );
        $cStmt->execute([':cid' => $caseId]);
        $c = $cStmt->fetch();
        if (!$c || (int) $c['district_id'] !== $user['districtId']) {
            json_error('Officials can only update cases in their assigned district.', 403);
        }
        if (!in_array($priority, ['LOW', 'MEDIUM', 'HIGH'], true)) {
            $priority = $c['priority'];
        }

        $pdo->beginTransaction();
        set_pg_actor_id($pdo, $user['id']);
        $stmt = $pdo->prepare(load_sql_query('official_update_case'));
        $stmt->execute([
            ':case_id'              => $caseId,
            ':status'               => $status,
            ':priority'             => $priority,
            ':official_district_id' => $user['districtId'],
        ]);

        if ($note !== '') {
            $tl = $pdo->prepare(
                "INSERT INTO timeline (case_id, actor_id, event_type, summary)
                 VALUES (:cid, :uid, 'NOTE_ADDED', :summary)"
            );
            $tl->execute([
                ':cid'     => $caseId,
                ':uid'     => $user['id'],
                ':summary' => $user['fullName'] . ' (Official): ' . $note,
            ]);
        }
        $pdo->commit();

        json_response(['ok' => true, 'message' => 'Case updated in district queue.']);
    }

    if ($action === 'mark_solved') {
        if ($user['role'] !== 'LAWYER') {
            json_error('Lawyer role required.', 403);
        }
        $caseId = (int) ($data['caseId'] ?? 0);
        $note = trim((string) ($data['resolutionNote'] ?? ''));
        if ($caseId <= 0) {
            json_error('Invalid case ID.', 400);
        }

        $pdo->beginTransaction();
        set_pg_actor_id($pdo, $user['id']);
        $stmt = $pdo->prepare(load_sql_query('lawyer_mark_solved'));
        $stmt->execute([':case_id' => $caseId, ':lawyer_id' => $user['id']]);
        if ($stmt->rowCount() === 0) {
            $pdo->rollBack();
            json_error('Only the selected lawyer on an open case can mark it solved.', 403);
        }

        if ($note !== '') {
            $tl = $pdo->prepare(
                "INSERT INTO timeline (case_id, actor_id, event_type, summary)
                 VALUES (:cid, :uid, 'NOTE_ADDED', :summary)"
            );
            $tl->execute([
                ':cid'     => $caseId,
                ':uid'     => $user['id'],
                ':summary' => 'Resolution note: ' . $note,
            ]);
        }
        $pdo->commit();

        json_response(['ok' => true, 'message' => 'Case marked SOLVED. Litigant has been notified to rate counsel.']);
    }

    if ($action === 'submit_rating') {
        if ($user['role'] !== 'LITIGANT') {
            json_error('Only the case litigant can submit a rating.', 403);
        }
        $caseId = (int) ($data['caseId'] ?? 0);
        $score = (int) ($data['rating'] ?? 0);
        $comment = trim((string) ($data['comment'] ?? ''));

        if ($caseId <= 0 || $score < 1 || $score > 5) {
            json_error('Please select a rating between 1 and 5.', 422);
        }

        $cStmt = $pdo->prepare(
            'SELECT case_id, litigant_id, selected_lawyer_id, status FROM cases WHERE case_id = :cid AND is_deleted = FALSE'
        );
        $cStmt->execute([':cid' => $caseId]);
        $c = $cStmt->fetch();
        if (!$c || (int) $c['litigant_id'] !== $user['id'] || $c['selected_lawyer_id'] === null) {
            json_error('Not authorized to rate this case.', 403);
        }
        if (!in_array($c['status'], ['SOLVED', 'CLOSED'], true)) {
            json_error('Ratings are allowed only after the case is marked SOLVED or CLOSED.', 422);
        }

        try {
            $pdo->beginTransaction();
            $stmt = $pdo->prepare(load_sql_query('rating_insert'));
            $stmt->execute([
                ':case_id'        => $caseId,
                ':litigant_id'    => $user['id'],
                ':lawyer_id'      => (int) $c['selected_lawyer_id'],
                ':rating'         => $score,
                ':review_comment' => $comment !== '' ? $comment : null,
            ]);
            $pdo->commit();
        } catch (PDOException $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            if ($e->getCode() === '23505') {
                json_error('You have already submitted a rating for this case.', 409);
            }
            json_error('Failed to record rating.', 400);
        }

        json_response(['ok' => true, 'message' => 'Rating saved and lawyer average score updated.'], 201);
    }

    if ($action === 'mark_notification_read') {
        $nid = (int) ($data['notificationId'] ?? 0);
        $stmt = $pdo->prepare(load_sql_query('notification_mark_read'));
        $stmt->execute([':notification_id' => $nid, ':user_id' => $user['id']]);
        json_response(['ok' => true]);
    }

    if ($action === 'mark_all_read') {
        $stmt = $pdo->prepare(load_sql_query('notifications_mark_all_read'));
        $stmt->execute([':user_id' => $user['id']]);
        json_response(['ok' => true]);
    }
}
