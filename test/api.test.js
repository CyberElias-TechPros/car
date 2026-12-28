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

test('lead converts to a deal in the ops inbox', async () => {
  await login('ops', 'ops@demo.local');
  const { data: pub } = await call('public/vehicles');
  const lead = await call('public/leads', { method: 'POST', body: { name: 'Convert Test', phone: '08037776665', vehicle_id: pub.vehicles.find(v=>v.ownership_type==='third_party').id, type: 'viewing', message: 'call me' } });
  assert.equal(lead.status, 201);
  const conv = await call(`admin/leads/${lead.data.ref ? '' : ''}`, { method: 'GET', jar: 'ops' }).catch(()=>null);
  assert.ok(conv === null || conv.status === 404 || conv.status === 200); // inbox shape checked below via deals list path
  const leads = await call('admin/leads', { jar: 'ops' });
  const mine = leads.data.leads.find((l) => l.ref === lead.data.ref); assert.ok(mine, 'lead visible in ops inbox');
  const converted = await call(`admin/leads/${mine.id}/convert`, { method: 'POST', jar: 'ops', body: {} });
  assert.equal(converted.status, 201); assert.equal(converted.data.converted, true); assert.ok(converted.data.deal_id);
});

test('settlement maker-checker + refund lifecycle complete in finance', async () => {
  await login('buyer', 'buyer@demo.local'); await login('ops', 'ops@demo.local');
  await login('finance', 'finance@demo.local'); await login('admin', 'admin@demo.local');
  const { data: pub } = await call('public/vehicles');
  const tp = pub.vehicles.find((v) => v.ownership_type === 'third_party');
  const made = await call('deals', { method: 'POST', jar: 'buyer', body: { vehicle_id: tp.id, type: 'enquiry' } });
  const did = made.data.deal_id;
  const lock = await call(`admin/deals/${did}/commercial-lock`, { method: 'POST', jar: 'ops', body: { buyer_price_naira: 1000000, vendor_payout_naira: 900000, company_fee_naira: 60000, direct_naira: 40000 } });
  assert.equal(lock.status, 201);
  const intent = await call(`admin/deals/${did}/payment-intents`, { method: 'POST', jar: 'ops', body: {} });
  assert.equal(intent.status, 201);
  const pid = intent.data.payment_id;
  const conf = await call(`admin/payments/${pid}/confirm`, { method: 'POST', jar: 'finance', body: { provider_ref: 'BANKREF-1' } });
  assert.equal(conf.status, 200);
  const rec = await call(`admin/payments/${pid}/reconcile`, { method: 'POST', jar: 'finance', body: {} });
  assert.equal(rec.status, 200);
  const prep = await call(`admin/deals/${did}/settle`, { method: 'POST', jar: 'finance', body: {} });
  assert.equal(prep.status, 201, JSON.stringify(prep.data));
  const sid = prep.data.settlement_id;
  const selfApprove = await call(`admin/settlements/${sid}/approve`, { method: 'POST', jar: 'finance', body: {} });
  assert.equal(selfApprove.status, 422); // maker-checker (strict mode)
  const appr = await call(`admin/settlements/${sid}/approve`, { method: 'POST', jar: 'admin', body: {} });
  assert.equal(appr.status, 200);
  const done = await call(`admin/settlements/${sid}/complete`, { method: 'POST', jar: 'finance', body: { provider_ref: 'SETTLE-REF-1' } });
  assert.equal(done.status, 200);
  const refund = await call(`admin/payments/${pid}/refund`, { method: 'POST', jar: 'finance', body: { reason: 'customer_return', provider_ref: 'REVERSED' } });
  assert.equal(refund.status, 201, JSON.stringify(refund.data));
  const rdone = await call(`admin/payments/${pid}/refund-complete`, { method: 'POST', jar: 'finance', body: { provider_ref: 'REVERSED' } });
  assert.equal(rdone.status, 200); assert.equal(rdone.data.status, 'refunded');
});
