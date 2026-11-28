-- File: queries/case_interests.sql
-- Purpose: Load lawyers who expressed interest in a case.
-- Author: [Your Name / DIU ID]

SELECT cli.case_id, cli.lawyer_id, u.full_name AS lawyer_name,
       u.bar_council_no, u.avg_rating, u.total_ratings,
       cli.proposal_note, cli.interest_status, cli.created_on
FROM case_lawyer_interests cli
JOIN users u ON u.user_id = cli.lawyer_id
WHERE cli.case_id = :case_id
ORDER BY
    CASE cli.interest_status WHEN 'SELECTED' THEN 1 WHEN 'PENDING' THEN 2 ELSE 3 END,
    cli.created_on ASC;
