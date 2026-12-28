-- Idempotent column additions for existing tables (mirrors extraCols in server/db.js).
-- D1 migrations run once (tracked by wrangler), unlike the Node boot-time ensure.
ALTER TABLE vendor_profiles ADD COLUMN plan TEXT DEFAULT 'launch';
ALTER TABLE vendor_profiles ADD COLUMN plan_expires_at TEXT;
ALTER TABLE vendor_profiles ADD COLUMN auto_renew INTEGER DEFAULT 0;
ALTER TABLE vendor_profiles ADD COLUMN gateway_subscription_code TEXT DEFAULT '';
ALTER TABLE vendor_profiles ADD COLUMN next_billing_at TEXT;
ALTER TABLE plan_purchases ADD COLUMN auto_renew INTEGER DEFAULT 0;
ALTER TABLE plan_purchases ADD COLUMN gateway_plan_code TEXT DEFAULT '';
ALTER TABLE vehicles ADD COLUMN featured INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN phone_verified INTEGER DEFAULT 0;
ALTER TABLE verifications ADD COLUMN nin_hash TEXT DEFAULT '';
ALTER TABLE verifications ADD COLUMN nin_last4 TEXT DEFAULT '';
ALTER TABLE deals ADD COLUMN delivery_status TEXT DEFAULT 'not_started';
ALTER TABLE deals ADD COLUMN delivery_note TEXT DEFAULT '';
