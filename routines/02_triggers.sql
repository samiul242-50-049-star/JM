-- ============================================================================
-- File: routines/02_triggers.sql
-- Purpose: Six+ BEFORE and AFTER triggers maintaining timestamps, tracking
--          codes, audit history, timeline logs, notifications, interest rules,
--          and lawyer rating integrity.
-- Author: [Your Name / DIU ID]
-- ============================================================================

-- Trigger Function 1: Maintain last_updated_on automatically before any UPDATE.
CREATE OR REPLACE FUNCTION trg_fn_set_last_updated_on()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.last_updated_on := NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_districts_updated_on ON districts;
CREATE TRIGGER trg_districts_updated_on
    BEFORE UPDATE ON districts
    FOR EACH ROW EXECUTE FUNCTION trg_fn_set_last_updated_on();

DROP TRIGGER IF EXISTS trg_users_updated_on ON users;
CREATE TRIGGER trg_users_updated_on
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION trg_fn_set_last_updated_on();

DROP TRIGGER IF EXISTS trg_cases_updated_on ON cases;
CREATE TRIGGER trg_cases_updated_on
    BEFORE UPDATE ON cases
    FOR EACH ROW EXECUTE FUNCTION trg_fn_set_last_updated_on();

DROP TRIGGER IF EXISTS trg_evidence_updated_on ON evidence;
CREATE TRIGGER trg_evidence_updated_on
    BEFORE UPDATE ON evidence
    FOR EACH ROW EXECUTE FUNCTION trg_fn_set_last_updated_on();

DROP TRIGGER IF EXISTS trg_cli_updated_on ON case_lawyer_interests;
CREATE TRIGGER trg_cli_updated_on
    BEFORE UPDATE ON case_lawyer_interests
    FOR EACH ROW EXECUTE FUNCTION trg_fn_set_last_updated_on();

DROP TRIGGER IF EXISTS trg_chat_updated_on ON chat_messages;
CREATE TRIGGER trg_chat_updated_on
    BEFORE UPDATE ON chat_messages
    FOR EACH ROW EXECUTE FUNCTION trg_fn_set_last_updated_on();

DROP TRIGGER IF EXISTS trg_ratings_updated_on ON lawyer_ratings;
CREATE TRIGGER trg_ratings_updated_on
    BEFORE UPDATE ON lawyer_ratings
    FOR EACH ROW EXECUTE FUNCTION trg_fn_set_last_updated_on();

DROP TRIGGER IF EXISTS trg_notifications_updated_on ON notifications;
CREATE TRIGGER trg_notifications_updated_on
    BEFORE UPDATE ON notifications
    FOR EACH ROW EXECUTE FUNCTION trg_fn_set_last_updated_on();

-- Trigger Function 2 (BEFORE INSERT on cases):
-- Business rule: Ensure case_id and unique tracking_code exist before insert,
-- and set solved_on/closed_on automatically when status transitions.
CREATE OR REPLACE FUNCTION trg_fn_cases_before_write()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.case_id IS NULL THEN
            NEW.case_id := nextval(pg_get_serial_sequence('cases', 'case_id'));
        END IF;
        IF NEW.tracking_code IS NULL OR btrim(NEW.tracking_code) = '' OR NEW.tracking_code = 'AUTO' THEN
            NEW.tracking_code := fn_generate_tracking_code(NEW.case_id);
        END IF;
    ELSIF TG_OP = 'UPDATE' THEN
        IF NEW.status = 'SOLVED' AND OLD.status <> 'SOLVED' AND NEW.solved_on IS NULL THEN
            NEW.solved_on := NOW();
        END IF;
        IF NEW.status = 'CLOSED' AND OLD.status <> 'CLOSED' AND NEW.closed_on IS NULL THEN
            NEW.closed_on := NOW();
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cases_before_write ON cases;
CREATE TRIGGER trg_cases_before_write
    BEFORE INSERT OR UPDATE ON cases
    FOR EACH ROW EXECUTE FUNCTION trg_fn_cases_before_write();

-- Trigger Function 3 (AFTER INSERT OR UPDATE on cases):
-- Business rule: Automatically record case_history audit rows, timeline entries,
-- and targeted user notifications whenever a case is filed or changes state.
CREATE OR REPLACE FUNCTION trg_fn_cases_after_audit_notify()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_actor_id BIGINT;
    v_dist_name VARCHAR(80);
