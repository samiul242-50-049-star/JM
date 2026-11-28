-- ============================================================================
-- File: routines/04_routine_grants.sql
-- Purpose: Grant least-privilege EXECUTE permissions on Phase 2 routines to
--          jh_app while keeping jh_report restricted to reporting views only.
-- Author: [Your Name / DIU ID]
-- ============================================================================

REVOKE ALL ON FUNCTION fn_hash_password(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION fn_register_user(VARCHAR, VARCHAR, VARCHAR, TEXT, VARCHAR, INTEGER, VARCHAR) FROM PUBLIC;
REVOKE ALL ON FUNCTION fn_verify_login(VARCHAR, TEXT) FROM PUBLIC;
REVOKE ALL ON PROCEDURE sp_assign_district_official(BIGINT, BIGINT, BIGINT) FROM PUBLIC;
REVOKE ALL ON PROCEDURE sp_select_lawyer_atomic(BIGINT, BIGINT, BIGINT) FROM PUBLIC;
REVOKE ALL ON PROCEDURE sp_recalculate_all_lawyer_ratings() FROM PUBLIC;
REVOKE ALL ON PROCEDURE sp_escalate_stale_cases(INTEGER) FROM PUBLIC;
REVOKE ALL ON PROCEDURE sp_refresh_reporting_views() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION fn_hash_password(TEXT) TO jh_app;
GRANT EXECUTE ON FUNCTION fn_register_user(VARCHAR, VARCHAR, VARCHAR, TEXT, VARCHAR, INTEGER, VARCHAR) TO jh_app;
GRANT EXECUTE ON FUNCTION fn_verify_login(VARCHAR, TEXT) TO jh_app;
GRANT EXECUTE ON FUNCTION fn_generate_tracking_code(BIGINT) TO jh_app;
GRANT EXECUTE ON FUNCTION fn_get_lawyer_avg_rating(BIGINT) TO jh_app, jh_report;
GRANT EXECUTE ON FUNCTION fn_get_case_age_days(BIGINT) TO jh_app, jh_report;

GRANT EXECUTE ON PROCEDURE sp_assign_district_official(BIGINT, BIGINT, BIGINT) TO jh_app;
GRANT EXECUTE ON PROCEDURE sp_select_lawyer_atomic(BIGINT, BIGINT, BIGINT) TO jh_app;
GRANT EXECUTE ON PROCEDURE sp_recalculate_all_lawyer_ratings() TO jh_app;
GRANT EXECUTE ON PROCEDURE sp_escalate_stale_cases(INTEGER) TO jh_app;
GRANT EXECUTE ON PROCEDURE sp_refresh_reporting_views() TO jh_app;
