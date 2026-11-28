-- File: queries/case_evidence.sql
-- Purpose: Load evidence metadata for a case.
-- Author: [Your Name / DIU ID]

SELECT e.evidence_id, e.case_id, e.uploaded_by, u.full_name AS uploader_name,
       e.original_filename, e.mime_type, e.file_size_bytes,
       e.sha256_hash, e.description, e.created_on
FROM evidence e
JOIN users u ON u.user_id = e.uploaded_by
WHERE e.case_id = :case_id
ORDER BY e.created_on DESC;
