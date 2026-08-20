-- EduRelief duplicate data cleanup
-- Removes duplicates created by the double-insert race condition (fixed in code).
-- Safe: keeps the earliest row of each duplicate group (and prefers completed
-- quests over incomplete ones so no progress is lost).

-- 1. Duplicate quests (same user, same text, same category)
WITH ranked AS (
  SELECT id,
    ROW_NUMBER() OVER (
      PARTITION BY user_id, text, category
      ORDER BY is_completed DESC, created_at ASC
    ) AS rn
  FROM user_quests
)
DELETE FROM user_quests WHERE id IN (SELECT id FROM ranked WHERE rn > 1);

-- 2. Duplicate notifications (same user, same type/message, same day)
WITH ranked AS (
  SELECT id,
    ROW_NUMBER() OVER (
      PARTITION BY user_id, type, message, DATE(created_at)
      ORDER BY created_at ASC
    ) AS rn
  FROM user_notifications
)
DELETE FROM user_notifications WHERE id IN (SELECT id FROM ranked WHERE rn > 1);

-- 3. Duplicate chat messages (same user/sender/text, inserted within 2 minutes
--    of each other -- narrow window so legitimately repeated messages sent
--    far apart in time are left alone)
WITH ordered AS (
  SELECT id, created_at,
    LAG(created_at) OVER (
      PARTITION BY user_id, sender, text ORDER BY created_at
    ) AS prev_created_at
  FROM chat_messages
)
DELETE FROM chat_messages
WHERE id IN (
  SELECT id FROM ordered
  WHERE prev_created_at IS NOT NULL
    AND created_at - prev_created_at < INTERVAL '2 minutes'
);
