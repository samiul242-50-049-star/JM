-- File: queries/chat_insert.sql
-- Purpose: Insert a chat message for an authorized case participant.
-- Author: [Your Name / DIU ID]

INSERT INTO chat_messages (case_id, sender_id, message_text)
VALUES (:case_id, :sender_id, :message_text)
RETURNING message_id, created_on;
