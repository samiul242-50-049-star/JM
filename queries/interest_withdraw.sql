-- File: queries/interest_withdraw.sql
-- Purpose: Withdraw a lawyer's pending interest from a case.
-- Author: [Your Name / DIU ID]

UPDATE case_lawyer_interests
SET interest_status = 'WITHDRAWN'
WHERE case_id = :case_id
  AND lawyer_id = :lawyer_id
  AND interest_status = 'PENDING';
