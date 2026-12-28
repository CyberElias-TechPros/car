CREATE TABLE IF NOT EXISTS push_subscriptions(
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, endpoint TEXT NOT NULL UNIQUE,
  keys_p256dh TEXT DEFAULT '', keys_auth TEXT DEFAULT '', created_at TEXT NOT NULL);
