-- File: queries/notifications_list.sql
-- Purpose: Fetch user's notifications ordered newest first.
-- Author: [Your Name / DIU ID]

SELECT notification_id, user_id, case_id, title, message, is_read, created_on
FROM notifications
WHERE user_id = :user_id
ORDER BY is_read ASC, created_on DESC
LIMIT 30;
