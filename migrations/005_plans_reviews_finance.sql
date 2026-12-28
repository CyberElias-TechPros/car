CREATE TABLE IF NOT EXISTS plan_purchases(
  id TEXT PRIMARY KEY, org_id TEXT NOT NULL, plan TEXT NOT NULL, amount_kobo INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'created', provider TEXT NOT NULL DEFAULT 'manual', provider_ref TEXT DEFAULT '',
  created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS reviews(
  id TEXT PRIMARY KEY, vehicle_id TEXT NOT NULL, user_id TEXT NOT NULL, rating INTEGER NOT NULL,
  comment TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'pending', created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS finance_applications(
  id TEXT PRIMARY KEY, user_id TEXT, vehicle_id TEXT, name TEXT DEFAULT '', phone TEXT DEFAULT '', email TEXT DEFAULT '',
  amount_kobo INTEGER DEFAULT 0, deposit_kobo INTEGER DEFAULT 0, months INTEGER DEFAULT 0, monthly_kobo INTEGER DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'new', created_at TEXT NOT NULL);
