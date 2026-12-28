-- Audit-pass additions: webhook idempotency, bank-change maker-checker, inspection bookings.
CREATE TABLE IF NOT EXISTS webhook_events(
  id TEXT PRIMARY KEY, provider TEXT NOT NULL, event_key TEXT UNIQUE NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS bank_change_requests(
  id TEXT PRIMARY KEY, org_id TEXT NOT NULL, requested_by TEXT, bank_name TEXT DEFAULT '',
  account_last4 TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'pending', decided_by TEXT, decided_at TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS inspection_bookings(
  id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT DEFAULT '', city TEXT DEFAULT '',
  vehicle_text TEXT DEFAULT '', preferred_date TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'new', created_at TEXT NOT NULL);
