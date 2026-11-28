-- File: queries/explorer_q6_participants_union.sql
-- Purpose: Rubric Query 6 - Distinct case participants across roles via UNION.
-- Author: [Your Name / DIU ID]

WITH params AS (
    SELECT CAST(:district_id AS INTEGER) AS district_id
)
SELECT c.tracking_code, 'LITIGANT' AS party_role, u.full_name, u.email
FROM cases c
CROSS JOIN params p
JOIN users u ON u.user_id = c.litigant_id
WHERE c.is_deleted = FALSE
  AND (p.district_id IS NULL OR c.district_id = p.district_id)
UNION
SELECT c.tracking_code, 'OFFICIAL' AS party_role, u.full_name, u.email
FROM cases c
CROSS JOIN params p
JOIN users u ON u.user_id = c.assigned_official_id
WHERE c.is_deleted = FALSE
  AND (p.district_id IS NULL OR c.district_id = p.district_id)
UNION
SELECT c.tracking_code, 'LAWYER' AS party_role, u.full_name, u.email
FROM cases c
CROSS JOIN params p
JOIN users u ON u.user_id = c.selected_lawyer_id
WHERE c.is_deleted = FALSE
  AND (p.district_id IS NULL OR c.district_id = p.district_id)
ORDER BY tracking_code, party_role
LIMIT 120;
