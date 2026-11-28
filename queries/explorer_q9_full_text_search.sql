-- File: queries/explorer_q9_full_text_search.sql
-- Purpose: Rubric Query 9 - Ranked PostgreSQL Full-Text Search using tsvector & ts_rank.
-- Author: [Your Name / DIU ID]

WITH params AS (
    SELECT
        CAST(:district_id AS INTEGER) AS district_id,
        CAST(:status AS TEXT) AS status,
        NULLIF(btrim(CAST(:search_query AS TEXT)), '') AS search_query
)
SELECT c.tracking_code, c.title, d.name_en AS district, c.status,
       CASE
           WHEN p.search_query IS NULL THEN 0.0000::NUMERIC
           ELSE ROUND(ts_rank(c.search_vector, websearch_to_tsquery('english', p.search_query))::NUMERIC, 4)
       END AS relevance
FROM cases c
CROSS JOIN params p
JOIN districts d ON d.district_id = c.district_id
WHERE c.is_deleted = FALSE
  AND (p.district_id IS NULL OR c.district_id = p.district_id)
  AND (p.status IS NULL OR c.status = p.status)
  AND (
      p.search_query IS NULL
      OR c.search_vector @@ websearch_to_tsquery('english', p.search_query)
  )
ORDER BY relevance DESC, c.created_on DESC
LIMIT 100;
