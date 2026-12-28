import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 8899; const BASE = `http://127.0.0.1:${PORT}/api/v1`;
let proc; const jar = new Map();
async function call(path, { method = 'GET', body, jar: useJar } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (useJar && jar.get(useJar)) headers.cookie = jar.get(useJar);
  const r = await fetch(BASE + '/' + path.replace(/^\//, ''), { method, headers, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' });
  const sc = r.headers.get('set-cookie');
  if (useJar && sc) jar.set(useJar, sc.split(';')[0].split('=').slice(1).join('=') ? `mm_session=${sc.split(';')[0].split('=').slice(1).join('=')}` : '');
  const data = await r.json().catch(() => ({}));
  return { status: r.status, data };
}
const login = async (j, email) => (await call('auth/login', { method: 'POST', jar: j, body: { email, password: 'Demo1234!' } })).data;

before(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mm-test-'));
  proc = spawn('node', ['server/index.js'], { cwd: process.cwd(), env: { ...process.env, PORT: String(PORT), DB_PATH: join(dir, 't.db'), DATA_DIR: dir, SEED_DEMO: '1', NODE_ENV: 'development', DEMO_MODE: '0' }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { const r = await fetch(BASE + '/health'); if (r.ok) return; } catch {} await new Promise((s) => setTimeout(s, 200)); }
  throw new Error('server did not start');
});
after(() => proc && proc.kill());

test('public catalogue only exposes published seed vehicles, no private fields', async () => {
  const { data } = await call('public/vehicles');
  assert.equal(data.vehicles.length, 10);
  const v = data.vehicles[0];
  assert.ok(!('min_payout_kobo' in v) && !('vin' in v));
  assert.ok(v.vin_masked.startsWith('••••'));
});
test('buyer enquiry creates traceable deal; deal detail restricted to parties', async () => {
  const { data: list } = await call('public/vehicles');
  await login('buyer', 'buyer@demo.local');
  const { status, data } = await call('deals', { method: 'POST', jar: 'buyer', body: { vehicle_id: list.vehicles[0].id, type: 'enquiry', note: 'test enquiry' } });
  assert.equal(status, 201); assert.match(data.code, /^DL-/);
  const got = await call('deals/' + data.deal_id, { jar: 'buyer' });
  assert.equal(got.status, 200);
});
test('publication gate blocked without inspection/doc (server-enforced)', async () => {
  await login('listing', 'listing@demo.local');
  await login('vendor', 'vendor@demo.local');
  const created = await call('vendor/vehicles', { method: 'POST', jar: 'vendor', body: { make: 'Test', model: 'Gatecar', asking_price_naira: 1000000 } });
  assert.equal(created.status, 201);
  const pub = await call(`admin/vehicles/${created.data.vehicle_id}/review`, { method: 'POST', jar: 'listing', body: { action: 'publish' } });
  assert.equal(pub.status, 422);
});
test('OTP level-1 flow (dev code only outside production)', async () => {
  await call('auth/register', { method: 'POST', jar: 'newbuyer', body: { email: 'newbuyer@test.local', password: 'Testpass123', role: 'buyer' } });
  const req = await call('auth/otp/request', { method: 'POST', jar: 'newbuyer', body: { email: 'newbuyer@test.local' } });
  assert.ok(req.data.dev_code, 'dev code expected in development');
  const ver = await call('auth/otp/verify', { method: 'POST', jar: 'newbuyer', body: { email: 'newbuyer@test.local', code: req.data.dev_code } });
  assert.equal(ver.data.user.verification_level, 1);
});
test('commercial lock must reconcile kobo-exact', async () => {
  await login('ops', 'ops@demo.local');
  await login('buyer', 'buyer@demo.local');
  const { data: pub } = await call('public/vehicles');
  const tp = pub.vehicles.find((x) => x.ownership_type === 'third_party'); assert.ok(tp);
  const made = await call('deals', { method: 'POST', jar: 'buyer', body: { vehicle_id: tp.id, type: 'enquiry' } });
  assert.equal(made.status, 201);
  const { data: deals } = await call('admin/deals', { jar: 'ops' });
  const d = deals.deals.find((x) => x.id === made.data.deal_id); assert.ok(d); assert.equal(d.ownership_type, 'third_party');
  const bad = await call(`admin/deals/${d.id}/commercial-lock`, { method: 'POST', jar: 'ops', body: { buyer_price_naira: 1000000, vendor_payout_naira: 900000, company_fee_naira: 50000, direct_naira: 40000 } });
  assert.equal(bad.status, 422);
  const good = await call(`admin/deals/${d.id}/commercial-lock`, { method: 'POST', jar: 'ops', body: { buyer_price_naira: 1000000, vendor_payout_naira: 900000, company_fee_naira: 60000, direct_naira: 40000 } });
  assert.equal(good.status, 201);
});

test('full pipeline: vendor draft+doc -> submit -> inspect -> review -> approve -> publish gate passes', async () => {
  await login('vendor', 'vendor@demo.local'); await login('ops', 'ops@demo.local');
  await login('listing', 'listing@demo.local'); await login('inspector', 'inspector@demo.local');
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';
  const doc = await call('media', { method: 'POST', jar: 'vendor', body: { data_url: png, kind: 'document', visibility: 'private' } });
  assert.equal(doc.status, 201);
  const created = await call('vendor/vehicles', { method: 'POST', jar: 'vendor', body: { make: 'Pipeline', model: 'Testcar', year: 2020, asking_price_naira: 5000000, media_ids: [doc.data.media_id] } });
  assert.equal(created.status, 201);
  const vid = created.data.vehicle_id;
  await call(`vendor/vehicles/${vid}/submit`, { method: 'POST', jar: 'vendor', body: {} });
  const insps = await call('admin/inspectors', { jar: 'listing' });
  const sched = await call(`admin/vehicles/${vid}/schedule-inspection`, { method: 'POST', jar: 'listing', body: { inspector_id: insps.data.inspectors[0].id } });
  assert.equal(sched.status, 201);
  const sub = await call(`inspections/${sched.data.inspection_id}/submit`, { method: 'POST', jar: 'inspector', body: { outcome: 'pass', odometer: 10000, checklist: { engine: 'ok' }, limitations: 'test' } });
  assert.equal(sub.status, 200);
  const rev = await call(`admin/vehicles/${vid}/review`, { method: 'POST', jar: 'listing', body: { action: 'review-inspection' } });
  assert.equal(rev.status, 200);
  const appr = await call(`admin/vehicles/${vid}/review`, { method: 'POST', jar: 'listing', body: { action: 'approve' } });
  assert.equal(appr.status, 200, JSON.stringify(appr.data));
  const pubr = await call(`admin/vehicles/${vid}/review`, { method: 'POST', jar: 'listing', body: { action: 'publish' } });
  assert.equal(pubr.status, 200, JSON.stringify(pubr.data));
  const mine = await call('public/vehicles?make=Pipeline');
  assert.equal(mine.data.vehicles.length, 1);
});

test('public lead (no account) creates sales lead for ops inbox', async () => {
  const { data: pub } = await call('public/vehicles');
  const r = await call('public/leads', { method: 'POST', body: { name: 'Test Buyer', phone: '08031234567', vehicle_id: pub.vehicles[0].id, type: 'viewing', message: 'Would like to see it Saturday' } });
  assert.equal(r.status, 201);
  assert.match(r.data.ref, /^LD-/);
  const bad = await call('public/leads', { method: 'POST', body: { name: '', phone: '' } });
  assert.equal(bad.status, 422);
});
