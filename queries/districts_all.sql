-- File: queries/districts_all.sql
-- Purpose: Fetch all 64 districts of Bangladesh ordered by division and name.
-- Author: [Your Name / DIU ID]

-- Business rule: Reference lookup for registration, case filing, and filters.
SELECT district_id, district_code, name_en, division_en
FROM districts
ORDER BY division_en ASC, name_en ASC;
