-- File: queries/explorer_q5_older_than_avg.sql
-- Purpose: Rubric Query 5 - Open cases older than the average open case.
-- Author: [Your Name / DIU ID]

WITH params AS (
    SELECT CAST(:district_id AS INTEGER) AS district_id
)
SELECT c.tracking_code, c.title, d.name_en AS district, c.status,
       ROUND(EXTRACT(EPOCH FROM (NOW() - c.created_on)) / 86400.0, 1) AS age_days
FROM cases c
CROSS JOIN params p
JOIN districts d ON d.district_id = c.district_id
WHERE c.is_deleted = FALSE
  AND c.status IN ('FILED', 'ASSIGNED', 'IN_PROGRESS')
  AND (p.district_id IS NULL OR c.district_id = p.district_id)
  AND (NOW() - c.created_on) > (
      SELECT COALESCE(AVG(NOW() - created_on), INTERVAL '0 seconds')
      FROM cases
      WHERE is_deleted = FALSE
        AND status IN ('FILED', 'ASSIGNED', 'IN_PROGRESS')
  )
ORDER BY age_days DESC
LIMIT 100;
