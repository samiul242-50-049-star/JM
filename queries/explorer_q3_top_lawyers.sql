-- File: queries/explorer_q3_top_lawyers.sql
-- Purpose: Rubric Query 3 - Top-rated verified lawyers from v_lawyer_leaderboard.
-- Author: [Your Name / DIU ID]

WITH params AS (
    SELECT CAST(:district_id AS INTEGER) AS district_id
)
SELECT l.lawyer_name, l.district_name, l.bar_council_no,
       l.avg_rating, l.total_ratings, l.solved_cases, l.leaderboard_rank
FROM v_lawyer_leaderboard l
CROSS JOIN params p
WHERE (p.district_id IS NULL OR l.district_id = p.district_id)
ORDER BY l.leaderboard_rank ASC, l.lawyer_name ASC
LIMIT 50;
