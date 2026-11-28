-- ============================================================================
-- File: scripts/reset_dev_db.sql
-- Purpose: DESTRUCTIVE development-only reset script. Drops all project views,
--          materialized views, and tables so setup can start from a clean slate.
--          NEVER run this in production or as part of ordinary setup.
-- Author: [Your Name / DIU ID]
-- ============================================================================

DROP MATERIALIZED VIEW IF EXISTS mv_monthly_trends CASCADE;
DROP MATERIALIZED VIEW IF EXISTS mv_district_stats CASCADE;

DROP VIEW IF EXISTS v_lawyer_leaderboard CASCADE;
DROP VIEW IF EXISTS v_case_overview CASCADE;

DROP TABLE IF EXISTS case_history CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS lawyer_ratings CASCADE;
DROP TABLE IF EXISTS timeline CASCADE;
DROP TABLE IF EXISTS chat_messages CASCADE;
DROP TABLE IF EXISTS case_lawyer_interests CASCADE;
DROP TABLE IF EXISTS evidence CASCADE;
DROP TABLE IF EXISTS cases CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS districts CASCADE;
