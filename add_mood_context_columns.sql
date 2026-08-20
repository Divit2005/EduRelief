-- EduRelief: enable mood check-in notes + activity-effectiveness tracking
--
-- 1. Adds two nullable columns to mood_logs (purely additive, non-breaking):
--      note    - optional free-text the user adds during a quick check-in
--      context - tags what triggered the check-in: 'quick_checkin', 'breathing', 'lofi', etc.
--
-- 2. Drops the existing one-row-per-user-per-day unique constraint. The new
--    quick check-in button and the "how do you feel after this exercise"
--    prompts need to log multiple entries per day (so effectiveness of an
--    exercise can be measured before vs. after). Existing rows are untouched.

ALTER TABLE mood_logs ADD COLUMN IF NOT EXISTS note text;
ALTER TABLE mood_logs ADD COLUMN IF NOT EXISTS context text;
ALTER TABLE mood_logs DROP CONSTRAINT IF EXISTS mood_logs_user_id_logged_date_key;
