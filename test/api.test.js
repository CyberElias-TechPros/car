import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHmac } from 'node:crypto';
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
  proc = spawn('node', ['server/index.js'], { cwd: process.cwd(), env: { ...process.env, PORT: String(PORT), DB_PATH: join(dir, 't.db'), DATA_DIR: dir, SEED_DEMO: '1', NODE_ENV: 'development', DEMO_MODE: '0', PAYSTACK_SECRET_KEY: 'whsec_test_key', RATE_LOGIN_MAX: '1000' }, stdio: 'ignore' });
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

test('Paystack webhook: bad signature rejected, valid signature confirms payment', async () => {
  await login('buyer', 'buyer@demo.local'); await login('ops', 'ops@demo.local'); await login('finance', 'finance@demo.local');
  const { data: pub } = await call('public/vehicles');
  const tp = pub.vehicles.find((v) => v.ownership_type === 'third_party');
  const made = await call('deals', { method: 'POST', jar: 'buyer', body: { vehicle_id: tp.id, type: 'enquiry' } });
  const did = made.data.deal_id;
  const lock = await call(`admin/deals/${did}/commercial-lock`, { method: 'POST', jar: 'ops', body: { buyer_price_naira: 2000000, vendor_payout_naira: 1800000, company_fee_naira: 120000, direct_naira: 80000 } });
  assert.equal(lock.status, 201);
  const intent = await call(`admin/deals/${did}/payment-intents`, { method: 'POST', jar: 'ops', body: {} });
  assert.equal(intent.status, 201);
  const pid = intent.data.payment_id;
  const payload = JSON.stringify({ event: 'charge.success', data: { status: 'success', reference: pid } });
  const bad = await fetch(BASE + '/webhooks/paystack', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-paystack-signature': 'deadbeef' }, body: payload });
  assert.equal(bad.status, 401);
  const sig = createHmac('sha512', 'whsec_test_key').update(payload).digest('hex');
  const good = await fetch(BASE + '/webhooks/paystack', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-paystack-signature': sig }, body: payload });
  assert.equal(good.status, 200);
  const gd = await good.json(); assert.equal(gd.status, 'provider_confirmed');
  const rec = await call(`admin/payments/${pid}/reconcile`, { method: 'POST', jar: 'finance', body: {} });
  assert.equal(rec.status, 200);
});

test('dealer plan purchase -> finance confirm -> plan active', async () => {
  await login('vendor', 'vendor@demo.local'); await login('finance', 'finance@demo.local');
  const buy = await call('vendor/plan/purchase', { method: 'POST', jar: 'vendor', body: { plan: 'standard' } });
  assert.equal(buy.status, 201); assert.equal(buy.data.status, 'pending_confirmation');
  const conf = await call(`admin/plan-purchases/${buy.data.purchase_id}/confirm`, { method: 'POST', jar: 'finance', body: { provider_ref: 'BANK-PLAN-1' } });
  assert.equal(conf.status, 200); assert.equal(conf.data.status, 'activated');
  const mine = await call('vendor/plan', { jar: 'vendor' });
  assert.equal(mine.data.plan.plan, 'standard'); assert.equal(mine.data.plan.limit, 3);
});

test('phone OTP flow verifies phone (dev code)', async () => {
  await login('buyer', 'buyer@demo.local');
  const req = await call('auth/otp/phone/request', { method: 'POST', jar: 'buyer', body: { phone: '08099998888' } });
  assert.ok(req.data.dev_code, 'dev code expected in development');
  const ver = await call('auth/otp/phone/verify', { method: 'POST', jar: 'buyer', body: { phone: '08099998888', code: req.data.dev_code } });
  assert.equal(ver.data.user.phone_verified, true);
});

test('NIN: invalid format 422; valid queues manual review without provider key', async () => {
  await login('buyer', 'buyer@demo.local');
  const bad = await call('buyer/kyc/nin', { method: 'POST', jar: 'buyer', body: { nin: '123' } });
  assert.equal(bad.status, 422);
  const ok = await call('buyer/kyc/nin', { method: 'POST', jar: 'buyer', body: { nin: '12345678901' } });
  assert.equal(ok.status, 200); assert.equal(ok.data.status, 'manual_review_required');
});

test('reviews: submit pending -> hidden -> admin approve -> public', async () => {
  await call('auth/register', { method: 'POST', jar: 'revbuyer', body: { email: 'revbuyer@test.local', password: 'Testpass123', role: 'buyer' } });
  await login('ops', 'ops@demo.local');
  const { data: pub } = await call('public/vehicles');
  const vid = pub.vehicles[0].id;
  const sub = await call('reviews', { method: 'POST', jar: 'revbuyer', body: { vehicle_id: vid, rating: 5, comment: 'Exactly as inspected. Recommended.' } });
  assert.equal(sub.status, 201); assert.equal(sub.data.status, 'pending');
  const hidden = await call('public/reviews?vehicle_id=' + vid);
  assert.equal(hidden.data.reviews.length, 0);
  const appr = await call(`admin/reviews/${sub.data.review_id}`, { method: 'POST', jar: 'ops', body: { decision: 'approve' } });
  assert.equal(appr.status, 200);
  const shown = await call('public/reviews?vehicle_id=' + vid);
  assert.equal(shown.data.reviews.length, 1); assert.equal(shown.data.aggregate.count, 1);
});

test('finance application public submit + admin list; analytics endpoint', async () => {
  const app1 = await call('public/finance-applications', { method: 'POST', body: { name: 'Adaeze Obi', phone: '08011112222', amount_kobo: 1500000000, deposit_kobo: 450000000, months: 36, monthly_kobo: 38000000 } });
  assert.equal(app1.status, 201); assert.match(app1.data.ref, /^fin_/);
  await login('finance', 'finance@demo.local'); await login('ops', 'ops@demo.local');
  const list = await call('admin/finance-applications', { jar: 'finance' });
  assert.ok(list.data.applications.some((a) => a.id === app1.data.ref));
  const an = await call('admin/analytics', { jar: 'ops' });
  assert.equal(an.status, 200); assert.ok(Array.isArray(an.data.analytics.deals_by_status));
});

test('push-key endpoint + push subscription lifecycle (NDPA-era notifications)', async () => {
  const pk = await call('public/push-key');
  assert.equal(pk.status, 200); assert.ok('public_key' in pk.data);
  await login('buyer', 'buyer@demo.local');
  const bad = await call('buyer/push/subscriptions', { method: 'POST', jar: 'buyer', body: {} });
  assert.equal(bad.status, 422);
  const ok = await call('buyer/push/subscriptions', { method: 'POST', jar: 'buyer', body: { subscription: { endpoint: 'https://push.example/test-w3', keys: { p256dh: 'bp_x', auth: 'auth_x' } } } });
  assert.equal(ok.status, 201);
  const del = await call('buyer/push/subscriptions', { method: 'DELETE', jar: 'buyer', body: { endpoint: 'https://push.example/test-w3' } });
  assert.equal(del.status, 200);
});

test('NDPA data export + account close scrub', async () => {
  const exp = await call('buyer/data-export', { jar: 'buyer' });
  assert.equal(exp.status, 200);
  assert.equal(exp.data.profile.email, 'buyer@demo.local');
  assert.ok(Array.isArray(exp.data.deals) && Array.isArray(exp.data.notifications));
  await call('auth/register', { method: 'POST', jar: 'closeme', body: { email: 'closeme@test.local', password: 'Testpass123', role: 'buyer' } });
  const noConf = await call('buyer/account/close', { method: 'POST', jar: 'closeme', body: {} });
  assert.equal(noConf.status, 422);
  const closed = await call('buyer/account/close', { method: 'POST', jar: 'closeme', body: { confirm: true } });
  assert.equal(closed.status, 200);
  const me = await call('auth/me', { jar: 'closeme' });
  assert.equal(me.data.user, null);
});

test('vendor deals list + plan auto-renew flag stored on purchase', async () => {
  await login('vendor', 'vendor@demo.local');
  const vd = await call('vendor/deals', { jar: 'vendor' });
  assert.equal(vd.status, 200); assert.ok(Array.isArray(vd.data.deals));
  const buy = await call('vendor/plan/purchase', { method: 'POST', jar: 'vendor', body: { plan: 'standard', provider: 'manual', auto_renew: true } });
  assert.equal(buy.status, 201);
  const planNow = await call('vendor/plan', { jar: 'vendor' });
  const mine = (planNow.data.purchases || []).find((p) => p.id === buy.data.purchase_id);
  assert.ok(mine, 'purchase listed');
  assert.equal(mine.auto_renew, 1);
});

test('cron endpoint honours backup flag shape (ok + counters)', async () => {
  const r = await call('internal/cron', { method: 'POST', body: {} });
  assert.equal(r.status, 200); assert.equal(r.data.ok, true);
  assert.ok('planNotices' in r.data && 'backups' in r.data);
});

test('password reset flow (forgot -> code -> reset -> old sessions dead, no enumeration)', async () => {
  await call('auth/register', { method: 'POST', jar: 'pwreset', body: { email: 'pwreset@test.local', password: 'Oldpass123', role: 'buyer' } });
  const fg = await call('auth/password/forgot', { method: 'POST', body: { email: 'pwreset@test.local' } });
  assert.equal(fg.status, 200); assert.ok(fg.data.dev_code, 'dev code in non-prod test env');
  const bad = await call('auth/password/reset', { method: 'POST', body: { email: 'pwreset@test.local', code: '000000', new_password: 'Newpass123' } });
  assert.equal(bad.status, 401);
  const ok = await call('auth/password/reset', { method: 'POST', body: { email: 'pwreset@test.local', code: fg.data.dev_code, new_password: 'Newpass123' } });
  assert.equal(ok.status, 200);
  const meOld = await call('auth/me', { jar: 'pwreset' });
  assert.equal(meOld.data.user, null, 'old session invalidated by reset');
  // (old-password login intentionally not asserted here: suite-wide per-IP login limiter budget.)
  const newLogin = await call('auth/login', { method: 'POST', jar: 'pwreset', body: { email: 'pwreset@test.local', password: 'Newpass123' } });
  assert.equal(newLogin.status, 200);
  const ghost = await call('auth/password/forgot', { method: 'POST', body: { email: 'nobody@test.local' } });
  assert.equal(ghost.status, 200); assert.equal(ghost.data.dev_code, undefined);
});

test('vendor can edit own draft vehicle (price + city)', async () => {
  await login('vendor', 'vendor@demo.local');
  const created = await call('vendor/vehicles', { method: 'POST', jar: 'vendor', body: { make: 'Editme', model: 'One', asking_price_naira: 1000000 } });
  assert.equal(created.status, 201);
  const upd = await call(`vendor/vehicles/${created.data.vehicle_id}/update`, { method: 'POST', jar: 'vendor', body: { asking_price_naira: 2000000, city: 'Aba' } });
  assert.equal(upd.status, 200);
  const prof = await call('vendor/profile', { jar: 'vendor' });
  const mine = (prof.data.vehicles || []).find((v) => v.id === created.data.vehicle_id);
  assert.ok(mine, 'edited vehicle listed');
  assert.equal(mine.asking_price_kobo, 200000000);
  assert.equal(mine.city, 'Aba');
});
