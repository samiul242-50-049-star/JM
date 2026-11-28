-- File: queries/admin_verify_lawyer.sql
-- Purpose: Admin approves a pending lawyer account.
-- Author: [Your Name / DIU ID]

UPDATE users
SET is_verified = TRUE
WHERE user_id = :lawyer_id
  AND role = 'LAWYER'
  AND is_deleted = FALSE;
