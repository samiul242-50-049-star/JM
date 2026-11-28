-- File: queries/admin_cascade_preview.sql
-- Purpose: Preview child rows affected before Admin cascade deletion of a case.
-- Author: [Your Name / DIU ID]

WITH params AS (
    SELECT CAST(:case_id AS BIGINT) AS case_id
)
SELECT
    (SELECT COUNT(*)::INTEGER FROM evidence WHERE case_id = p.case_id) AS evidence,
    (SELECT COUNT(*)::INTEGER FROM case_lawyer_interests WHERE case_id = p.case_id) AS case_lawyer_interests,
    (SELECT COUNT(*)::INTEGER FROM chat_messages WHERE case_id = p.case_id) AS chat_messages,
    (SELECT COUNT(*)::INTEGER FROM timeline WHERE case_id = p.case_id) AS timeline,
    (SELECT COUNT(*)::INTEGER FROM lawyer_ratings WHERE case_id = p.case_id) AS lawyer_ratings,
    (SELECT COUNT(*)::INTEGER FROM notifications WHERE case_id = p.case_id) AS notifications,
    (SELECT COUNT(*)::INTEGER FROM case_history WHERE case_id = p.case_id) AS case_history
FROM params p;
