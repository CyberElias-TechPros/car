-- MVP-1 schema (SQLite / D1-portable). Money = integer kobo. IDs are opaque strings.
CREATE TABLE IF NOT EXISTS users(
  id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, phone TEXT DEFAULT '',
  password_hash TEXT NOT NULL, salt TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'buyer',
  status TEXT NOT NULL DEFAULT 'active', display_name TEXT DEFAULT '',
  email_verified INTEGER NOT NULL DEFAULT 0, verification_level INTEGER NOT NULL DEFAULT 0,
  totp_secret TEXT DEFAULT '', totp_enabled INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), token_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_hash);
CREATE TABLE IF NOT EXISTS otps(
  id TEXT PRIMARY KEY, email TEXT NOT NULL, code_hash TEXT NOT NULL, purpose TEXT NOT NULL DEFAULT 'verify_email',
  expires_at TEXT NOT NULL, used_at TEXT, attempts INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS organisations(
  id TEXT PRIMARY KEY, type TEXT NOT NULL DEFAULT 'dealer', name TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft', created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS vendor_profiles(
  id TEXT PRIMARY KEY, org_id TEXT UNIQUE REFERENCES organisations(id), user_id TEXT REFERENCES users(id),
  kind TEXT NOT NULL DEFAULT 'individual', legal_name TEXT NOT NULL DEFAULT '', phone TEXT DEFAULT '',
  state TEXT DEFAULT 'Rivers', city TEXT DEFAULT 'Port Harcourt', lga TEXT DEFAULT '',
  address_private TEXT DEFAULT '', bank_name TEXT DEFAULT '', account_last4 TEXT DEFAULT '',
  bank_verified INTEGER NOT NULL DEFAULT 0, agreement_accepted_at TEXT,
  status TEXT NOT NULL DEFAULT 'draft', created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS verifications(
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), level INTEGER NOT NULL DEFAULT 2,
  provider TEXT NOT NULL DEFAULT 'manual_document_review', provider_ref TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending', result_code TEXT DEFAULT '', reviewer_id TEXT,
  document_media_id TEXT DEFAULT '', notes_private TEXT DEFAULT '',
  created_at TEXT NOT NULL, decided_at TEXT);
CREATE TABLE IF NOT EXISTS zones(
  id TEXT PRIMARY KEY, state TEXT NOT NULL, city TEXT NOT NULL, lga TEXT DEFAULT '',
  tier TEXT NOT NULL DEFAULT 'listing_only', capacity_note TEXT DEFAULT '', created_at TEXT NOT NULL,
  UNIQUE(state, city, lga));
CREATE TABLE IF NOT EXISTS vehicles(
  id TEXT PRIMARY KEY, ownership_type TEXT NOT NULL, vendor_org_id TEXT REFERENCES organisations(id),
  seller_of_record TEXT NOT NULL DEFAULT '', make TEXT NOT NULL, model TEXT NOT NULL, year INTEGER,
  trim TEXT DEFAULT '', vin TEXT DEFAULT '', engine_no TEXT DEFAULT '', engine_size TEXT DEFAULT '',
  body_type TEXT DEFAULT '', seating INTEGER, drivetrain TEXT DEFAULT '', fuel TEXT DEFAULT '',
  transmission TEXT DEFAULT '', mileage INTEGER, mileage_source TEXT DEFAULT '',
  usage_category TEXT DEFAULT '', origin TEXT DEFAULT '', first_reg_year INTEGER, known_owners TEXT DEFAULT '',
  service_history TEXT DEFAULT '', accident_history TEXT DEFAULT '', repainting TEXT DEFAULT '',
  repairs TEXT DEFAULT '', known_faults TEXT DEFAULT '', spare_key INTEGER DEFAULT 0,
  state TEXT DEFAULT 'Rivers', city TEXT DEFAULT 'Port Harcourt', lga TEXT DEFAULT '',
  inspection_location TEXT DEFAULT '', asking_price_kobo INTEGER NOT NULL,
  negotiable INTEGER DEFAULT 1, min_payout_kobo INTEGER, commission_kobo INTEGER DEFAULT 0,
  description_public TEXT DEFAULT '', features_json TEXT DEFAULT '[]', status TEXT NOT NULL DEFAULT 'draft',
  last_confirmed_at TEXT, created_by TEXT REFERENCES users(id), is_seed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS vehicle_media(
  id TEXT PRIMARY KEY, vehicle_id TEXT REFERENCES vehicles(id), kind TEXT NOT NULL DEFAULT 'photo',
  visibility TEXT NOT NULL DEFAULT 'public', file_path TEXT DEFAULT '', mime TEXT DEFAULT '',
  size_bytes INTEGER DEFAULT 0, sha256 TEXT DEFAULT '', label TEXT DEFAULT '', external_url TEXT DEFAULT '',
  created_by TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS vehicle_status_events(
  id TEXT PRIMARY KEY, vehicle_id TEXT NOT NULL, from_status TEXT DEFAULT '', to_status TEXT NOT NULL,
  actor_id TEXT, note TEXT DEFAULT '', created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS vehicle_price_events(
  id TEXT PRIMARY KEY, vehicle_id TEXT NOT NULL, old_kobo INTEGER, new_kobo INTEGER,
  actor_id TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS inspections(
  id TEXT PRIMARY KEY, vehicle_id TEXT NOT NULL REFERENCES vehicles(id), inspector_id TEXT REFERENCES users(id),
  zone_id TEXT, status TEXT NOT NULL DEFAULT 'assigned', outcome TEXT DEFAULT '',
  odometer INTEGER, checklist_json TEXT DEFAULT '{}', limitations TEXT DEFAULT '',
  diagnostic_notes TEXT DEFAULT '', location_text TEXT DEFAULT '', inspected_at TEXT,
  reviewed_by TEXT, review_status TEXT NOT NULL DEFAULT 'pending', version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS availability_confirmations(
  id TEXT PRIMARY KEY, vehicle_id TEXT NOT NULL, confirmed_by TEXT, result TEXT NOT NULL DEFAULT 'available',
  source TEXT NOT NULL DEFAULT 'vendor_portal', note TEXT DEFAULT '', created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS saved_vehicles(
  user_id TEXT NOT NULL, vehicle_id TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY(user_id, vehicle_id));
CREATE TABLE IF NOT EXISTS deals(
  id TEXT PRIMARY KEY, code TEXT UNIQUE NOT NULL, buyer_id TEXT NOT NULL REFERENCES users(id),
  vehicle_id TEXT NOT NULL REFERENCES vehicles(id), vendor_org_id TEXT, assigned_staff_id TEXT,
  channel TEXT DEFAULT 'web', type TEXT NOT NULL DEFAULT 'enquiry', status TEXT NOT NULL DEFAULT 'new_enquiry',
  priority TEXT DEFAULT 'normal', sla_due TEXT, buyer_note TEXT DEFAULT '',
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS deal_events(
  id TEXT PRIMARY KEY, deal_id TEXT NOT NULL, actor_id TEXT, action TEXT NOT NULL, note TEXT DEFAULT '',
  created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS messages(
  id TEXT PRIMARY KEY, deal_id TEXT NOT NULL, sender_id TEXT, visibility TEXT NOT NULL DEFAULT 'buyer_visible',
  channel TEXT NOT NULL DEFAULT 'in_app', body TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS viewings(
  id TEXT PRIMARY KEY, deal_id TEXT NOT NULL, scheduled_at TEXT NOT NULL, location_text TEXT DEFAULT '',
  location_private TEXT DEFAULT '', assigned_staff_id TEXT, status TEXT NOT NULL DEFAULT 'scheduled',
  attendance TEXT DEFAULT '', feedback TEXT DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS offers(
  id TEXT PRIMARY KEY, deal_id TEXT NOT NULL, author_id TEXT, author_role TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'offer', amount_kobo INTEGER NOT NULL, expiry TEXT,
  conditions TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'open', created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS commercial_agreements(
  id TEXT PRIMARY KEY, deal_id TEXT NOT NULL, vehicle_id TEXT NOT NULL, ownership_type TEXT NOT NULL,
  buyer_price_kobo INTEGER NOT NULL, vendor_payout_kobo INTEGER, company_fee_kobo INTEGER NOT NULL DEFAULT 0,
  direct_kobo INTEGER NOT NULL DEFAULT 0, tax_kobo INTEGER NOT NULL DEFAULT 0, expiry TEXT,
  status TEXT NOT NULL DEFAULT 'locked', version INTEGER NOT NULL DEFAULT 1, created_by TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS payment_intents(
  id TEXT PRIMARY KEY, deal_id TEXT NOT NULL, provider TEXT NOT NULL DEFAULT 'manual_bank_verification',
  provider_ref TEXT DEFAULT '', amount_kobo INTEGER NOT NULL, currency TEXT NOT NULL DEFAULT 'NGN',
  purpose TEXT DEFAULT '', beneficiary_type TEXT NOT NULL DEFAULT 'vendor_via_provider',
  status TEXT NOT NULL DEFAULT 'created', created_by TEXT, confirmed_by TEXT, confirm_ref TEXT DEFAULT '',
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS ledger_entries(
  id TEXT PRIMARY KEY, deal_id TEXT, account TEXT NOT NULL, amount_kobo INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'NGN', memo TEXT DEFAULT '', created_by TEXT, period TEXT DEFAULT '',
  created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS settlements(
  id TEXT PRIMARY KEY, deal_id TEXT NOT NULL, payment_intent_id TEXT, vendor_payable_kobo INTEGER NOT NULL DEFAULT 0,
  company_fee_kobo INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'prepared',
  prepared_by TEXT, approved_by TEXT, provider_ref TEXT DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS support_cases(
  id TEXT PRIMARY KEY, deal_id TEXT, type TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open',
  owner_id TEXT, severity TEXT DEFAULT 'normal', summary TEXT DEFAULT '', evidence_note TEXT DEFAULT '',
  resolution TEXT DEFAULT '', approved_by TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS handover_records(
  id TEXT PRIMARY KEY, deal_id TEXT NOT NULL, checklist_json TEXT DEFAULT '{}',
  odometer INTEGER, signed_buyer INTEGER DEFAULT 0, signed_vendor INTEGER DEFAULT 0,
  completed_at TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS notifications(
  id TEXT PRIMARY KEY, user_id TEXT, channel TEXT NOT NULL DEFAULT 'in_app', title TEXT NOT NULL,
  body TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'queued', created_at TEXT NOT NULL, sent_at TEXT);
CREATE TABLE IF NOT EXISTS partner_allocations(
  id TEXT PRIMARY KEY, period_label TEXT NOT NULL, profit_base_kobo INTEGER NOT NULL,
  rate_bps INTEGER NOT NULL DEFAULT 2000, combined_kobo INTEGER NOT NULL,
  split_json TEXT NOT NULL DEFAULT '{}', status TEXT NOT NULL DEFAULT 'proposed',
  prepared_by TEXT, approved_by TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS audit_events(
  id TEXT PRIMARY KEY, actor_id TEXT, action TEXT NOT NULL, entity_type TEXT NOT NULL DEFAULT '',
  entity_id TEXT DEFAULT '', meta_json TEXT DEFAULT '{}', ip TEXT DEFAULT '', created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_vehicles_status ON vehicles(status);
CREATE INDEX IF NOT EXISTS idx_vehicles_make ON vehicles(make, model);
CREATE INDEX IF NOT EXISTS idx_deals_buyer ON deals(buyer_id);
CREATE INDEX IF NOT EXISTS idx_deals_status ON deals(status);
CREATE INDEX IF NOT EXISTS idx_ledger_deal ON ledger_entries(deal_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_events(created_at);
CREATE INDEX IF NOT EXISTS idx_media_vehicle ON vehicle_media(vehicle_id);
-- Public sales leads (prototype storefront): name+phone enquiries without accounts.
CREATE TABLE IF NOT EXISTS leads(
  id TEXT PRIMARY KEY, ref TEXT UNIQUE NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL,
  email TEXT DEFAULT '', vehicle_id TEXT REFERENCES vehicles(id), type TEXT NOT NULL DEFAULT 'enquiry',
  message TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'new', created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
-- Dealer team memberships (dealer owner can invite staff).
CREATE TABLE IF NOT EXISTS org_members(
  id TEXT PRIMARY KEY, org_id TEXT NOT NULL REFERENCES organisations(id),
  user_id TEXT REFERENCES users(id), email TEXT NOT NULL, role_in_org TEXT NOT NULL DEFAULT 'staff',
  status TEXT NOT NULL DEFAULT 'active', created_at TEXT NOT NULL,
  UNIQUE(org_id, email));
CREATE TABLE IF NOT EXISTS subscribers(
  id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, created_at TEXT NOT NULL);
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
CREATE TABLE IF NOT EXISTS push_subscriptions(
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, endpoint TEXT NOT NULL UNIQUE,
  keys_p256dh TEXT DEFAULT '', keys_auth TEXT DEFAULT '', created_at TEXT NOT NULL);
-- Audit-pass additions: webhook idempotency, bank-change maker-checker, inspection bookings.
CREATE TABLE IF NOT EXISTS webhook_events(
  id TEXT PRIMARY KEY, provider TEXT NOT NULL, event_key TEXT UNIQUE NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS bank_change_requests(
  id TEXT PRIMARY KEY, org_id TEXT NOT NULL, requested_by TEXT, bank_name TEXT DEFAULT '',
  account_last4 TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'pending', decided_by TEXT, decided_at TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS inspection_bookings(
  id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT DEFAULT '', city TEXT DEFAULT '',
  vehicle_text TEXT DEFAULT '', preferred_date TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'new', created_at TEXT NOT NULL);
