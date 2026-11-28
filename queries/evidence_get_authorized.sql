-- File: queries/evidence_get_authorized.sql
-- Purpose: Fetch evidence record only if the caller is authorized on the parent case.
-- Author: [Your Name / DIU ID]

-- Business rule: Enforces strict server-side download/verify access control.
WITH params AS (
    SELECT
        CAST(:evidence_id AS BIGINT) AS evidence_id,
        CAST(:viewer_id AS BIGINT) AS viewer_id,
        CAST(:viewer_role AS TEXT) AS viewer_role,
        CAST(:viewer_district_id AS INTEGER) AS viewer_district_id
)
SELECT e.evidence_id, e.case_id, e.original_filename, e.stored_filename,
       e.mime_type, e.file_size_bytes, e.sha256_hash
FROM evidence e
CROSS JOIN params p
JOIN cases c ON c.case_id = e.case_id
WHERE e.evidence_id = p.evidence_id
  AND c.is_deleted = FALSE
  AND (
        p.viewer_role = 'ADMIN'
        OR (p.viewer_role = 'LITIGANT' AND c.litigant_id = p.viewer_id)
        OR (p.viewer_role = 'OFFICIAL' AND c.district_id = p.viewer_district_id)
        OR (p.viewer_role = 'LAWYER' AND c.selected_lawyer_id = p.viewer_id)
    );
