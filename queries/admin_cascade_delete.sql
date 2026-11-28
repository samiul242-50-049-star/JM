-- File: queries/admin_cascade_delete.sql
-- Purpose: Execute permanent Admin-only cascade deletion on cases.
-- Author: [Your Name / DIU ID]

DELETE FROM cases
WHERE case_id = :case_id
RETURNING case_id, tracking_code, title;
