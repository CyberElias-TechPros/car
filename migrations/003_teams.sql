-- Dealer team memberships (dealer owner can invite staff).
CREATE TABLE IF NOT EXISTS org_members(
  id TEXT PRIMARY KEY, org_id TEXT NOT NULL REFERENCES organisations(id),
  user_id TEXT REFERENCES users(id), email TEXT NOT NULL, role_in_org TEXT NOT NULL DEFAULT 'staff',
  status TEXT NOT NULL DEFAULT 'active', created_at TEXT NOT NULL,
  UNIQUE(org_id, email));
