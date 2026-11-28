-- File: queries/auth_login.sql
-- Purpose: Authenticate an active user inside PostgreSQL using pgcrypto crypt().
-- Author: [Your Name / DIU ID]

-- Business rule: Returns user profile row only if password matches and not deleted.
SELECT
    user_id,
    full_name,
    email,
    phone,
    role,
    district_id,
    district_name,
    bar_council_no,
    is_verified,
    avg_rating,
    total_ratings
FROM fn_verify_login(:email, :plain_password);
