-- File: queries/case_rating.sql
-- Purpose: Fetch the single rating submitted for a solved/closed case.
-- Author: [Your Name / DIU ID]

SELECT r.rating_id, r.case_id, r.litigant_id, r.lawyer_id,
       r.rating, r.review_comment, r.created_on
FROM lawyer_ratings r
WHERE r.case_id = :case_id;
