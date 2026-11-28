-- File: queries/explorer_q7_district_except.sql
-- Purpose: Rubric Query 7 - Districts with cases but zero verified lawyers via EXCEPT.
-- Author: [Your Name / DIU ID]

SELECT d.name_en AS district, d.division_en AS division
FROM districts d
JOIN cases c ON c.district_id = d.district_id AND c.is_deleted = FALSE
EXCEPT
SELECT d.name_en AS district, d.division_en AS division
FROM districts d
JOIN users u ON u.district_id = d.district_id
WHERE u.role = 'LAWYER' AND u.is_verified = TRUE AND u.is_deleted = FALSE
ORDER BY district;
