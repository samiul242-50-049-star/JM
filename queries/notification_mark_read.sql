-- File: queries/notification_mark_read.sql
-- Purpose: Mark one notification read for the authenticated owner.
-- Author: [Your Name / DIU ID]

UPDATE notifications
SET is_read = TRUE, read_on = NOW()
WHERE notification_id = :notification_id
  AND user_id = :user_id
  AND is_read = FALSE;
