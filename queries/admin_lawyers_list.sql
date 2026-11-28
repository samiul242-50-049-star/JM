-- File: queries/admin_lawyers_list.sql
-- Purpose: List active lawyers for Admin verification management.
-- Author: [Your Name / DIU ID]

SELECT u.user_id, u.full_name, u.email, u.district_id, d.name_en AS district_name,
       u.bar_council_no, u.is_verified, u.avg_rating, u.total_ratings
FROM users u
JOIN districts d ON d.district_id = u.district_id
WHERE u.role = 'LAWYER'
  AND u.is_deleted = FALSE
ORDER BY u.is_verified ASC, u.created_on DESC;
