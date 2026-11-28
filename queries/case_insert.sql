-- File: queries/case_insert.sql
-- Purpose: Insert a new case filed by a litigant; trigger assigns tracking_code.
-- Author: [Your Name / DIU ID]

-- Business rule: Initial status is always FILED; priority_source records origin.
INSERT INTO cases (
    tracking_code,
    litigant_id,
    district_id,
    title,
    category,
    description,
    incident_date,
    status,
    priority,
    priority_source
)
VALUES (
    'AUTO',
    :litigant_id,
    :district_id,
    :title,
    :category,
    :description,
    :incident_date,
    'FILED',
    :priority,
    :priority_source
)
RETURNING case_id, tracking_code, status, priority, created_on;
