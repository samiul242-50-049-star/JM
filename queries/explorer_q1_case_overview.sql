-- File: queries/explorer_q1_case_overview.sql
-- Purpose: Rubric Query 1 - Multi-table join (5 tables) sorted by priority and age.
-- Author: [Your Name / DIU ID]

WITH params AS (
    SELECT
        CAST(:district_id AS INTEGER) AS district_id,
        CAST(:status AS TEXT) AS status
)
SELECT c.tracking_code, c.title, d.name_en AS district,
       c.status, c.priority, lit.full_name AS litigant,
       COALESCE(off.full_name, 'Unassigned') AS official,
       COALESCE(law.full_name, 'None') AS lawyer
FROM cases c
CROSS JOIN params p
JOIN districts d ON d.district_id = c.district_id
JOIN users lit ON lit.user_id = c.litigant_id
LEFT JOIN users off ON off.user_id = c.assigned_official_id
LEFT JOIN users law ON law.user_id = c.selected_lawyer_id
WHERE c.is_deleted = FALSE
  AND (p.district_id IS NULL OR c.district_id = p.district_id)
  AND (p.status IS NULL OR c.status = p.status)
ORDER BY CASE c.priority WHEN 'HIGH' THEN 1 WHEN 'MEDIUM' THEN 2 ELSE 3 END,
         c.created_on ASC
LIMIT 100;
