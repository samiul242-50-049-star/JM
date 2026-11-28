-- File: queries/case_get_authorized.sql
-- Purpose: Fetch single case overview with description only if caller is authorized.
-- Author: [Your Name / DIU ID]

-- Business rule: Prevents cross-tenant IDOR by verifying caller role/ownership.
WITH params AS (
    SELECT
        CAST(:case_id AS BIGINT) AS case_id,
        CAST(:viewer_id AS BIGINT) AS viewer_id,
        CAST(:viewer_role AS TEXT) AS viewer_role,
        CAST(:viewer_district_id AS INTEGER) AS viewer_district_id,
        CAST(:viewer_verified AS BOOLEAN) AS viewer_verified
)
SELECT
    v.*,
    c.description
FROM v_case_overview v
CROSS JOIN params p
JOIN cases c ON c.case_id = v.case_id
WHERE v.case_id = p.case_id
  AND c.is_deleted = FALSE
  AND (
        p.viewer_role = 'ADMIN'
        OR (p.viewer_role = 'LITIGANT' AND v.litigant_id = p.viewer_id)
        OR (p.viewer_role = 'OFFICIAL' AND v.district_id = p.viewer_district_id)
        OR (
            p.viewer_role = 'LAWYER' AND (
                v.selected_lawyer_id = p.viewer_id
                OR EXISTS (
                    SELECT 1 FROM case_lawyer_interests cli
                    WHERE cli.case_id = v.case_id
                      AND cli.lawyer_id = p.viewer_id
                      AND cli.interest_status <> 'WITHDRAWN'
                )
                OR (p.viewer_verified = TRUE AND v.selected_lawyer_id IS NULL AND v.status IN ('FILED', 'ASSIGNED', 'IN_PROGRESS'))
            )
        )
    );
