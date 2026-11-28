-- File: queries/proc_assign_official.sql
-- Purpose: Call district-matched official assignment stored procedure.
-- Author: [Your Name / DIU ID]

CALL sp_assign_district_official(:case_id, :official_id, :admin_id);
