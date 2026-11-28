-- ============================================================================
-- File: schema/03_indexes_and_views.sql
-- Purpose: Create performance indexes (FK, filtered lists, unread notifications,
--          GIN full-text search, partial unique lawyer-selection rule) and
--          reporting views/materialized views for JusticeHammer-BD.
-- Author: [Your Name / DIU ID]
-- ============================================================================

-- ----------------------------------------------------------------------------
-- PART A: INDEXES
-- ----------------------------------------------------------------------------

-- Case-insensitive unique email index so duplicate casing cannot bypass uq_users_email.
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email_lower
    ON users (LOWER(email));

-- Business rule: Enforce at most ONE selected lawyer per case at the database level.
CREATE UNIQUE INDEX IF NOT EXISTS uq_cli_one_selected_per_case
    ON case_lawyer_interests (case_id)
    WHERE interest_status = 'SELECTED';

-- Foreign key & role lookup indexes on users
CREATE INDEX IF NOT EXISTS idx_users_district_id
    ON users (district_id);

CREATE INDEX IF NOT EXISTS idx_users_role_verified
    ON users (role, is_verified)
    WHERE is_deleted = FALSE;

-- Foreign key indexes on cases
CREATE INDEX IF NOT EXISTS idx_cases_litigant_id
    ON cases (litigant_id);

CREATE INDEX IF NOT EXISTS idx_cases_district_id
    ON cases (district_id);

CREATE INDEX IF NOT EXISTS idx_cases_official_id
    ON cases (assigned_official_id);

CREATE INDEX IF NOT EXISTS idx_cases_lawyer_id
    ON cases (selected_lawyer_id);

-- Filtered case list & priority/age sorting indexes
CREATE INDEX IF NOT EXISTS idx_cases_active_filter
    ON cases (status, priority, district_id, created_on)
    WHERE is_deleted = FALSE;

CREATE INDEX IF NOT EXISTS idx_cases_open_age
    ON cases (created_on)
    WHERE is_deleted = FALSE AND status IN ('FILED', 'ASSIGNED', 'IN_PROGRESS');

-- PostgreSQL Full-Text Search GIN index on stored tsvector
CREATE INDEX IF NOT EXISTS idx_cases_search_vector
    ON cases USING GIN (search_vector);

-- Foreign key & operational indexes on child tables
CREATE INDEX IF NOT EXISTS idx_evidence_case_id
    ON evidence (case_id);

CREATE INDEX IF NOT EXISTS idx_evidence_uploaded_by
    ON evidence (uploaded_by);

CREATE INDEX IF NOT EXISTS idx_cli_lawyer_status
    ON case_lawyer_interests (lawyer_id, interest_status);

CREATE INDEX IF NOT EXISTS idx_chat_case_created
    ON chat_messages (case_id, created_on);

CREATE INDEX IF NOT EXISTS idx_chat_sender_id
    ON chat_messages (sender_id);

CREATE INDEX IF NOT EXISTS idx_timeline_case_created
    ON timeline (case_id, created_on DESC);

CREATE INDEX IF NOT EXISTS idx_ratings_lawyer_id
    ON lawyer_ratings (lawyer_id);

CREATE INDEX IF NOT EXISTS idx_ratings_litigant_id
    ON lawyer_ratings (litigant_id);

-- Unread notifications partial index + full user feed index
CREATE INDEX IF NOT EXISTS idx_notifications_unread
    ON notifications (user_id, created_on DESC)
    WHERE is_read = FALSE;

CREATE INDEX IF NOT EXISTS idx_notifications_user_all
    ON notifications (user_id, created_on DESC);

CREATE INDEX IF NOT EXISTS idx_case_history_case_changed
    ON case_history (case_id, changed_on DESC);

-- ----------------------------------------------------------------------------
-- PART B: STANDARD REPORTING VIEWS
-- ----------------------------------------------------------------------------

