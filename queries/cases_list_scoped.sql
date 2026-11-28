-- File: queries/cases_list_scoped.sql
-- Purpose: Load role-authorized case list sorted by priority then oldest first.
-- Author: [Your Name / DIU ID]

-- Business rule: Litigants see only their own cases; Officials see only their
-- district; Lawyers see open eligible cases or their interested/selected cases;
-- Admins see all non-deleted cases.
WITH params AS (
    SELECT
        CAST(:viewer_id AS BIGINT) AS viewer_id,
        CAST(:viewer_role AS TEXT) AS viewer_role,
        CAST(:viewer_district_id AS INTEGER) AS viewer_district_id,
        CAST(:viewer_verified AS BOOLEAN) AS viewer_verified,
        CAST(:filter_district_id AS INTEGER) AS filter_district_id,
        CAST(:filter_status AS TEXT) AS filter_status,
        CAST(:filter_priority AS TEXT) AS filter_priority,
        CAST(:search_term AS TEXT) AS search_term
)
SELECT
    v.*,
    EXISTS (
        SELECT 1
        FROM case_lawyer_interests cli
        WHERE cli.case_id = v.case_id
          AND cli.lawyer_id = p.viewer_id
          AND cli.interest_status = 'PENDING'
    ) AS has_my_pending_interest
FROM v_case_overview v
CROSS JOIN params p
WHERE (
        p.viewer_role = 'ADMIN'
        OR (p.viewer_role = 'LITIGANT' AND v.litigant_id = p.viewer_id)
        OR (p.viewer_role = 'OFFICIAL' AND v.district_id = p.viewer_district_id)
        OR (
            p.viewer_role = 'LAWYER' AND (
                v.selected_lawyer_id = p.viewer_id
                OR EXISTS (
                    SELECT 1 FROM case_lawyer_interests cli2
                    WHERE cli2.case_id = v.case_id
                      AND cli2.lawyer_id = p.viewer_id
                      AND cli2.interest_status <> 'WITHDRAWN'
                )
                OR (
                    p.viewer_verified = TRUE
                    AND v.selected_lawyer_id IS NULL
                    AND v.status IN ('FILED', 'ASSIGNED', 'IN_PROGRESS')
                )
            )
        )
    )
  AND (p.filter_district_id IS NULL OR v.district_id = p.filter_district_id)
  AND (p.filter_status IS NULL OR v.status = p.filter_status)
  AND (p.filter_priority IS NULL OR v.priority = p.filter_priority)
  AND (
        p.search_term IS NULL
        OR v.tracking_code ILIKE '%' || p.search_term || '%'
        OR v.title ILIKE '%' || p.search_term || '%'
    )
ORDER BY v.priority_rank ASC, v.created_on ASC;
