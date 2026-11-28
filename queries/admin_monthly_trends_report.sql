-- File: queries/admin_monthly_trends_report.sql
-- Purpose: Read monthly filing and resolution trends using jh_report connection.
-- Author: [Your Name / DIU ID]

SELECT month_label, total_filed, high_priority_filed, resolved_count
FROM mv_monthly_trends
ORDER BY month_start ASC;
