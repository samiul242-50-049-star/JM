-- File: queries/auth_user_by_id.sql
-- Purpose: Reload authenticated user profile for active PHP session verification.
-- Author: [Your Name / DIU ID]

-- Business rule: Soft-deleted accounts are immediately excluded from session access.
SELECT
    u.user_id,
    u.full_name,
    u.email,
    u.phone,
    u.role,
    u.district_id,
    d.name_en AS district_name,
    u.bar_council_no,
    u.is_verified,
    u.avg_rating,
    u.total_ratings
FROM users u
JOIN districts d ON d.district_id = u.district_id
WHERE u.user_id = :user_id
  AND u.is_deleted = FALSE;