BEGIN
    v_actor_id := NULLIF(current_setting('app.current_user_id', true), '')::BIGINT;
    SELECT name_en INTO v_dist_name FROM districts WHERE district_id = NEW.district_id;

    IF TG_OP = 'INSERT' THEN
        INSERT INTO case_history (
            case_id, changed_by, action_type, new_status, new_priority, change_note
        )
        VALUES (
            NEW.case_id, COALESCE(v_actor_id, NEW.litigant_id), 'INSERT', NEW.status, NEW.priority, 'Case filed'
        );

        INSERT INTO timeline (case_id, actor_id, event_type, summary)
        VALUES (
            NEW.case_id,
            COALESCE(v_actor_id, NEW.litigant_id),
            'CASE_FILED',
            'Case ' || NEW.tracking_code || ' filed in ' || COALESCE(v_dist_name, 'District') || '.'
        );

        INSERT INTO notifications (user_id, case_id, title, message)
        SELECT
            u.user_id,
            NEW.case_id,
            'New case ' || NEW.tracking_code || ' filed',
            'A ' || NEW.priority || ' priority case in ' || COALESCE(v_dist_name, '') || ' awaits official assignment.'
        FROM users u
        WHERE u.role = 'ADMIN' AND u.is_deleted = FALSE;

    ELSIF TG_OP = 'UPDATE' THEN
        IF OLD.status IS DISTINCT FROM NEW.status
           OR OLD.priority IS DISTINCT FROM NEW.priority
           OR OLD.assigned_official_id IS DISTINCT FROM NEW.assigned_official_id
           OR OLD.selected_lawyer_id IS DISTINCT FROM NEW.selected_lawyer_id
           OR OLD.is_deleted IS DISTINCT FROM NEW.is_deleted THEN

            INSERT INTO case_history (
                case_id, changed_by, action_type,
                old_status, new_status, old_priority, new_priority,
                old_official_id, new_official_id, old_lawyer_id, new_lawyer_id,
                change_note
            )
            VALUES (
                NEW.case_id,
                v_actor_id,
                CASE WHEN NEW.is_deleted = TRUE AND OLD.is_deleted = FALSE THEN 'SOFT_DELETE' ELSE 'UPDATE' END,
                OLD.status, NEW.status, OLD.priority, NEW.priority,
                OLD.assigned_official_id, NEW.assigned_official_id,
                OLD.selected_lawyer_id, NEW.selected_lawyer_id,
                'Case record updated'
            );

            IF OLD.status IS DISTINCT FROM NEW.status THEN
                INSERT INTO timeline (case_id, actor_id, event_type, summary)
                VALUES (
                    NEW.case_id,
                    v_actor_id,
                    CASE
                        WHEN NEW.status = 'SOLVED' THEN 'CASE_SOLVED'
                        WHEN NEW.status = 'CLOSED' THEN 'CASE_CLOSED'
                        ELSE 'STATUS_CHANGED'
                    END,
                    'Status changed from ' || OLD.status || ' to ' || NEW.status || '.'
                );

                INSERT INTO notifications (user_id, case_id, title, message)
                VALUES (
                    NEW.litigant_id,
                    NEW.case_id,
                    NEW.tracking_code || ' status: ' || NEW.status,
                    'Your case status changed from ' || OLD.status || ' to ' || NEW.status || '.'
                );
            END IF;
        END IF;
    END IF;

    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_cases_after_audit_notify ON cases;
CREATE TRIGGER trg_cases_after_audit_notify
    AFTER INSERT OR UPDATE ON cases
    FOR EACH ROW EXECUTE FUNCTION trg_fn_cases_after_audit_notify();

-- Trigger Function 4 (BEFORE INSERT OR UPDATE on case_lawyer_interests):
-- Business rule: Only active verified lawyers can express interest in open cases.
CREATE OR REPLACE FUNCTION trg_fn_validate_lawyer_interest()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_role       VARCHAR(20);
    v_verified   BOOLEAN;
    v_deleted    BOOLEAN;
    v_case_stat  VARCHAR(20);
    v_case_del   BOOLEAN;
    v_sel_lawyer BIGINT;
BEGIN
    SELECT role, is_verified, is_deleted
    INTO v_role, v_verified, v_deleted
    FROM users
    WHERE user_id = NEW.lawyer_id;

    IF v_role IS NULL OR v_role <> 'LAWYER' OR v_deleted = TRUE THEN
        RAISE EXCEPTION 'Only active lawyer accounts may express interest in a case.';
    END IF;

    IF v_verified = FALSE THEN
        RAISE EXCEPTION 'Lawyer account must be verified by an administrator before expressing interest.';
    END IF;

    SELECT status, is_deleted, selected_lawyer_id
    INTO v_case_stat, v_case_del, v_sel_lawyer
    FROM cases
    WHERE case_id = NEW.case_id;

    IF v_case_stat IS NULL OR v_case_del = TRUE THEN
        RAISE EXCEPTION 'Cannot express interest in a missing or deleted case.';
    END IF;

    IF TG_OP = 'INSERT' AND (v_case_stat IN ('SOLVED', 'CLOSED') OR v_sel_lawyer IS NOT NULL) THEN
        RAISE EXCEPTION 'This case already has a selected lawyer or is resolved.';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cli_validate_interest ON case_lawyer_interests;
