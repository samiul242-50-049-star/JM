-- ============================================================================
-- File: scripts/verify_phase1.sql
-- Purpose: Non-destructive Phase 1 verification checks (tables, 64 districts,
--          views, materialized views, roles, and privilege boundaries).
-- Author: [Your Name / DIU ID]
-- ============================================================================

DO $$
DECLARE
    v_table_count    INTEGER;
    v_district_count INTEGER;
    v_division_count INTEGER;
    v_view_count     INTEGER;
    v_mview_count    INTEGER;
BEGIN
    SELECT COUNT(*) INTO v_table_count
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_type = 'BASE TABLE'
      AND table_name IN (
          'districts', 'users', 'cases', 'evidence', 'case_lawyer_interests',
          'chat_messages', 'timeline', 'lawyer_ratings', 'notifications', 'case_history'
      );

    IF v_table_count <> 10 THEN
        RAISE EXCEPTION 'Expected 10 core tables, found %', v_table_count;
    END IF;

    SELECT COUNT(*), COUNT(DISTINCT division_en)
    INTO v_district_count, v_division_count
    FROM districts;

    IF v_district_count <> 64 OR v_division_count <> 8 THEN
        RAISE EXCEPTION 'Expected 64 districts across 8 divisions, found % districts across % divisions',
            v_district_count, v_division_count;
    END IF;

    SELECT COUNT(*) INTO v_view_count
    FROM information_schema.views
    WHERE table_schema = 'public'
      AND table_name IN ('v_case_overview', 'v_lawyer_leaderboard');

    IF v_view_count <> 2 THEN
        RAISE EXCEPTION 'Expected 2 reporting views, found %', v_view_count;
    END IF;

    SELECT COUNT(*) INTO v_mview_count
    FROM pg_matviews
    WHERE schemaname = 'public'
      AND matviewname IN ('mv_district_stats', 'mv_monthly_trends');

    IF v_mview_count <> 2 THEN
        RAISE EXCEPTION 'Expected 2 materialized views, found %', v_mview_count;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'jh_app') THEN
        RAISE EXCEPTION 'Missing role jh_app';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'jh_report') THEN
        RAISE EXCEPTION 'Missing role jh_report';
    END IF;

    -- Verify least-privilege boundaries
    IF has_table_privilege('jh_app', 'case_history', 'DELETE') THEN
        RAISE EXCEPTION 'Security violation: jh_app must NOT have DELETE on case_history';
    END IF;

    IF has_table_privilege('jh_app', 'timeline', 'DELETE') THEN
        RAISE EXCEPTION 'Security violation: jh_app must NOT have DELETE on timeline';
    END IF;

    IF has_table_privilege('jh_report', 'users', 'SELECT') OR has_table_privilege('jh_report', 'cases', 'SELECT') THEN
        RAISE EXCEPTION 'Security violation: jh_report must NOT have direct SELECT on base tables';
    END IF;

    RAISE NOTICE 'Phase 1 checks passed: 10 tables, 64 districts (8 divisions), 2 views, 2 matviews, roles verified.';
END $$;

-- Summary output for manual inspection
SELECT division_en, COUNT(*) AS district_count
FROM districts
GROUP BY division_en
ORDER BY division_en;

SELECT matviewname, ispopulated
FROM pg_matviews
WHERE schemaname = 'public'
ORDER BY matviewname;
