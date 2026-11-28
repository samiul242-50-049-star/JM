-- File: queries/interest_upsert.sql
-- Purpose: Verified lawyer expresses interest in an open case (composite PK upsert).
-- Author: [Your Name / DIU ID]

INSERT INTO case_lawyer_interests (case_id, lawyer_id, proposal_note, interest_status)
VALUES (:case_id, :lawyer_id, :proposal_note, 'PENDING')
ON CONFLICT (case_id, lawyer_id) DO UPDATE
SET proposal_note   = EXCLUDED.proposal_note,
    interest_status = 'PENDING',
    last_updated_on = NOW()
WHERE case_lawyer_interests.interest_status IN ('PENDING', 'WITHDRAWN');
