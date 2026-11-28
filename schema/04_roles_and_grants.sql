-- ============================================================================
-- File: schema/04_roles_and_grants.sql
-- Purpose: Create least-privilege database roles (jh_app, jh_report) idempotently
--          and assign table/view permissions without hardcoding passwords.
-- Author: [Your Name / DIU ID]
--
-- Usage via psql (recommended through scripts/setup_phase1.ps1 or .sh):
--   psql -v app_password="..." -v report_password="..." -f schema/04_roles_and_grants.sql
-- ============================================================================

\if :{?app_password}
\else
\set app_password ''
\endif

\if :{?report_password}
\else
\set report_password ''
\endif

-- Business rule: Prevent unprivileged roles from creating DDL objects in schema public.
REVOKE CREATE ON SCHEMA public FROM PUBLIC;

-- Create jh_app safely only if it does not already exist (safe to run twice).
SELECT format(
    'CREATE ROLE jh_app WITH LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT',
    :'app_password'
)
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'jh_app')
  AND NULLIF(:'app_password', '') IS NOT NULL
\gexec

-- If jh_app already exists and a non-empty password was passed, synchronize it.
SELECT format('ALTER ROLE jh_app WITH LOGIN PASSWORD %L', :'app_password')
WHERE EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'jh_app')
  AND NULLIF(:'app_password', '') IS NOT NULL
\gexec

-- Create jh_report safely only if it does not already exist.
SELECT format(
    'CREATE ROLE jh_report WITH LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT',
    :'report_password'
)
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'jh_report')
  AND NULLIF(:'report_password', '') IS NOT NULL
\gexec

-- If jh_report already exists and a non-empty password was passed, synchronize it.
SELECT format('ALTER ROLE jh_report WITH LOGIN PASSWORD %L', :'report_password')
WHERE EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'jh_report')
  AND NULLIF(:'report_password', '') IS NOT NULL
\gexec

-- Fail loudly if roles could not be provisioned because no password was provided.
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'jh_app') THEN
        RAISE EXCEPTION 'Role jh_app does not exist. Pass -v app_password=... from .env when running 04_roles_and_grants.sql.';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'jh_report') THEN
        RAISE EXCEPTION 'Role jh_report does not exist. Pass -v report_password=... from .env when running 04_roles_and_grants.sql.';
    END IF;
END $$;

-- ----------------------------------------------------------------------------
-- GRANTS FOR jh_app (Application Runtime Role)
-- Business rule: jh_app can perform application CRUD operations but has NO DDL
-- rights and NO UPDATE/DELETE privileges on audit logs (case_history, timeline).
-- Note: Routine EXECUTE grants will be added alongside Phase 2 routines.
-- ----------------------------------------------------------------------------
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM jh_app;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM jh_app;

GRANT USAGE ON SCHEMA public TO jh_app;

-- Reference data: read-only
GRANT SELECT ON districts TO jh_app;

-- Core operational tables
GRANT SELECT, INSERT, UPDATE ON users TO jh_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON cases TO jh_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON evidence TO jh_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON case_lawyer_interests TO jh_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON chat_messages TO jh_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON lawyer_ratings TO jh_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON notifications TO jh_app;

-- Audit & timeline tables: strictly append-only for jh_app (NO UPDATE, NO DELETE)
GRANT SELECT, INSERT ON timeline TO jh_app;
GRANT SELECT, INSERT ON case_history TO jh_app;

-- Sequences for IDENTITY columns
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO jh_app;

-- Views accessible to the application
GRANT SELECT ON v_case_overview, v_lawyer_leaderboard, mv_district_stats, mv_monthly_trends TO jh_app;

-- ----------------------------------------------------------------------------
-- GRANTS FOR jh_report (Read-Only Reporting Role)
-- Business rule: jh_report has zero access to base PII/operational tables and
-- may read approved reporting views and materialized views only.
-- ----------------------------------------------------------------------------
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM jh_report;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM jh_report;

GRANT USAGE ON SCHEMA public TO jh_report;
GRANT SELECT ON v_case_overview, v_lawyer_leaderboard, mv_district_stats, mv_monthly_trends TO jh_report;
