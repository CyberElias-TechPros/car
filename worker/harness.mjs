// Local verification harness for the Cloudflare Worker port.
// Runs worker/index.js against a Fake D1 (node:sqlite) + Fake R2 (Map) — no Cloudflare account needed.
// Usage: node worker/harness.mjs   (exits non-zero on failure)
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = mkdtempSync(join(tmpdir(), 'delgra-worker-'));
const dbPath = join(tmp, 't.db');
process.env.DB_PATH = dbPath; process.env.DATA_DIR = tmp; process.env.DEMO_MODE = '1';

// 1) Seed a real DB through the Node seed (same data the Node server ships).
const { seedIfEmpty } = await import('../server/seed.js');
seedIfEmpty();

// 2) Fake D1 over node:sqlite (prepare/bind/first/all/run, promise-based like real D1).
const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode=WAL;');
class Stmt {
  constructor(db, sql, params = []) { this.db = db; this.sql = sql; this.params = params; }
  bind(...p) { return new Stmt(this.db, this.sql, p); }
  async first() { return this.db.prepare(this.sql).get(...this.params) ?? null; }
  async all() { return { results: this.db.prepare(this.sql).all(...this.params) }; }
  async run() { const r = this.db.prepare(this.sql).run(...this.params); return { meta: { changes: Number(r.changes) } }; }
}
class FakeD1 { constructor(db) { this.db = db; } prepare(sql) { return new Stmt(this.db, sql); } }
class FakeR2 {
  constructor() { this.m = new Map(); }
  async put(k, v) { this.m.set(k, v); }
  async get(k) {
    const v = this.m.get(k); if (v === undefined) return null;
    const buf = Buffer.isBuffer(v) ? v : Buffer.from(String(v));
    return { arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) };
  }
}
class FakeASSETS {
  constructor(map) { this.map = map; }
  async fetch(req) { const b = this.map[new URL(req.url).pathname]; return b ? new Response(b) : new Response('nf', { status: 404 }); }
}
const env = { DB: new FakeD1(db), FILES: new FakeR2(), BACKUPS: new FakeR2(),
  ASSETS: new FakeASSETS({ '/index.html': 'SPA_HOME', '/cars/index.html': 'CARS_PAGE', '/vehicle/v1/index.html': 'VEHICLE_PAGE' }) };

// 3) Import the generated Worker and exercise real routes.
const worker = (await import('./index.js')).default;
let pass = 0, fail = 0;
const check = (name, cond, extra = '') => { if (cond) { pass++; console.log('ok -', name); } else { fail++; console.log('FAIL -', name, extra); } };
async function call(path, { method = 'GET', body, cookie } = {}) {
  const r = await worker.fetch(new Request('https://worker.test' + path, {
    method, headers: { 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  }), env, {});
  const data = await r.json().catch(() => ({}));
  return { status: r.status, data, headers: r.headers };
}
const cookieOf = (r) => (r.headers.get('set-cookie') || '').split(';')[0];

let r = await call('/api/v1/health');
check('health 200 + ok', r.status === 200 && r.data.ok === true, JSON.stringify(r.data));
r = await call('/api/v1/public/meta');
check('public/meta cars_in_stock=10', r.status === 200 && r.data.stats?.cars_in_stock === 10, JSON.stringify(r.data.stats));
r = await call('/api/v1/public/vehicles');
check('public/vehicles=10', r.status === 200 && r.data.vehicles?.length === 10, String(r.data.vehicles?.length));
r = await call('/api/v1/public/push-key');
check('push-key endpoint', r.status === 200 && 'public_key' in r.data, JSON.stringify(r.data));

r = await call('/api/v1/auth/login', { method: 'POST', body: { email: 'vendor@demo.local', password: 'Demo1234!' } });
const vendorCookie = cookieOf(r);
check('vendor login sets cookie', r.status === 200 && vendorCookie.startsWith('mm_session='), r.status + ' ' + JSON.stringify(r.data).slice(0, 120));
r = await call('/api/v1/vendor/plan', { cookie: vendorCookie });
check('vendor plan = premium (seed)', r.status === 200 && r.data.plan?.plan === 'premium', JSON.stringify(r.data.plan));
r = await call('/api/v1/vendor/deals', { cookie: vendorCookie });
check('vendor/deals returns array', r.status === 200 && Array.isArray(r.data.deals), JSON.stringify(r.data).slice(0, 120));

r = await call('/api/v1/auth/login', { method: 'POST', body: { email: 'buyer@demo.local', password: 'Demo1234!' } });
const buyerCookie = cookieOf(r);
r = await call('/api/v1/buyer/push/subscriptions', { method: 'POST', cookie: buyerCookie, body: { subscription: { endpoint: 'https://push.example/abc', keys: { p256dh: 'x', auth: 'y' } } } });
check('push subscription stored', r.status === 201, r.status + ' ' + JSON.stringify(r.data));
r = await call('/api/v1/buyer/push/subscriptions', { method: 'POST', cookie: buyerCookie, body: {} });
check('push subscription invalid -> 422', r.status === 422, String(r.status));
r = await call('/api/v1/buyer/data-export', { cookie: buyerCookie });
check('buyer data-export', r.status === 200 && r.data.profile?.email === 'buyer@demo.local' && Array.isArray(r.data.deals), JSON.stringify(r.data).slice(0, 160));
r = await call('/api/v1/buyer/data-export');
check('data-export unauth -> 401', r.status === 401, String(r.status));

r = await call('/api/v1/internal/cron', { method: 'POST', body: { backup: true } });
check('cron ok + backup=1', r.status === 200 && r.data.ok === true && r.data.backups === 1, JSON.stringify(r.data));
check('R2 backup dump written', [...env.BACKUPS.m.keys()].some((k) => k.startsWith('backups/')), [...env.BACKUPS.m.keys()].join(','));

{ const rr = await worker.fetch(new Request('https://worker.test/vehicle/v1'), env, {}); check('ASSETS /vehicle/v1 -> VEHICLE_PAGE', rr.status === 200 && (await rr.text()) === 'VEHICLE_PAGE'); }
{ const rr = await worker.fetch(new Request('https://worker.test/cars'), env, {}); check('ASSETS /cars -> CARS_PAGE', rr.status === 200 && (await rr.text()) === 'CARS_PAGE'); }
{ const rr = await worker.fetch(new Request('https://worker.test/some/spa/route'), env, {}); check('unknown path -> SPA fallback', rr.status === 200 && (await rr.text()) === 'SPA_HOME'); }
{ const rr = await worker.fetch(new Request('https://worker.test/'), { DB: env.DB, FILES: env.FILES, BACKUPS: env.BACKUPS }, {}); check('non-API without ASSETS -> 404', rr.status === 404, String(rr.status)); }

console.log(`\nworker harness: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
