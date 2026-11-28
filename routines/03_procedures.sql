-- ============================================================================
-- File: routines/03_procedures.sql
-- Purpose: Five PL/pgSQL procedures for district-matched official assignment,
--          atomic lawyer selection, bulk rating recalculation, bulk stale-case
--          escalation, and reporting view refresh.
-- Author: [Your Name / DIU ID]
-- ============================================================================

-- Procedure 1: sp_assign_district_official
-- Business rule: An Admin assigns a case to an active OFFICIAL in the exact same district.
CREATE OR REPLACE PROCEDURE sp_assign_district_official(
    p_case_id     BIGINT,
    p_official_id BIGINT,
    p_admin_id    BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_case_district     INTEGER;
    v_case_code         VARCHAR(32);
    v_litigant_id       BIGINT;
    v_official_district INTEGER;
    v_official_role     VARCHAR(20);
    v_official_name     VARCHAR(120);
    v_admin_role        VARCHAR(20);
BEGIN
    SELECT role INTO v_admin_role FROM users WHERE user_id = p_admin_id AND is_deleted = FALSE;
    IF v_admin_role IS DISTINCT FROM 'ADMIN' THEN
        RAISE EXCEPTION 'Only an active ADMIN may assign district officials.';
    END IF;

    SELECT district_id, tracking_code, litigant_id
    INTO v_case_district, v_case_code, v_litigant_id
    FROM cases
    WHERE case_id = p_case_id AND is_deleted = FALSE;

    IF v_case_district IS NULL THEN
        RAISE EXCEPTION 'Case % not found or deleted.', p_case_id;
    END IF;

    SELECT district_id, role, full_name
    INTO v_official_district, v_official_role, v_official_name
    FROM users
    WHERE user_id = p_official_id AND is_deleted = FALSE;

    IF v_official_role IS DISTINCT FROM 'OFFICIAL' THEN
        RAISE EXCEPTION 'Selected user % is not an active district official.', p_official_id;
    END IF;

    IF v_official_district <> v_case_district THEN
        RAISE EXCEPTION 'District mismatch: official district (%) differs from case district (%).',
            v_official_district, v_case_district;
    END IF;

    PERFORM set_config('app.current_user_id', p_admin_id::TEXT, true);

    UPDATE cases
    SET
        assigned_official_id = p_official_id,
        status = CASE WHEN status = 'FILED' THEN 'ASSIGNED' ELSE status END
    WHERE case_id = p_case_id;

    INSERT INTO timeline (case_id, actor_id, event_type, summary)
    VALUES (
        p_case_id,
        p_admin_id,
        'OFFICIAL_ASSIGNED',
        'Assigned District Official ' || v_official_name || ' to ' || v_case_code || '.'
    );

    INSERT INTO notifications (user_id, case_id, title, message)
    VALUES
        (p_official_id, p_case_id, 'Assigned to ' || v_case_code, 'You were assigned to handle ' || v_case_code || '.'),
        (v_litigant_id, p_case_id, 'Official assigned to ' || v_case_code, v_official_name || ' is assigned to your case.');
END;
$$;

-- Procedure 2: sp_select_lawyer_atomic
-- Business rule: Litigant atomically selects one interested verified lawyer;
-- other pending interests are marked REJECTED and case moves to IN_PROGRESS.
CREATE OR REPLACE PROCEDURE sp_select_lawyer_atomic(
    p_case_id     BIGINT,
    p_lawyer_id   BIGINT,
    p_litigant_id BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_case          cases%ROWTYPE;
    v_lawyer_name   VARCHAR(120);
    v_lawyer_ok     BOOLEAN;
    v_interest_stat VARCHAR(20);
BEGIN
    SELECT * INTO v_case FROM cases WHERE case_id = p_case_id AND is_deleted = FALSE FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Case % not found.', p_case_id;
    END IF;

    IF v_case.litigant_id <> p_litigant_id THEN
        RAISE EXCEPTION 'Only the case litigant can select a lawyer.';
    END IF;

    IF v_case.selected_lawyer_id IS NOT NULL THEN
        RAISE EXCEPTION 'A lawyer has already been selected for this case.';
    END IF;

    SELECT full_name, (role = 'LAWYER' AND is_verified = TRUE AND is_deleted = FALSE)
    INTO v_lawyer_name, v_lawyer_ok
    FROM users
    WHERE user_id = p_lawyer_id;

    IF NOT COALESCE(v_lawyer_ok, FALSE) THEN
        RAISE EXCEPTION 'Selected user is not a verified active lawyer.';
    END IF;

    SELECT interest_status INTO v_interest_stat
    FROM case_lawyer_interests
    WHERE case_id = p_case_id AND lawyer_id = p_lawyer_id;

    IF v_interest_stat IS DISTINCT FROM 'PENDING' THEN
        RAISE EXCEPTION 'Lawyer must have a PENDING interest to be selected.';
    END IF;

    PERFORM set_config('app.current_user_id', p_litigant_id::TEXT, true);

    UPDATE case_lawyer_interests
    SET interest_status = 'SELECTED'
    WHERE case_id = p_case_id AND lawyer_id = p_lawyer_id;

    UPDATE case_lawyer_interests
    SET interest_status = 'REJECTED'
    WHERE case_id = p_case_id AND lawyer_id <> p_lawyer_id AND interest_status = 'PENDING';

    UPDATE cases
    SET
        selected_lawyer_id = p_lawyer_id,
        status = CASE WHEN status IN ('FILED', 'ASSIGNED') THEN 'IN_PROGRESS' ELSE status END
    WHERE case_id = p_case_id;

    INSERT INTO timeline (case_id, actor_id, event_type, summary)
    VALUES (p_case_id, p_litigant_id, 'LAWYER_SELECTED', 'Litigant selected ' || v_lawyer_name || '.');

    INSERT INTO notifications (user_id, case_id, title, message)
    VALUES (p_lawyer_id, p_case_id, 'Selected for ' || v_case.tracking_code, 'You were selected as counsel for ' || v_case.tracking_code || '.');
END;
$$;

-- Procedure 3: sp_recalculate_all_lawyer_ratings
-- Business rule: Bulk recalculates cached avg_rating and total_ratings for all lawyers.
CREATE OR REPLACE PROCEDURE sp_recalculate_all_lawyer_ratings()
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    UPDATE users u
    SET
        avg_rating = COALESCE(agg.avg_score, 0.00),
        total_ratings = COALESCE(agg.cnt, 0)
    FROM (
        SELECT
            u_sub.user_id,
            ROUND(AVG(lr.rating)::NUMERIC, 2) AS avg_score,
            COUNT(lr.rating_id)::INTEGER AS cnt
        FROM users u_sub
        LEFT JOIN lawyer_ratings lr ON lr.lawyer_id = u_sub.user_id
        WHERE u_sub.role = 'LAWYER'
        GROUP BY u_sub.user_id
    ) agg
    WHERE u.user_id = agg.user_id;
END;
$$;

-- Procedure 4: sp_escalate_stale_cases
-- Business rule: Bulk escalates open cases older than p_days_threshold to HIGH priority.
CREATE OR REPLACE PROCEDURE sp_escalate_stale_cases(p_days_threshold INTEGER DEFAULT 14)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_rec RECORD;
BEGIN
    FOR v_rec IN
        SELECT case_id, tracking_code, priority
        FROM cases
        WHERE is_deleted = FALSE
          AND status IN ('FILED', 'ASSIGNED', 'IN_PROGRESS')
          AND priority <> 'HIGH'
          AND created_on < (NOW() - make_interval(days => p_days_threshold))
    LOOP
        UPDATE cases
        SET priority = 'HIGH', priority_source = 'RULE'
        WHERE case_id = v_rec.case_id;

        INSERT INTO timeline (case_id, actor_id, event_type, summary)
        VALUES (
            v_rec.case_id,
            NULL,
            'CASE_ESCALATED',
            'Auto-escalated ' || v_rec.tracking_code || ' from ' || v_rec.priority || ' to HIGH after ' || p_days_threshold || ' days.'
        );
    END LOOP;
END;
$$;

-- Procedure 5: sp_refresh_reporting_views
-- Business rule: Refreshes district statistics and monthly trend materialized views.
CREATE OR REPLACE PROCEDURE sp_refresh_reporting_views()
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_district_stats;
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_monthly_trends;
END;
$$;
