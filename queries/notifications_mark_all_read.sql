-- File: queries/notifications_mark_all_read.sql
-- Purpose: Mark all unread notifications read for the authenticated user.
-- Author: [Your Name / DIU ID]

UPDATE notifications
SET is_read = TRUE, read_on = NOW()
WHERE user_id = :user_id
  AND is_read = FALSE;