-- View 1: v_case_overview
-- Business rule: Provides a unified, non-deleted case summary joining district,
-- litigant, official, selected lawyer, evidence count, and interested-lawyer count,
-- pre-computing priority_rank and age in days for consistent sorting.
CREATE OR REPLACE VIEW v_case_overview AS
SELECT
    c.case_id,
    c.tracking_code,
    c.title,
    c.category,
    c.status,
    c.priority,
    c.priority_source,
    CASE c.priority
        WHEN 'HIGH' THEN 1
        WHEN 'MEDIUM' THEN 2
        ELSE 3
    END AS priority_rank,
    c.incident_date,
    c.created_on,
    c.last_updated_on,
    c.solved_on,
    c.closed_on,
    ROUND(EXTRACT(EPOCH FROM (COALESCE(c.solved_on, NOW()) - c.created_on)) / 86400.0, 1) AS age_days,
    d.district_id,
    d.name_en AS district_name,
    d.division_en AS division_name,
    c.litigant_id,
    lit.full_name AS litigant_name,
    c.assigned_official_id,
    off.full_name AS official_name,
    c.selected_lawyer_id,
    law.full_name AS lawyer_name,
    COALESCE(ev.evidence_count, 0) AS evidence_count,
    COALESCE(cli.interested_lawyers_count, 0) AS interested_lawyers_count
FROM cases c
JOIN districts d
    ON d.district_id = c.district_id
JOIN users lit
    ON lit.user_id = c.litigant_id
LEFT JOIN users off
    ON off.user_id = c.assigned_official_id
LEFT JOIN users law
    ON law.user_id = c.selected_lawyer_id
LEFT JOIN (
    SELECT case_id, COUNT(*)::INTEGER AS evidence_count
    FROM evidence
    GROUP BY case_id
) ev ON ev.case_id = c.case_id
LEFT JOIN (
    SELECT case_id, COUNT(*)::INTEGER AS interested_lawyers_count
    FROM case_lawyer_interests
    WHERE interest_status IN ('PENDING', 'SELECTED')
    GROUP BY case_id
) cli ON cli.case_id = c.case_id
WHERE c.is_deleted = FALSE;

-- View 2: v_lawyer_leaderboard
-- Business rule: Ranks active verified lawyers by average rating, total ratings,
-- and solved cases using separate aggregated subqueries to avoid join fan-out.
CREATE OR REPLACE VIEW v_lawyer_leaderboard AS
WITH rating_agg AS (
    SELECT
        lawyer_id,
        ROUND(AVG(rating)::NUMERIC, 2) AS computed_avg_rating,
        COUNT(*)::INTEGER AS rating_count
    FROM lawyer_ratings
    GROUP BY lawyer_id
),
case_agg AS (
    SELECT
        selected_lawyer_id AS lawyer_id,
        COUNT(*) FILTER (WHERE status IN ('SOLVED', 'CLOSED'))::INTEGER AS solved_cases,
        COUNT(*) FILTER (WHERE status IN ('FILED', 'ASSIGNED', 'IN_PROGRESS'))::INTEGER AS active_cases,
        COUNT(*)::INTEGER AS total_selected_cases
    FROM cases
    WHERE is_deleted = FALSE
      AND selected_lawyer_id IS NOT NULL
    GROUP BY selected_lawyer_id
)
SELECT
    u.user_id AS lawyer_id,
    u.full_name AS lawyer_name,
    u.bar_council_no,
    d.district_id,
    d.name_en AS district_name,
    d.division_en AS division_name,
    COALESCE(ra.computed_avg_rating, 0.00) AS avg_rating,
    COALESCE(ra.rating_count, 0) AS total_ratings,
    COALESCE(ca.solved_cases, 0) AS solved_cases,
    COALESCE(ca.active_cases, 0) AS active_cases,
    COALESCE(ca.total_selected_cases, 0) AS total_selected_cases,
    DENSE_RANK() OVER (
        ORDER BY
            COALESCE(ra.computed_avg_rating, 0.00) DESC,
            COALESCE(ra.rating_count, 0) DESC,
            COALESCE(ca.solved_cases, 0) DESC
    ) AS leaderboard_rank
FROM users u
JOIN districts d
    ON d.district_id = u.district_id
LEFT JOIN rating_agg ra
    ON ra.lawyer_id = u.user_id
LEFT JOIN case_agg ca
    ON ca.lawyer_id = u.user_id
WHERE u.role = 'LAWYER'
  AND u.is_verified = TRUE
  AND u.is_deleted = FALSE;

-- ----------------------------------------------------------------------------
-- PART C: MATERIALIZED VIEWS FOR ANALYTICS
-- ----------------------------------------------------------------------------

