-- File: queries/explorer_q2_district_having.sql
-- Purpose: Rubric Query 2 - District case counts using GROUP BY and HAVING.
-- Author: [Your Name / DIU ID]

WITH params AS (
    SELECT CAST(:district_id AS INTEGER) AS district_id
)
SELECT d.name_en AS district, d.division_en AS division,
       COUNT(c.case_id) AS total_cases,
       COUNT(*) FILTER (WHERE c.status IN ('FILED', 'ASSIGNED', 'IN_PROGRESS')) AS open_cases
FROM districts d
CROSS JOIN params p
JOIN cases c ON c.district_id = d.district_id AND c.is_deleted = FALSE
WHERE (p.district_id IS NULL OR d.district_id = p.district_id)
GROUP BY d.district_id, d.name_en, d.division_en
HAVING COUNT(c.case_id) >= 1
ORDER BY total_cases DESC, d.name_en ASC;
