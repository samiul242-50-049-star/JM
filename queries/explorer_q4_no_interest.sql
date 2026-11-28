-- File: queries/explorer_q4_no_interest.sql
-- Purpose: Rubric Query 4 - Open cases with zero interested lawyers (NOT EXISTS).
-- Author: [Your Name / DIU ID]

WITH params AS (
    SELECT CAST(:district_id AS INTEGER) AS district_id
)
SELECT c.tracking_code, c.title, d.name_en AS district, c.status, c.priority
FROM cases c
CROSS JOIN params p
JOIN districts d ON d.district_id = c.district_id
WHERE c.is_deleted = FALSE
  AND c.status IN ('FILED', 'ASSIGNED')
  AND (p.district_id IS NULL OR c.district_id = p.district_id)
  AND NOT EXISTS (
      SELECT 1 FROM case_lawyer_interests cli
      WHERE cli.case_id = c.case_id
        AND cli.interest_status IN ('PENDING', 'SELECTED')
  )
ORDER BY c.created_on ASC
LIMIT 100;
