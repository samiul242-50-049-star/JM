-- File: queries/auth_register.sql
-- Purpose: Register a public user (LITIGANT or LAWYER) using pgcrypto function.
-- Author: [Your Name / DIU ID]

-- Business rule: Password hashing and role validation run inside PostgreSQL.
SELECT fn_register_user(
    :full_name,
    :email,
    :phone,
    :plain_password,
    :role,
    :district_id,
    :bar_council_no
) AS user_id;
