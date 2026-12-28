// SQLite store (node:sqlite, Node >=22 stdlib — zero dependencies, $0).
// SQL is SQLite dialect, portable to Cloudflare D1 (same dialect) for the documented
// Phase-2 Worker port. See docs/ARCHITECTURE.md + docs/DEPLOYMENT_GUIDE.md.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_DIR = process.env.DATA_DIR || join(root, 'data');
mkdirSync(DATA_DIR, { recursive: true });
mkdirSync(join(DATA_DIR, 'uploads-private'), { recursive: true });
mkdirSync(join(DATA_DIR, 'uploads-public'), { recursive: true });

const dbPath = process.env.DB_PATH || join(DATA_DIR, 'marketplace.db');
export const db = new DatabaseSync(dbPath);
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;`);

for (const f of readdirSync(join(root, 'migrations')).filter((f) => f.endsWith('.sql')).sort())
  db.exec(readFileSync(join(root, 'migrations', f), 'utf8'));

// Idempotent column additions (SQLite has no ADD COLUMN IF NOT EXISTS; migrations re-run every boot).
const extraCols = {
  vendor_profiles: { plan: "TEXT DEFAULT 'launch'", plan_expires_at: 'TEXT', auto_renew: 'INTEGER DEFAULT 0', gateway_subscription_code: "TEXT DEFAULT ''", next_billing_at: 'TEXT' },
  plan_purchases: { auto_renew: 'INTEGER DEFAULT 0', gateway_plan_code: "TEXT DEFAULT ''" },
  vehicles: { featured: 'INTEGER DEFAULT 0' },
  users: { phone_verified: 'INTEGER DEFAULT 0' },
  verifications: { nin_hash: "TEXT DEFAULT ''", nin_last4: "TEXT DEFAULT ''" },
  leads: { user_id: 'TEXT' },
  deals: { delivery_status: "TEXT DEFAULT 'not_started'", delivery_note: "TEXT DEFAULT ''" },
};
for (const [table, cols] of Object.entries(extraCols)) {
  const have = new Set(db.prepare(`PRAGMA table_info(${table})`).all().map((r) => r.name));
  for (const [col, def] of Object.entries(cols)) if (!have.has(col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
}

export const q = (sql, ...p) => db.prepare(sql).get(...p);
export const qa = (sql, ...p) => db.prepare(sql).all(...p);
export const run = (sql, ...p) => db.prepare(sql).run(...p);
export const usedb = () => existsSync(dbPath);
export const uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
export const nowISO = () => new Date().toISOString();
export function audit(actorId, action, entityType, entityId, meta = {}, ip = '') {
  try { run(`INSERT INTO audit_events(id,actor_id,action,entity_type,entity_id,meta_json,ip,created_at)
             VALUES(?,?,?,?,?,?,?,?)`, uid('a_'), actorId || null, action, entityType, entityId || '', JSON.stringify(meta), ip, nowISO()); } catch {}
}
