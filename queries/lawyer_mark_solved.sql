-- File: queries/lawyer_mark_solved.sql
-- Purpose: Selected lawyer marks case SOLVED.
-- Author: [Your Name / DIU ID]

UPDATE cases
SET status = 'SOLVED'
WHERE case_id = :case_id
  AND selected_lawyer_id = :lawyer_id
  AND status NOT IN ('SOLVED', 'CLOSED')
  AND is_deleted = FALSE;
