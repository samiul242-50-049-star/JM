-- File: queries/evidence_insert.sql
-- Purpose: Insert evidence metadata after secure server-side file storage.
-- Author: [Your Name / DIU ID]

INSERT INTO evidence (
    case_id, uploaded_by, original_filename, stored_filename,
    mime_type, file_size_bytes, sha256_hash, description
)
VALUES (
    :case_id, :uploaded_by, :original_filename, :stored_filename,
    :mime_type, :file_size_bytes, :sha256_hash, :description
)
RETURNING evidence_id, original_filename, mime_type, file_size_bytes, sha256_hash, created_on;
