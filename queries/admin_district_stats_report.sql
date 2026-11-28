-- File: queries/admin_district_stats_report.sql
-- Purpose: Read pre-aggregated district stats using jh_report connection.
-- Author: [Your Name / DIU ID]

SELECT district_id, district_name, division_name, total_cases, open_cases,
       filed_cases, assigned_cases, in_progress_cases, solved_cases, closed_cases
FROM mv_district_stats
WHERE total_cases > 0
ORDER BY total_cases DESC, district_name ASC
LIMIT 12;