-- Materialized View 1: mv_district_stats
-- Business rule: Pre-aggregates case volume, status breakdown, priority pressure,
-- verified lawyers, and average resolution time across all 64 districts.
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_district_stats AS
WITH case_stats AS (
    SELECT
        district_id,
        COUNT(*)::INTEGER AS total_cases,
        COUNT(*) FILTER (WHERE status IN ('FILED', 'ASSIGNED', 'IN_PROGRESS'))::INTEGER AS open_cases,
        COUNT(*) FILTER (WHERE status = 'FILED')::INTEGER AS filed_cases,
        COUNT(*) FILTER (WHERE status = 'ASSIGNED')::INTEGER AS assigned_cases,
        COUNT(*) FILTER (WHERE status = 'IN_PROGRESS')::INTEGER AS in_progress_cases,
        COUNT(*) FILTER (WHERE status = 'SOLVED')::INTEGER AS solved_cases,
        COUNT(*) FILTER (WHERE status = 'CLOSED')::INTEGER AS closed_cases,
        COUNT(*) FILTER (WHERE priority = 'HIGH')::INTEGER AS high_priority_cases,
        ROUND(
            AVG(EXTRACT(EPOCH FROM (solved_on - created_on)) / 86400.0)
            FILTER (WHERE solved_on IS NOT NULL)::NUMERIC,
            2
        ) AS avg_resolution_days
    FROM cases
    WHERE is_deleted = FALSE
    GROUP BY district_id
),
lawyer_stats AS (
    SELECT
        district_id,
        COUNT(*)::INTEGER AS verified_lawyers
    FROM users
    WHERE role = 'LAWYER'
      AND is_verified = TRUE
      AND is_deleted = FALSE
    GROUP BY district_id
)
SELECT
    d.district_id,
    d.district_code,
    d.name_en AS district_name,
    d.division_en AS division_name,
    COALESCE(cs.total_cases, 0) AS total_cases,
    COALESCE(cs.open_cases, 0) AS open_cases,
    COALESCE(cs.filed_cases, 0) AS filed_cases,
    COALESCE(cs.assigned_cases, 0) AS assigned_cases,
    COALESCE(cs.in_progress_cases, 0) AS in_progress_cases,
    COALESCE(cs.solved_cases, 0) AS solved_cases,
    COALESCE(cs.closed_cases, 0) AS closed_cases,
    COALESCE(cs.high_priority_cases, 0) AS high_priority_cases,
    COALESCE(cs.avg_resolution_days, 0.00) AS avg_resolution_days,
    COALESCE(ls.verified_lawyers, 0) AS verified_lawyers
FROM districts d
LEFT JOIN case_stats cs ON cs.district_id = d.district_id
LEFT JOIN lawyer_stats ls ON ls.district_id = d.district_id
WITH DATA;

-- Unique index required to enable REFRESH MATERIALIZED VIEW CONCURRENTLY.
CREATE UNIQUE INDEX IF NOT EXISTS uq_mv_district_stats_district_id
    ON mv_district_stats (district_id);

-- Materialized View 2: mv_monthly_trends
-- Business rule: Summarizes monthly case intake, high-priority cases, resolutions,
-- and average resolution speed for dashboard time-series charts.
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_monthly_trends AS
SELECT
    date_trunc('month', created_on)::DATE AS month_start,
    to_char(date_trunc('month', created_on), 'YYYY-MM') AS month_label,
    COUNT(*)::INTEGER AS total_filed,
    COUNT(*) FILTER (WHERE priority = 'HIGH')::INTEGER AS high_priority_filed,
    COUNT(*) FILTER (WHERE status IN ('SOLVED', 'CLOSED'))::INTEGER AS resolved_count,
    ROUND(
        AVG(EXTRACT(EPOCH FROM (solved_on - created_on)) / 86400.0)
        FILTER (WHERE solved_on IS NOT NULL)::NUMERIC,
        2
    ) AS avg_days_to_solve
FROM cases
WHERE is_deleted = FALSE
GROUP BY date_trunc('month', created_on)::DATE, to_char(date_trunc('month', created_on), 'YYYY-MM')
WITH DATA;

-- Unique index required to enable REFRESH MATERIALIZED VIEW CONCURRENTLY.
CREATE UNIQUE INDEX IF NOT EXISTS uq_mv_monthly_trends_month
    ON mv_monthly_trends (month_start);
