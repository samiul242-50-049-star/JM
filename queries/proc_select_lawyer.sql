-- File: queries/proc_select_lawyer.sql
-- Purpose: Call atomic lawyer selection stored procedure.
-- Author: [Your Name / DIU ID]

CALL sp_select_lawyer_atomic(:case_id, :lawyer_id, :litigant_id);
