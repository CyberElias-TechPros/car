-- Public sales leads (prototype storefront): name+phone enquiries without accounts.
CREATE TABLE IF NOT EXISTS leads(
  id TEXT PRIMARY KEY, ref TEXT UNIQUE NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL,
  email TEXT DEFAULT '', vehicle_id TEXT REFERENCES vehicles(id), type TEXT NOT NULL DEFAULT 'enquiry',
  message TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'new', created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
