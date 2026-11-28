-- ============================================================================
-- File: routines/01_functions.sql
-- Purpose: PL/pgSQL functions for pgcrypto password hashing, registration,
--          login verification, tracking codes, lawyer ratings, and case age.
-- Author: [Your Name / DIU ID]
-- ============================================================================

-- Function 1: fn_hash_password
-- Business rule: Hash plaintext passwords inside PostgreSQL using pgcrypto
-- Blowfish (bcrypt) with cost 10.
CREATE OR REPLACE FUNCTION fn_hash_password(p_plain_password TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
BEGIN
    IF p_plain_password IS NULL OR char_length(p_plain_password) < 8 THEN
        RAISE EXCEPTION 'Password must be at least 8 characters long.';
    END IF;

    RETURN crypt(p_plain_password, gen_salt('bf', 10));
END;
$$;

-- Function 2: fn_register_user
-- Business rule: Public self-registration allows only LITIGANT or LAWYER.
-- Litigants are verified immediately; Lawyers remain unverified until an Admin
-- approves their Bar Council enrollment number.
CREATE OR REPLACE FUNCTION fn_register_user(
    p_full_name      VARCHAR,
    p_email          VARCHAR,
    p_phone          VARCHAR,
    p_plain_password TEXT,
    p_role           VARCHAR,
    p_district_id    INTEGER,
    p_bar_council_no VARCHAR DEFAULT NULL
)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
    v_clean_email VARCHAR(160);
    v_clean_bar   VARCHAR(50);
    v_user_id     BIGINT;
    v_is_verified BOOLEAN;
BEGIN
    IF p_role NOT IN ('LITIGANT', 'LAWYER') THEN
        RAISE EXCEPTION 'Public registration is restricted to LITIGANT or LAWYER roles.';
    END IF;

    v_clean_email := lower(btrim(p_email));
    v_clean_bar := NULLIF(btrim(COALESCE(p_bar_council_no, '')), '');

    IF p_role = 'LAWYER' AND v_clean_bar IS NULL THEN
        RAISE EXCEPTION 'Bar Council registration number is required for lawyer accounts.';
    END IF;

    IF p_role = 'LITIGANT' THEN
        v_clean_bar := NULL;
        v_is_verified := TRUE;
    ELSE
        v_is_verified := FALSE;
    END IF;

    INSERT INTO users (
        full_name, email, phone, password_hash, role,
        district_id, bar_council_no, is_verified
    )
    VALUES (
        btrim(p_full_name),
        v_clean_email,
        btrim(p_phone),
        fn_hash_password(p_plain_password),
        p_role,
        p_district_id,
        v_clean_bar,
        v_is_verified
    )
    RETURNING user_id INTO v_user_id;

    -- Notify active administrators when a new lawyer requests verification.
    IF p_role = 'LAWYER' THEN
        INSERT INTO notifications (user_id, case_id, title, message)
        SELECT
            u.user_id,
            NULL,
            'Lawyer verification requested',
            btrim(p_full_name) || ' (' || v_clean_bar || ') registered and awaits verification.'
        FROM users u
        WHERE u.role = 'ADMIN' AND u.is_deleted = FALSE;
    END IF;

    RETURN v_user_id;
END;
$$;

-- Function 3: fn_verify_login
-- Business rule: Authenticates active (non-deleted) users via pgcrypto crypt().
-- Returns user metadata only when email and password match.
CREATE OR REPLACE FUNCTION fn_verify_login(
    p_email          VARCHAR,
    p_plain_password TEXT
)
RETURNS TABLE (
    user_id        BIGINT,
    full_name      VARCHAR,
    email          VARCHAR,
    phone          VARCHAR,
    role           VARCHAR,
    district_id    INTEGER,
    district_name  VARCHAR,
    bar_council_no VARCHAR,
    is_verified    BOOLEAN,
    avg_rating     NUMERIC,
    total_ratings  INTEGER
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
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
    WHERE LOWER(u.email) = LOWER(btrim(p_email))
      AND u.is_deleted = FALSE
      AND u.password_hash = crypt(p_plain_password, u.password_hash);
$$;

-- Function 4: fn_generate_tracking_code
-- Business rule: Builds deterministic unique tracking code JH-YYYY-NNNN from case_id.
CREATE OR REPLACE FUNCTION fn_generate_tracking_code(p_case_id BIGINT)
RETURNS VARCHAR(32)
LANGUAGE sql
STABLE
AS $$
    SELECT 'JH-' || EXTRACT(YEAR FROM NOW())::INTEGER::TEXT || '-' || LPAD(p_case_id::TEXT, 4, '0');
$$;

-- Function 5: fn_get_lawyer_avg_rating
-- Business rule: Computes current 1..5 average rating for a verified lawyer.
CREATE OR REPLACE FUNCTION fn_get_lawyer_avg_rating(p_lawyer_id BIGINT)
RETURNS NUMERIC(3,2)
LANGUAGE sql
STABLE
AS $$
    SELECT COALESCE(ROUND(AVG(rating)::NUMERIC, 2), 0.00)
    FROM lawyer_ratings
    WHERE lawyer_id = p_lawyer_id;
$$;

-- Function 6: fn_get_case_age_days
-- Business rule: Computes elapsed days since filing (frozen at solved_on once solved).
CREATE OR REPLACE FUNCTION fn_get_case_age_days(p_case_id BIGINT)
RETURNS NUMERIC(10,1)
LANGUAGE sql
STABLE
AS $$
    SELECT COALESCE(
        ROUND(EXTRACT(EPOCH FROM (COALESCE(solved_on, NOW()) - created_on)) / 86400.0, 1),
        0.0
    )
    FROM cases
    WHERE case_id = p_case_id;
$$;
