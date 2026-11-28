-- File: queries/official_update_case.sql
-- Purpose: Permit district official to update status/priority in their district.
-- Author: [Your Name / DIU ID]

WITH params AS (
    SELECT
        CAST(:case_id AS BIGINT) AS case_id,
        CAST(:status AS VARCHAR(20)) AS status,
        CAST(:priority AS VARCHAR(10)) AS priority,
        CAST(:official_district_id AS INTEGER) AS official_district_id
)
UPDATE cases c
SET
    status = p.status,
    priority = p.priority,
    priority_source = CASE WHEN c.priority <> p.priority THEN 'HUMAN_OVERRIDE' ELSE c.priority_source END
FROM params p
WHERE c.case_id = p.case_id
  AND c.district_id = p.official_district_id
  AND c.is_deleted = FALSE;
