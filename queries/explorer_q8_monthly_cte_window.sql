-- File: queries/explorer_q8_monthly_cte_window.sql
-- Purpose: Rubric Query 8 - Monthly resolution stats using CTE and window SUM().
-- Author: [Your Name / DIU ID]

WITH monthly AS (
    SELECT
        to_char(date_trunc('month', created_on), 'YYYY-MM') AS month_label,
        COUNT(*) AS filed_count,
        COUNT(*) FILTER (WHERE status IN ('SOLVED', 'CLOSED')) AS solved_count
    FROM cases
    WHERE is_deleted = FALSE
    GROUP BY 1
)
SELECT
    month_label,
    filed_count,
    solved_count,
    SUM(filed_count) OVER (ORDER BY month_label) AS running_total_filed
FROM monthly
ORDER BY month_label;
