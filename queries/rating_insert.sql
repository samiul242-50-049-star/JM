-- File: queries/rating_insert.sql
-- Purpose: Insert one 1-5 rating for a solved/closed case.
-- Author: [Your Name / DIU ID]

INSERT INTO lawyer_ratings (case_id, litigant_id, lawyer_id, rating, review_comment)
VALUES (:case_id, :litigant_id, :lawyer_id, :rating, :review_comment)
RETURNING rating_id, created_on;