CREATE TRIGGER trg_cli_validate_interest
    BEFORE INSERT OR UPDATE ON case_lawyer_interests
    FOR EACH ROW EXECUTE FUNCTION trg_fn_validate_lawyer_interest();

-- Trigger Function 5 (BEFORE INSERT on lawyer_ratings):
-- Business rule: Only the case litigant may rate the selected lawyer after SOLVED/CLOSED.
CREATE OR REPLACE FUNCTION trg_fn_validate_rating()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_case cases%ROWTYPE;
BEGIN
    SELECT * INTO v_case FROM cases WHERE case_id = NEW.case_id;
    IF NOT FOUND OR v_case.is_deleted THEN
        RAISE EXCEPTION 'Case does not exist.';
    END IF;

    IF v_case.status NOT IN ('SOLVED', 'CLOSED') THEN
        RAISE EXCEPTION 'Ratings are permitted only after a case is SOLVED or CLOSED.';
    END IF;

    IF v_case.litigant_id <> NEW.litigant_id THEN
        RAISE EXCEPTION 'Only the case litigant may submit a lawyer rating.';
    END IF;

    IF v_case.selected_lawyer_id IS NULL OR v_case.selected_lawyer_id <> NEW.lawyer_id THEN
        RAISE EXCEPTION 'Rating must target the lawyer selected on this case.';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ratings_before_validate ON lawyer_ratings;
CREATE TRIGGER trg_ratings_before_validate
    BEFORE INSERT ON lawyer_ratings
    FOR EACH ROW EXECUTE FUNCTION trg_fn_validate_rating();

-- Trigger Function 6 (AFTER INSERT OR UPDATE OR DELETE on lawyer_ratings):
-- Business rule: Synchronizes cached lawyer avg_rating/total_ratings and logs timeline.
CREATE OR REPLACE FUNCTION trg_fn_sync_lawyer_rating()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_lawyer_id BIGINT;
BEGIN
    v_lawyer_id := COALESCE(NEW.lawyer_id, OLD.lawyer_id);

    UPDATE users
    SET
        avg_rating = COALESCE((SELECT ROUND(AVG(rating)::NUMERIC, 2) FROM lawyer_ratings WHERE lawyer_id = v_lawyer_id), 0.00),
        total_ratings = (SELECT COUNT(*)::INTEGER FROM lawyer_ratings WHERE lawyer_id = v_lawyer_id)
    WHERE user_id = v_lawyer_id;

    IF TG_OP = 'INSERT' THEN
        INSERT INTO timeline (case_id, actor_id, event_type, summary)
        VALUES (NEW.case_id, NEW.litigant_id, 'RATING_SUBMITTED', 'Litigant submitted a ' || NEW.rating || '/5 rating for counsel.');

        INSERT INTO notifications (user_id, case_id, title, message)
        VALUES (NEW.lawyer_id, NEW.case_id, 'New rating received (' || NEW.rating || '/5)', 'A litigant rated your representation.');
    END IF;

    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_ratings_after_sync ON lawyer_ratings;
CREATE TRIGGER trg_ratings_after_sync
    AFTER INSERT OR UPDATE OR DELETE ON lawyer_ratings
    FOR EACH ROW EXECUTE FUNCTION trg_fn_sync_lawyer_rating();

-- Trigger Function 7 (AFTER INSERT on evidence):
-- Business rule: Log uploaded evidence files in the immutable case timeline.
CREATE OR REPLACE FUNCTION trg_fn_evidence_after_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    INSERT INTO timeline (case_id, actor_id, event_type, summary)
    VALUES (
        NEW.case_id,
        NEW.uploaded_by,
        'EVIDENCE_UPLOADED',
        'Uploaded evidence: ' || NEW.original_filename || ' (' || GREATEST(1, ROUND(NEW.file_size_bytes / 1024.0)) || ' KB).'
    );
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_evidence_after_insert ON evidence;
CREATE TRIGGER trg_evidence_after_insert
    AFTER INSERT ON evidence
    FOR EACH ROW EXECUTE FUNCTION trg_fn_evidence_after_insert();
