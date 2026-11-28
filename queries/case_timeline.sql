-- File: queries/case_timeline.sql
-- Purpose: Load chronological case timeline events with actor names.
-- Author: [Your Name / DIU ID]

SELECT t.timeline_id, t.case_id, t.actor_id, u.full_name AS actor_name,
       t.event_type, t.summary, t.created_on
FROM timeline t
LEFT JOIN users u ON u.user_id = t.actor_id
WHERE t.case_id = :case_id
ORDER BY t.created_on DESC, t.timeline_id DESC;
