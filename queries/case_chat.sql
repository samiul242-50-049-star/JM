-- File: queries/case_chat.sql
-- Purpose: Load chat messages for a case between litigant and selected lawyer.
-- Author: [Your Name / DIU ID]

SELECT m.message_id, m.case_id, m.sender_id, u.full_name AS sender_name,
       m.message_text, m.created_on
FROM chat_messages m
JOIN users u ON u.user_id = m.sender_id
WHERE m.case_id = :case_id
ORDER BY m.created_on ASC, m.message_id ASC;
