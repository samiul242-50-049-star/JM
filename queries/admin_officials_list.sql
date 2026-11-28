-- File: queries/admin_officials_list.sql
-- Purpose: List active district officials so Admin can assign same-district officials.
-- Author: [Your Name / DIU ID]

SELECT u.user_id, u.full_name, u.email, u.district_id, d.name_en AS district_name
FROM users u
JOIN districts d ON d.district_id = u.district_id
WHERE u.role = 'OFFICIAL'
  AND u.is_deleted = FALSE
ORDER BY d.name_en ASC, u.full_name ASC;
