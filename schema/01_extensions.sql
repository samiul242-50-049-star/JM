-- ============================================================================
-- File: schema/01_extensions.sql
-- Purpose: Enable required PostgreSQL extensions for JusticeHammer-BD (Phase 1).
-- Author: [Your Name / DIU ID]
-- ============================================================================

-- Business rule: Password hashing and verification must run inside PostgreSQL
-- using pgcrypto (crypt + gen_salt('bf')) rather than storing plaintext secrets.
CREATE EXTENSION IF NOT EXISTS pgcrypto;
