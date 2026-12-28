// Delgra Autos — Cloudflare Worker port (GENERATED from server/index.js by scripts/gen-worker.py — do not edit by hand).
// Same routes/business rules as the Node server; storage: D1 (SQLite) + R2 (uploads/backups).
// Frontend: served from the ASSETS binding (web/dist). Cron: scheduled() -> internal/cron route.
import * as D from './domain.js';
import { hashPassword, verifyPassword, randomToken, hashToken, totpSecret, verifyTotp, otpauthUrl, encryptSecret } from './security.js';
import { sendEmail, sendSms, sendWhatsApp, initializePayment, verifyPaystackWebhook, verifyFlutterwaveWebhook, verifyNIN, refundPayment, createGatewayPlan, sendWebPush, sha256 } from './providers.js';

let __env = null;
const bind = (p) => p.map((v) => (v === undefined ? null : v));
async function q(sql, ...p) { const r = await __env.DB.prepare(sql).bind(...bind(p)).first(); return r ?? undefined; }
async function qa(sql, ...p) { const r = await __env.DB.prepare(sql).bind(...bind(p)).all(); return r.results || []; }
async function run(sql, ...p) { const r = await __env.DB.prepare(sql).bind(...bind(p)).run(); return { changes: r.meta?.changes ?? 0 }; }
const uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
const nowISO = () => new Date().toISOString();
async function audit(actorId, action, entityType, entityId, meta = {}, ip = '') {
  try { await run(`INSERT INTO audit_events(id,actor_id,action,entity_type,entity_id,meta_json,ip,created_at) VALUES(?,?,?,?,?,?,?,?)`, uid('a_'), actorId || null, action, entityType, entityId || '', JSON.stringify(meta), ip, nowISO()); } catch {}
}
async function getFile(key) { if (!__env?.FILES) return null; const o = await __env.FILES.get(key); return o ? Buffer.from(await o.arrayBuffer()) : null; }
async function putFile(key, buf) { if (__env?.FILES) await __env.FILES.put(key, buf); }
async function runBackup() {
  const bucket = __env?.BACKUPS || __env?.FILES;
  if (!bucket) { console.log('backup: no R2 bucket bound — skipped'); return null; }
  const tables = (await qa(`SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'`)).map((r) => r.name);
  const dump = { at: nowISO(), tables: {} };
  for (const t of tables) { try { dump.tables[t] = await qa('SELECT * FROM "' + t + '"'); } catch {} }
  const key = 'backups/' + nowISO().replace(/[:.]/g, '-') + '.json';
  await bucket.put(key, JSON.stringify(dump));
  return key;
}
function fakeRes() {
  return { status: 200, headers: {}, body: '',
    writeHead(code, h) { this.status = code; if (h) Object.assign(this.headers, h); return this; },
    setHeader(k, v) { this.headers[k] = v; },
    end(b) { this.body = b ?? ''; } };
}

const ROOT = '';
const IS_PROD = process.env.NODE_ENV === 'production';
const COOKIE = 'mm_session';
// PROTOTYPE/DEMO MODE (bid sample): verification + freshness + publication gates are
// relaxed so the sales journey is frictionless. Strict behaviour = DEMO_MODE=0 (tests run strict).
// Restore DEMO_MODE=0 before any real public/commercial deployment. See docs/PROTOTYPE_NOTES.md.
export const DEMO_MODE = process.env.DEMO_MODE !== '0';
const DEMO_BLOCKED = IS_PROD && DEMO_MODE && process.env.ALLOW_DEMO_IN_PROD !== '1';
if (DEMO_BLOCKED) console.error('[fatal] DEMO_MODE is ON in production — API requests will be refused (health stays readable). Set DEMO_MODE=0 for strict gates, or ALLOW_DEMO_IN_PROD=1 to override consciously.');
let __lastDigest = '';
const __pubCache = new Map(); // public GET response cache (30s, cookie-bypass, cleared on mutation)


// ---------- helpers ----------
const json = (res, code, obj) => { const b = JSON.stringify(obj); const __cc = res.__pubKey && code === 200 ? 'public, max-age=30' : 'no-store'; if (res.__pubKey && code === 200) { try { __pubCache.set(res.__pubKey, { body: b, exp: Date.now() + 30000 }); } catch {} } res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': __cc, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' }); res.end(b); };
const err = (res, code, msg, extra = {}) => json(res, code, { error: msg, ...extra });
async function body(req) {
  const raw = req.rawBody || '';
  if (raw.length > 6 * 1024 * 1024) throw new Error('body_too_large_max_6MB — compress images client-side');
  return raw ? JSON.parse(raw) : {};
}
function cookies(req) { const o = {}; (req.headers.cookie || '').split(';').forEach((p) => { const [k, v] = p.trim().split('='); if (k) o[k] = v; }); return o; }
async function currentUser(req) {
  const t = cookies(req)[COOKIE]; if (!t) return null;
  const s = await q(`SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?`, hashToken(t), nowISO());
  return s || null;
}
async function setSession(res, userId) {
  const t = randomToken(); const exp = new Date(Date.now() + 7 * 86400000).toISOString();
  await run(`INSERT INTO sessions(id,user_id,token_hash,expires_at,created_at) VALUES(?,?,?,?,?)`, uid('s_'), userId, hashToken(t), exp, nowISO());
  res.setHeader('Set-Cookie', `${COOKIE}=${t}; HttpOnly; Path=/; Max-Age=${7 * 86400}; SameSite=Lax${IS_PROD ? '; Secure' : ''}`);
}
async function needUser(req, res, roles) {
  const u = await currentUser(req);
  if (!u) { err(res, 401, 'Sign in required'); return null; }
  if (roles && !roles.includes(u.role)) { err(res, 403, `Role ${u.role} cannot do this (needs ${roles.join('|')})`); return null; }
  // Sliding renewal: extend a session that is within 2 days of expiry (once per token per boot is enough).
  try { const tk = cookies(req)[COOKIE]; if (tk) { const th = hashToken(tk); const s = await q(`SELECT expires_at FROM sessions WHERE token_hash=?`, th); if (s && new Date(s.expires_at) - Date.now() < 2 * 86400000) { const exp = new Date(Date.now() + 7 * 86400000).toISOString(); await run(`UPDATE sessions SET expires_at=? WHERE token_hash=?`, exp, th); res.setHeader('Set-Cookie', `${COOKIE}=${tk}; HttpOnly; Path=/; Max-Age=${7 * 86400}; SameSite=Lax${IS_PROD ? '; Secure' : ''}`); } } } catch {}
  return u;
}
const pub = (u) => u && ({ id: u.id, email: u.email, phone: u.phone, role: u.role, display_name: u.display_name, email_verified: !!u.email_verified, verification_level: u.verification_level, phone_verified: !!u.phone_verified, totp_enabled: !!u.totp_enabled });
const nairaToKobo = (v) => { const s = String(v ?? '').trim(); if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN; const [a, b = ''] = s.split('.'); return parseInt(a, 10) * 100 + parseInt((b + '00').slice(0, 2), 10); };
async function notify(userId, title, bodyText, channel = 'in_app') {
  if (!userId) return;
  await run(`INSERT INTO notifications(id,user_id,channel,title,body,status,created_at) VALUES(?,?,?,?,?,?,?)`, uid('n_'), userId, channel, title, bodyText, 'queued', nowISO());
  // Automatic Web Push fan-out (fire-and-forget; no-op until VAPID keys are configured).
  if (channel === 'in_app' && process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    (async () => { try { const ru = await q(`SELECT role FROM users WHERE id=?`, userId); const url = ru && ['dealer_owner', 'vendor_individual', 'dealer_staff'].includes(ru.role) ? '#/vendor' : ru && ru.role === 'inspector' ? '#/inspector' : ru && D.STAFF_ROLES.includes(ru.role) ? '#/admin' : '#/buyer'; const subs = await qa(`SELECT * FROM push_subscriptions WHERE user_id=?`, userId); for (const s of subs) { const r = await sendWebPush({ endpoint: s.endpoint, keys: { p256dh: s.keys_p256dh, auth: s.keys_auth } }, { title, body: bodyText, url }); if (r.status === 404 || r.status === 410) await run(`DELETE FROM push_subscriptions WHERE id=?`, s.id); } } catch {} })();
  }
}
async function vehiclesBulk(ids) {
  const bulk = { insp: new Map(), media: new Map(), conf: new Map() };
  if (!ids.length) return bulk;
  const ph = ids.map(() => '?').join(',');
  for (const r of await qa(`SELECT vehicle_id,outcome,odometer,limitations,inspected_at,review_status FROM inspections WHERE vehicle_id IN (${ph}) ORDER BY version DESC`, ...ids)) if (!bulk.insp.has(r.vehicle_id)) bulk.insp.set(r.vehicle_id, r);
  for (const r of await qa(`SELECT vehicle_id,id,kind,label,external_url,file_path FROM vehicle_media WHERE vehicle_id IN (${ph}) AND visibility='public' ORDER BY created_at`, ...ids)) { if (!bulk.media.has(r.vehicle_id)) bulk.media.set(r.vehicle_id, []); if (bulk.media.get(r.vehicle_id).length < 12) bulk.media.get(r.vehicle_id).push(r); }
  for (const r of await qa(`SELECT vehicle_id,created_at result FROM availability_confirmations WHERE vehicle_id IN (${ph}) ORDER BY created_at DESC`, ...ids)) if (!bulk.conf.has(r.vehicle_id)) bulk.conf.set(r.vehicle_id, r.result);
  return bulk;
}
async function publicVehicleProjection(v, bulk) {
  const insp = bulk ? bulk.insp.get(v.id) : await q(`SELECT outcome,odometer,limitations,inspected_at,review_status FROM inspections WHERE vehicle_id=? ORDER BY version DESC LIMIT 1`, v.id);
  const media = bulk ? (bulk.media.get(v.id) || []) : await qa(`SELECT id,kind,label,external_url,file_path FROM vehicle_media WHERE vehicle_id=? AND visibility='public' ORDER BY created_at LIMIT 12`, v.id);
  const lastConf = bulk ? (bulk.conf.has(v.id) ? { result: bulk.conf.get(v.id) } : null) : await q(`SELECT created_at result FROM availability_confirmations WHERE vehicle_id=? ORDER BY created_at DESC LIMIT 1`, v.id);
  return {
    id: v.id, ownership_type: v.ownership_type,
    seller_label: v.ownership_type === 'company_owned' ? 'Showroom stock — sold & serviced by us' : 'Verified partner stock — sold with our coordination & support',
    seller_badge: v.ownership_type === 'company_owned' ? 'Showroom Stock' : 'Partner Verified', featured: !!v.featured,
    make: v.make, model: v.model, year: v.year, trim: v.trim, body_type: v.body_type, fuel: v.fuel, transmission: v.transmission,
    engine_size: v.engine_size, drivetrain: v.drivetrain, seating: v.seating, mileage: v.mileage, mileage_source: v.mileage_source,
    usage_category: v.usage_category, origin: v.origin, known_owners: v.known_owners, service_history: v.service_history,
    accident_history: v.accident_history, repainting: v.repainting, repairs: v.repairs, known_faults: v.known_faults,
    spare_key: !!v.spare_key, asking_price_kobo: v.asking_price_kobo, negotiable: !!v.negotiable,
    state: v.state, city: v.city, lga: v.lga, description_public: v.description_public,
    features: safeJson(v.features_json, []), media: media.map((m) => ({ ...m, url: m.file_path ? `/files/public/${m.id}` : m.external_url || '' })),
    inspection_summary: insp ? { outcome: insp.outcome, odometer: insp.odometer, limitations: insp.limitations, inspected_at: insp.inspected_at, scope_note: 'Record of checks performed at a point in time — not a guarantee the vehicle is defect-free.' } : null,
    last_availability_confirmed_at: lastConf ? lastConf.result : v.last_confirmed_at,
    vin_masked: D.maskVin(v.vin), status: v.status,
  };
}
const safeJson = (s, d) => { try { return JSON.parse(s || ''); } catch { return d; } };
async function freshPublished() {
  if (DEMO_MODE) return; // prototype: never auto-hide sample stock
  const rows = await qa(`SELECT * FROM vehicles WHERE status IN ('published','confirmation_due')`);
  for (const v of rows) {
    const last = (await q(`SELECT created_at c FROM availability_confirmations WHERE vehicle_id=? ORDER BY created_at DESC LIMIT 1`, v.id))?.c || v.last_confirmed_at;
    if (v.status === 'published' && D.isStale(last)) { await run(`UPDATE vehicles SET status='confirmation_due',updated_at=? WHERE id=?`, nowISO(), v.id); await audit(null, 'vehicle.auto_hide_stale', 'vehicle', v.id, { last }); }
  }
}
async function vpFor(userId) {
  return await q(`SELECT * FROM vendor_profiles WHERE user_id=?`, userId)
      || await q(`SELECT vp.* FROM vendor_profiles vp JOIN org_members m ON m.org_id=vp.org_id WHERE m.user_id=? AND m.status='active'`, userId) || null;
}
const PLANS = { launch: { limit: 1, featured: false, price_kobo: 0 }, standard: { limit: 3, featured: false, price_kobo: 2500000 }, featured: { limit: 10, featured: true, price_kobo: 4500000 }, premium: { limit: 999, featured: true, price_kobo: 12000000 } };
async function planForOrg(orgId) {
  if (!orgId) return { plan: 'launch', expires_at: null, ...PLANS.launch };
  const vp = await q(`SELECT * FROM vendor_profiles WHERE org_id=?`, orgId); if (!vp) return { plan: 'launch', expires_at: null, ...PLANS.launch };
  let plan = vp.plan || 'launch'; if (!PLANS[plan]) plan = 'launch';
  if (vp.plan_expires_at && new Date(vp.plan_expires_at) < new Date()) plan = 'launch';
  return { plan, expires_at: vp.plan_expires_at || null, ...PLANS[plan] };
}
async function publishLimitError(v) {
  if (!v.vendor_org_id || v.status === 'published') return null;
  const pl = await planForOrg(v.vendor_org_id);
  const n = (await q(`SELECT COUNT(*) n FROM vehicles WHERE vendor_org_id=? AND status='published'`, v.vendor_org_id)).n;
  return n >= pl.limit ? `Listing limit reached on the ${pl.plan} plan (${pl.limit} published cars). Upgrade your dealer plan to publish more.` : null;
}
async function activatePlan(purchase, ref, actorId) {
  const days = { standard: 15, featured: 30, premium: 60 }[purchase.plan] || 0;
  const exp = days ? new Date(Date.now() + days * 864e5).toISOString() : null;
  await run(`UPDATE vendor_profiles SET plan=?, plan_expires_at=?, auto_renew=?, next_billing_at=?, updated_at=? WHERE org_id=?`, purchase.plan, exp, purchase.auto_renew ? 1 : 0, exp, nowISO(), purchase.org_id);
  await run(`UPDATE plan_purchases SET status='activated', provider_ref=?, updated_at=? WHERE id=?`, ref || '', nowISO(), purchase.id);
  await audit(actorId, 'plan.activated', 'vendor', purchase.org_id, { plan: purchase.plan, purchase: purchase.id }, '');
}
async function gateCheck(v) {
  const vendor = v.vendor_org_id ? await q(`SELECT vp.status s FROM vendor_profiles vp WHERE org_id=?`, v.vendor_org_id) : null;
  const hasAuthority = !!await q(`SELECT id FROM vehicle_media WHERE vehicle_id=? AND kind='document' AND label LIKE '%authority%'`, v.id)
    || !!await q(`SELECT id FROM vehicle_media WHERE vehicle_id=? AND kind='document'`, v.id);
  const insp = await q(`SELECT * FROM inspections WHERE vehicle_id=? ORDER BY version DESC LIMIT 1`, v.id);
  return D.publicationBlockers({ vendorStatus: v.ownership_type === 'company_owned' ? 'approved' : (vendor?.s || 'draft'), hasAuthorityDoc: hasAuthority, inspectionOutcome: insp?.outcome, inspectionReviewed: insp?.review_status === 'reviewed' });
}
async function transitionVehicle(v, to, actor, note, res) {
  if (!D.canTransitionVehicle(v.status, to)) { err(res, 422, `Vehicle cannot move ${v.status} → ${to}`); return false; }
  await run(`UPDATE vehicles SET status=?,updated_at=? WHERE id=?`, to, nowISO(), v.id);
  await run(`INSERT INTO vehicle_status_events(id,vehicle_id,from_status,to_status,actor_id,note,created_at) VALUES(?,?,?,?,?,?,?)`, uid('vs_'), v.id, v.status, to, actor?.id, note || '', nowISO());
  await audit(actor?.id, 'vehicle.status', 'vehicle', v.id, { from: v.status, to }, '');
  return true;
}
async function transitionDeal(d, to, actor, note) {
  if (!D.canTransitionDeal(d.status, to)) return false;
  await run(`UPDATE deals SET status=?,updated_at=? WHERE id=?`, to, nowISO(), d.id);
  await run(`INSERT INTO deal_events(id,deal_id,actor_id,action,note,created_at) VALUES(?,?,?,?,?,?)`, uid('de_'), d.id, actor?.id || null, `status:${d.status}->${to}`, note || '', nowISO());
  return true;
}

const gzipCache = new Map();

async function applyProviderConfirmed(p, ref, actorId) {
  if (!D.canTransitionPayment(p.status, 'provider_confirmed')) return false;
  await run(`UPDATE payment_intents SET status='provider_confirmed',confirmed_by=?,confirm_ref=?,provider_ref=?,updated_at=? WHERE id=?`, actorId, ref, ref, nowISO(), p.id);
  const lock = await q(`SELECT * FROM commercial_agreements WHERE deal_id=? AND status='locked' ORDER BY version DESC LIMIT 1`, p.deal_id);
  if (lock) {
    if (lock.ownership_type === 'company_owned') {
      await run(`INSERT INTO ledger_entries(id,deal_id,account,amount_kobo,memo,created_by,created_at) VALUES(?,?,?,?,?,?,?)`, uid('led_'), p.deal_id, 'revenue_owned_sale', lock.buyer_price_kobo, 'provider-confirmed sale ' + ref, actorId, nowISO());
    } else {
      await run(`INSERT INTO ledger_entries(id,deal_id,account,amount_kobo,memo,created_by,created_at) VALUES(?,?,?,?,?,?,?)`, uid('led_'), p.deal_id, 'revenue_commission_spread', lock.company_fee_kobo, 'company fee/spread on ' + ref, actorId, nowISO());
      await run(`INSERT INTO ledger_entries(id,deal_id,account,amount_kobo,memo,created_by,created_at) VALUES(?,?,?,?,?,?,?)`, uid('led_'), p.deal_id, 'vendor_payable', -(lock.vendor_payout_kobo || 0), 'vendor payable (funds held by bank/provider, not app)', actorId, nowISO());
    }
  }
  await audit(actorId, 'payment.provider_confirmed', 'payment', p.id, { ref }, '');
  return true;
}
function alertHook(event, detail = '') {
  const url = process.env.ALERT_WEBHOOK_URL; if (!url) return;
  fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event, detail: String(detail).slice(0, 500), at: new Date().toISOString(), service: 'delgra-autos' }) }).catch(() => {});
}
const rateMap = new Map();
function rateLimited(key, max, windowMs) {
  const now = Date.now();
  if (rateMap.size > 2000) for (const [k, v] of rateMap) { if (!v.length || v[v.length - 1] < now - windowMs) rateMap.delete(k); }
  const arr = (rateMap.get(key) || []).filter((x) => now - x < windowMs);
  if (arr.length >= max) { rateMap.set(key, arr); return true; }
  arr.push(now); rateMap.set(key, arr); return false;
}

// ---------- routes ----------
async function handleRequest(req, res) {
  const url = new URL(req.url, 'http://x'); const path = url.pathname; const P = url.searchParams;
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
  try {
    // Static public files (uploaded public media served from R2)
    if (path.startsWith('/files/public/')) {
      const id = decodeURIComponent(path.slice('/files/public/'.length));
      const m = await q(`SELECT * FROM vehicle_media WHERE id=? AND visibility='public'`, id);
      if (!m || !m.file_path) return err(res, 404, 'File not found');
      const buf = await getFile(m.file_path);
      if (!buf) return err(res, 404, 'File missing');
      res.writeHead(200, { 'Content-Type': m.mime || 'application/octet-stream', 'Cache-Control': 'public,max-age=86400' });
      return res.end(buf);
    }
    if (!path.startsWith('/api/v1/')) return err(res, 404, 'Not found');
    const route = path.slice('/api/v1/'.length);
    if (DEMO_BLOCKED && route !== 'health') return err(res, 503, 'Demo mode is disabled in production. Deploy with DEMO_MODE=0 (strict) or set ALLOW_DEMO_IN_PROD=1 to override consciously.');
    const seg = route.split('/').filter(Boolean);
    const __pubKey = req.method === 'GET' && route.startsWith('public/') && !req.headers.cookie ? route + '?' + P.toString() : null;
    if (__pubKey) { const __hit = __pubCache.get(__pubKey); if (__hit && __hit.exp > Date.now()) { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=30', 'X-Cache': 'HIT' }); return res.end(__hit.body); } res.__pubKey = __pubKey; }
    if (req.method !== 'GET') __pubCache.clear();
    const B = req.method === 'POST' ? await body(req).catch((e) => { throw Object.assign(new Error(e.message), { code: 413 }); }) : {};
    if (IS_PROD && req.method === 'POST' && req.headers.origin) { try { if (new URL(req.headers.origin).host !== req.headers.host) return err(res, 403, 'Cross-origin request blocked'); } catch { return err(res, 403, 'Cross-origin request blocked'); } }

    // ----- health / public -----
    if (route === 'health') return json(res, 200, { ok: true, service: 'managed-vehicle-marketplace', env: IS_PROD ? 'production' : 'development', demo_mode: DEMO_MODE, time: nowISO(), uptime_s: 0, memory_mb: 0, db_ok: !!await q(`SELECT 1 n`), providers: { paystack: !!process.env.PAYSTACK_SECRET_KEY, flutterwave: !!process.env.FLUTTERWAVE_SECRET_KEY, email: !!(process.env.RESEND_API_KEY || process.env.BREVO_API_KEY), sms: !!process.env.SMS_API_URL, whatsapp: !!process.env.WHATSAPP_TOKEN, vapid: !!process.env.VAPID_PUBLIC_KEY } });
    if (route === 'public/meta' && req.method === 'GET') {
      await freshPublished();
      return json(res, 200, {
        stats: { cars_in_stock: (await q(`SELECT COUNT(*) n FROM vehicles WHERE status='published'`)).n,
                 happy_clients: (await q(`SELECT COUNT(DISTINCT buyer_id) n FROM deals WHERE status='completed'`)).n + (await q(`SELECT COUNT(*) n FROM deals`)).n,
                 vehicles_sold: (await q(`SELECT COUNT(*) n FROM deals WHERE status='completed'`)).n,
                 partner_dealers: (await q(`SELECT COUNT(*) n FROM vendor_profiles WHERE status='approved'`)).n,
                 active_zones: (await q(`SELECT COUNT(*) n FROM zones WHERE tier='active'`)).n },
        recent_sold: await qa(`SELECT v.make,v.model,v.year,v.city,v.state,d.updated_at sold_at FROM deals d JOIN vehicles v ON v.id=d.vehicle_id WHERE d.status='completed' ORDER BY d.updated_at DESC LIMIT 3`),
        models_by_make: (async () => { const m = {}; for (const r of await qa(`SELECT DISTINCT make,model FROM vehicles WHERE status='published' ORDER BY make,model`)) (m[r.make] ??= []).push(r.model); return m; })(),
        dealers: await qa(`SELECT vp.org_id, vp.legal_name name, vp.city, vp.state, vp.kind, COUNT(v.id) listings FROM vendor_profiles vp LEFT JOIN vehicles v ON v.vendor_org_id=vp.org_id AND v.status='published' WHERE vp.status='approved' GROUP BY vp.org_id ORDER BY listings DESC LIMIT 8`),
        blog_count: 3,
        makes: (await qa(`SELECT DISTINCT make FROM vehicles WHERE status='published' ORDER BY make`)).map((r) => r.make),
        zones: await qa(`SELECT * FROM zones ORDER BY state,city`),
        confirm_window_days: D.CONFIRM_WINDOW_DAYS, pilot_hub: 'Port Harcourt, Rivers State',
      });
    }
    if (route === 'public/vehicles' && req.method === 'GET') {
      await freshPublished();
      const where = [`status='published'`]; const args = [];
      const add = (col, key, like) => { const v = P.get(key); if (v) { where.push(like ? `${col} LIKE ?` : `${col}=?`); args.push(like ? `%${v}%` : v); } };
      add('make', 'make'); add('model', 'model', true); add('body_type', 'body_type'); add('fuel', 'fuel'); add('transmission', 'transmission'); add('state', 'state'); add('city', 'city');
      add('usage_category', 'usage_category'); add('vendor_org_id', 'vendor_org_id');
      if (P.get('q')) { where.push('(make LIKE ? OR model LIKE ? OR trim LIKE ?)'); const qq = '%' + P.get('q') + '%'; args.push(qq, qq, qq); }
      if (P.get('min_kobo')) { where.push('asking_price_kobo>=?'); args.push(+P.get('min_kobo')); }
      if (P.get('max_kobo')) { where.push('asking_price_kobo<=?'); args.push(+P.get('max_kobo')); }
      if (P.get('year_from')) { where.push('year>=?'); args.push(+P.get('year_from')); }
      if (P.get('year_to')) { where.push('year<=?'); args.push(+P.get('year_to')); }
      if (P.get('max_mileage')) { where.push('mileage<=?'); args.push(+P.get('max_mileage')); }
      const sort = { price_asc: 'asking_price_kobo ASC', price_desc: 'asking_price_kobo DESC', year_desc: 'year DESC', mileage_asc: 'mileage ASC' }[P.get('sort')] || 'featured DESC, created_at DESC';
      const limit = Math.min(60, +(P.get('limit') || 30)), offset = +(P.get('offset') || 0);
      const rows = await qa(`SELECT * FROM vehicles WHERE ${where.join(' AND ')} ORDER BY ${sort} LIMIT ? OFFSET ?`, ...args, limit, offset);
      const __bulk = await vehiclesBulk(rows.map((r) => r.id));
      return json(res, 200, { vehicles: await Promise.all(rows.map(async (v) => await publicVehicleProjection(v, __bulk))), count: rows.length });
    }
    if (seg[0] === 'public' && seg[1] === 'vehicles' && seg[2] && req.method === 'GET') {
      await freshPublished();
      const v = await q(`SELECT * FROM vehicles WHERE id=?`, seg[2]);
      if (!v || v.status !== 'published') return err(res, 404, 'Listing not publicly available (only approved, fresh listings are public)');
      return json(res, 200, { vehicle: await publicVehicleProjection(v) });
    }

    // ----- payment gateway webhooks (signature-verified; no session) -----
    if (route === 'webhooks/paystack' && req.method === 'POST') {
      if (!process.env.PAYSTACK_SECRET_KEY) return err(res, 503, 'Paystack not configured');
      if (!verifyPaystackWebhook(req.rawBody || '', req.headers['x-paystack-signature'] || '')) return err(res, 401, 'Invalid Paystack signature');
      let evt; try { evt = JSON.parse(req.rawBody || '{}'); } catch { return err(res, 400, 'Invalid JSON'); }
      const data = evt.data || {};
      { const __k = 'paystack:' + evt.event + ':' + (data.reference || data.subscription_code || ''); if (__k.endsWith(':') === false) { if (await q(`SELECT id FROM webhook_events WHERE event_key=?`, __k)) { await audit(null, 'webhook.duplicate_ignored', 'payment', __k, { provider: 'paystack' }, ip); return json(res, 200, { received: true, duplicate: true }); } await run(`INSERT INTO webhook_events(id,provider,event_key,created_at) VALUES(?,?,?,?)`, uid('wh_'), 'paystack', __k, nowISO()); } }
      if (evt.event === 'charge.success' && data.status === 'success') {
        const ref = String(data.reference || '');
        const pay = await q(`SELECT * FROM payment_intents WHERE id=?`, ref);
        if (pay) { await applyProviderConfirmed(pay, ref, null); await audit(null, 'payment.webhook_confirmed', 'payment', pay.id, { provider: 'paystack' }, ip); return json(res, 200, { received: true, status: 'provider_confirmed' }); }
        const pur = await q(`SELECT * FROM plan_purchases WHERE id=?`, ref);
        if (pur && pur.status === 'created') { await activatePlan(pur, ref, null); return json(res, 200, { received: true, plan_activated: pur.plan }); }
      }
      if (evt.event === 'subscription.create') {
        const vp = await q(`SELECT vp.org_id FROM vendor_profiles vp JOIN users u ON u.id=vp.user_id WHERE u.email=?`, data.email || '');
        if (vp) await run(`UPDATE vendor_profiles SET gateway_subscription_code=?, auto_renew=1, updated_at=? WHERE org_id=?`, data.subscription_code || '', nowISO(), vp.org_id);
        return json(res, 200, { received: true, subscription_linked: !!vp });
      }
      if (evt.event === 'subscription.disable' || evt.event === 'subscription.not_renew') {
        const vp = await q(`SELECT org_id, user_id FROM vendor_profiles WHERE gateway_subscription_code=?`, data.subscription_code || '');
        if (vp) { await run(`UPDATE vendor_profiles SET auto_renew=0, updated_at=? WHERE org_id=?`, nowISO(), vp.org_id); await notify(vp.user_id, 'Auto-renew stopped', 'Your dealer-plan auto-renew was stopped by the gateway (subscription disabled or not renewing). Renew manually in the vendor portal to avoid interruption.'); await audit(null, 'plan.auto_renew_stopped', 'vendor', vp.org_id, { provider: 'paystack' }, ip); }
        return json(res, 200, { received: true });
      }
      return json(res, 200, { received: true });
    }
    if (route === 'webhooks/flutterwave' && req.method === 'POST') {
      if (!process.env.FLUTTERWAVE_SECRET_KEY) return err(res, 503, 'Flutterwave not configured');
      if (!verifyFlutterwaveWebhook(req.headers['verif-hash'] || '')) return err(res, 401, 'Invalid Flutterwave signature');
      const data = B.data || {};
      { const __k = 'flutterwave:' + (B.event || 'event') + ':' + (data.tx_ref || data.id || ''); if (__k.endsWith(':') === false) { if (await q(`SELECT id FROM webhook_events WHERE event_key=?`, __k)) { await audit(null, 'webhook.duplicate_ignored', 'payment', __k, { provider: 'flutterwave' }, ip); return json(res, 200, { received: true, duplicate: true }); } await run(`INSERT INTO webhook_events(id,provider,event_key,created_at) VALUES(?,?,?,?)`, uid('wh_'), 'flutterwave', __k, nowISO()); } }
      if (data.status === 'successful' || data.status === 'success') {
        const ref = String(data.tx_ref || '');
        const pay = await q(`SELECT * FROM payment_intents WHERE id=?`, ref);
        if (pay) {
          if (data.amount != null && Math.round(+data.amount * 100) !== pay.amount_kobo) return err(res, 422, 'Amount mismatch');
          await applyProviderConfirmed(pay, ref, null); await audit(null, 'payment.webhook_confirmed', 'payment', pay.id, { provider: 'flutterwave' }, ip); return json(res, 200, { received: true, status: 'provider_confirmed' });
        }
        const pur = await q(`SELECT * FROM plan_purchases WHERE id=?`, ref);
        if (pur && pur.status === 'created') { await activatePlan(pur, ref, null); return json(res, 200, { received: true, plan_activated: pur.plan }); }
      }
      return json(res, 200, { received: true });
    }
    // ----- reviews + finance applications (public read, moderated write) -----
    if (route === 'public/reviews' && req.method === 'GET') {
      const vid = P.get('vehicle_id') || '';
      const rows = vid ? await qa(`SELECT r.id,r.vehicle_id,r.rating,r.comment,r.created_at,u.display_name FROM reviews r JOIN users u ON u.id=r.user_id WHERE r.vehicle_id=? AND r.status='approved' ORDER BY r.created_at DESC LIMIT 50`, vid)
        : await qa(`SELECT r.id,r.vehicle_id,r.rating,r.comment,r.created_at,u.display_name FROM reviews r JOIN users u ON u.id=r.user_id WHERE r.status='approved' ORDER BY r.created_at DESC LIMIT 20`);
      const agg = vid ? await q(`SELECT AVG(rating) avg, COUNT(*) n FROM reviews WHERE vehicle_id=? AND status='approved'`, vid) : null;
      return json(res, 200, { reviews: rows, aggregate: agg ? { avg: agg.avg ? +(+agg.avg).toFixed(1) : null, count: agg.n } : null });
    }
    if (route === 'reviews' && req.method === 'POST') {
      const u = await needUser(req, res, ['buyer', 'dealer_owner', 'vendor_individual']); if (!u) return;
      const v = await q(`SELECT * FROM vehicles WHERE id=?`, B.vehicle_id || ''); if (!v) return err(res, 404, 'Car not found');
      const rating = Math.min(5, Math.max(1, Math.round(+B.rating || 5)));
      if (await q(`SELECT id FROM reviews WHERE vehicle_id=? AND user_id=?`, v.id, u.id)) return err(res, 422, 'You have already reviewed this car');
      const id = uid('rev_');
      await run(`INSERT INTO reviews(id,vehicle_id,user_id,rating,comment,status,created_at) VALUES(?,?,?,?,?,?,?)`, id, v.id, u.id, rating, String(B.comment || '').slice(0, 1000), 'pending', nowISO());
      await audit(u.id, 'review.submitted', 'vehicle', v.id, { rating }, ip);
      return json(res, 201, { ok: true, review_id: id, status: 'pending', message: 'Thank you — your review appears after moderation.' });
    }
    if (route === 'public/finance-applications' && req.method === 'POST') {
      if (rateLimited('finapp:' + ip, 10, 60000)) return err(res, 429, 'Too many requests — please slow down');
      const name = String(B.name || '').trim(), phone = String(B.phone || '').trim();
      if (!name || !phone) return err(res, 422, 'Name and phone number are required');
      const id = uid('fin_');
      await run(`INSERT INTO finance_applications(id,user_id,vehicle_id,name,phone,email,amount_kobo,deposit_kobo,months,monthly_kobo,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`,
        id, B.user_id || null, B.vehicle_id || null, name.slice(0, 120), phone.slice(0, 40), String(B.email || '').slice(0, 120), +B.amount_kobo || 0, +B.deposit_kobo || 0, +B.months || 0, +B.monthly_kobo || 0, 'new', nowISO());
      await audit(null, 'finance.application', 'finance_application', id, {}, ip);
      return json(res, 201, { ok: true, ref: id, message: `Application received ✓ Our finance team will call ${phone} shortly.` });
    }
    // ----- auth -----
    if (route === 'auth/register' && req.method === 'POST') {
      if (rateLimited('register:' + ip, 10, 600000)) return err(res, 429, 'Too many sign-up attempts — please wait a few minutes');
      const email = String(B.email || '').toLowerCase().trim(); const pwErr = D.validatePassword(B.password || '');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return err(res, 422, 'Valid email required');
      if (pwErr) return err(res, 422, pwErr);
      const role = ['buyer', 'vendor_individual', 'dealer_owner', 'inspector'].includes(B.role) ? B.role : 'buyer';
      if (await q(`SELECT id FROM users WHERE email=?`, email)) return err(res, 409, 'Account exists — sign in instead');
      const { salt, hash } = hashPassword(B.password);
      const id = uid('u_');
      await run(`INSERT INTO users(id,email,phone,password_hash,salt,role,display_name,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)`,
        id, email, B.phone || '', hash, salt, role, B.display_name || '', nowISO(), nowISO());
      try { await run(`UPDATE leads SET user_id=? WHERE lower(email)=?`, id, email); await run(`UPDATE finance_applications SET user_id=? WHERE lower(email)=? AND user_id IS NULL`, id, email); } catch {}
      if (role !== 'buyer') {
        const orgId = uid('org_');
        await run(`INSERT INTO organisations(id,type,name,status,created_at,updated_at) VALUES(?,?,?,?,?,?)`, orgId, role === 'dealer_owner' ? 'dealer' : 'individual', B.display_name || email, 'draft', nowISO(), nowISO());
        await run(`INSERT INTO vendor_profiles(id,org_id,user_id,kind,legal_name,phone,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)`,
          uid('vp_'), orgId, id, role === 'dealer_owner' ? 'dealer' : 'individual', B.display_name || '', B.phone || '', nowISO(), nowISO());
      }
      await audit(id, 'auth.register', 'user', id, { role }, ip);
      await setSession(res, id);
      return json(res, 201, { user: pub(await q(`SELECT * FROM users WHERE id=?`, id)) });
    }
    if (route === 'auth/login' && req.method === 'POST') {
      if (rateLimited('login:' + ip, +(process.env.RATE_LOGIN_MAX || 15), 600000) || rateLimited('login:' + String(B.email || '').toLowerCase(), 10, 600000)) return err(res, 429, 'Too many sign-in attempts — please wait a few minutes');
      const u = await q(`SELECT * FROM users WHERE email=?`, String(B.email || '').toLowerCase().trim());
      if (!u || u.status !== 'active' || !verifyPassword(B.password || '', u.salt, u.password_hash)) return err(res, 401, 'Invalid email or password');
      if (u.totp_enabled && D.STAFF_ROLES.includes(u.role)) {
        const mfa = randomToken();
        await run(`INSERT INTO sessions(id,user_id,token_hash,expires_at,created_at) VALUES(?,?,?,?,?)`, uid('s_'), u.id, hashToken('mfa:' + mfa), new Date(Date.now() + 600000).toISOString(), nowISO());
        return json(res, 200, { mfa_required: true, mfa_token: mfa });
      }
      await audit(u.id, 'auth.login', 'user', u.id, {}, ip); await setSession(res, u.id);
      return json(res, 200, { user: pub(u) });
    }
    if (route === 'auth/mfa' && req.method === 'POST') {
      const s = await q(`SELECT * FROM sessions WHERE token_hash=?`, hashToken('mfa:' + (B.mfa_token || '')));
      if (!s) return err(res, 401, 'MFA session expired — sign in again');
      const u = await q(`SELECT * FROM users WHERE id=?`, s.user_id);
      if (!verifyTotp(u.totp_secret, B.code || '')) return err(res, 401, 'Invalid authenticator code');
      await run(`DELETE FROM sessions WHERE id=?`, s.id); await audit(u.id, 'auth.mfa_ok', 'user', u.id, {}, ip); await setSession(res, u.id);
      return json(res, 200, { user: pub(u) });
    }
    if (route === 'auth/logout' && req.method === 'POST') {
      const t = cookies(req)[COOKIE]; if (t) await run(`DELETE FROM sessions WHERE token_hash=?`, hashToken(t));
      res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax`);
      return json(res, 200, { ok: true });
    }
    if (route === 'auth/me' && req.method === 'GET') { const u = await currentUser(req); return json(res, 200, { user: u ? pub(u) : null }); }
    if (route === 'auth/otp/request' && req.method === 'POST') {
      if (rateLimited('otp:' + ip, 5, 600000)) return err(res, 429, 'Too many code requests — please wait a few minutes');
      const email = String(B.email || '').toLowerCase().trim(); if (!email) return err(res, 422, 'Email required');
      const code = String(Math.floor(100000 + Math.random() * 900000));
      await run(`INSERT INTO otps(id,email,code_hash,purpose,expires_at,created_at) VALUES(?,?,?,?,?,?)`, uid('otp_'), email, sha256(code), 'verify_email', new Date(Date.now() + 600000).toISOString(), nowISO());
      const mail = await sendEmail({ to: email, subject: 'Your verification code', text: `Your code is ${code}. It expires in 10 minutes.` });
      // Dev-only convenience (never in production): surface code so the $0 pilot can be tested without funded email.
      return json(res, 200, { sent: true, email_status: mail, dev_code: IS_PROD ? undefined : code });
    }
    if (route === 'auth/otp/verify' && req.method === 'POST') {
      const u = await needUser(req, res); if (!u) return;
      const o = await q(`SELECT * FROM otps WHERE email=? AND purpose='verify_email' AND used_at IS NULL ORDER BY created_at DESC LIMIT 1`, String(B.email || u.email).toLowerCase());
      if (!o || new Date(o.expires_at) < new Date()) return err(res, 422, 'Code expired — request a new one');
      if (o.attempts >= 5) return err(res, 429, 'Too many attempts — request a new code');
      if (sha256(B.code || '') !== o.code_hash) { await run(`UPDATE otps SET attempts=attempts+1 WHERE id=?`, o.id); return err(res, 401, 'Wrong code'); }
      await run(`UPDATE otps SET used_at=? WHERE id=?`, nowISO(), o.id);
      await run(`UPDATE users SET email_verified=1, verification_level=MAX(verification_level,1), updated_at=? WHERE id=?`, nowISO(), u.id);
      await audit(u.id, 'auth.otp_verified_level1', 'user', u.id, {}, ip);
      return json(res, 200, { user: pub(await q(`SELECT * FROM users WHERE id=?`, u.id)) });
    }
    if (route === 'auth/password/forgot' && req.method === 'POST') {
      if (rateLimited('pwreset:' + ip, 5, 600000)) return err(res, 429, 'Too many reset requests — please wait a few minutes');
      const email = String(B.email || '').toLowerCase().trim(); if (!email) return err(res, 422, 'Email required');
      const u = await q(`SELECT id FROM users WHERE email=?`, email);
      // Identical response whether or not the account exists (no enumeration); code only sent if it does.
      let dev_code;
      if (u) { const code = String(Math.floor(100000 + Math.random() * 900000));
        await run(`INSERT INTO otps(id,email,code_hash,purpose,expires_at,created_at) VALUES(?,?,?,?,?,?)`, uid('otp_'), email, sha256(code), 'password_reset', new Date(Date.now() + 600000).toISOString(), nowISO());
        await sendEmail({ to: email, subject: 'Your password reset code', text: `Your password reset code is ${code}. It expires in 10 minutes. If you did not request this, ignore this email.` });
        dev_code = IS_PROD ? undefined : code; }
      return json(res, 200, { sent: true, dev_code });
    }
    if (route === 'auth/password/reset' && req.method === 'POST') {
      if (rateLimited('pwreset:' + ip, 10, 600000)) return err(res, 429, 'Too many attempts — please wait a few minutes');
      const email = String(B.email || '').toLowerCase().trim();
      const u = await q(`SELECT * FROM users WHERE email=?`, email); if (!u) return err(res, 422, 'Invalid or expired code');
      const o = await q(`SELECT * FROM otps WHERE email=? AND purpose='password_reset' AND used_at IS NULL ORDER BY created_at DESC LIMIT 1`, email);
      if (!o || new Date(o.expires_at) < new Date()) return err(res, 422, 'Code expired — request a new one');
      if (o.attempts >= 5) return err(res, 429, 'Too many attempts — request a new code');
      if (sha256(B.code || '') !== o.code_hash) { await run(`UPDATE otps SET attempts=attempts+1 WHERE id=?`, o.id); return err(res, 401, 'Wrong code'); }
      const pw = String(B.new_password || ''); if (pw.length < 10 || !/[A-Z]/.test(pw) || !/[a-z]/.test(pw) || !/[0-9]/.test(pw)) return err(res, 422, 'Password needs 10+ chars with upper, lower and a digit');
      await run(`UPDATE otps SET used_at=? WHERE id=?`, nowISO(), o.id);
      const { salt, hash } = hashPassword(pw);
      await run(`UPDATE users SET password_hash=?, salt=?, updated_at=? WHERE id=?`, hash, salt, nowISO(), u.id);
      await run(`DELETE FROM sessions WHERE user_id=?`, u.id);
      await audit(u.id, 'auth.password_reset', 'user', u.id, {}, ip);
      return json(res, 200, { ok: true, message: 'Password updated — sign in with your new password.' });
    }
    if (route === 'auth/sessions/revoke-others' && req.method === 'POST') {
      const u = await needUser(req, res); if (!u) return;
      const cur = hashToken(cookies(req)[COOKIE] || '');
      await run(`DELETE FROM sessions WHERE user_id=? AND token_hash<>?`, u.id, cur);
      await audit(u.id, 'auth.sessions_revoked_others', 'user', u.id, {}, ip);
      return json(res, 200, { ok: true, message: 'Signed out on all other devices.' });
    }
    if (route === 'auth/password/change' && req.method === 'POST') {
      const u = await needUser(req, res); if (!u) return;
      if (!verifyPassword(B.current_password || '', u.salt, u.password_hash)) return err(res, 401, 'Current password is wrong');
      const pw = String(B.new_password || ''); if (pw.length < 10 || !/[A-Z]/.test(pw) || !/[a-z]/.test(pw) || !/[0-9]/.test(pw)) return err(res, 422, 'Password needs 10+ chars with upper, lower and a digit');
      const { salt, hash } = hashPassword(pw);
      await run(`UPDATE users SET password_hash=?, salt=?, updated_at=? WHERE id=?`, hash, salt, nowISO(), u.id);
      await run(`DELETE FROM sessions WHERE user_id=? AND token_hash<>?`, u.id, hashToken(cookies(req)[COOKIE] || ''));
      await audit(u.id, 'auth.password_changed', 'user', u.id, {}, ip);
      return json(res, 200, { ok: true, message: 'Password changed. Other devices have been signed out.' });
    }
    if (route === 'auth/otp/phone/request' && req.method === 'POST') {
      const u = await needUser(req, res); if (!u) return;
      if (rateLimited('phoneotp:' + ip, 5, 600000)) return err(res, 429, 'Too many code requests — please wait a few minutes');
      const phone = String(B.phone || u.phone || '').trim(); if (!phone) return err(res, 422, 'Phone number required');
      const code = String(Math.floor(100000 + Math.random() * 900000));
      await run(`INSERT INTO otps(id,email,code_hash,purpose,expires_at,created_at) VALUES(?,?,?,?,?,?)`, uid('otp_'), phone, sha256(code), 'verify_phone', new Date(Date.now() + 600000).toISOString(), nowISO());
      const msg = `Your Delgra Autos verification code is ${code}. It expires in 10 minutes.`;
      const sms = await sendSms({ phone, text: msg }); const wa = await sendWhatsApp({ phone, text: msg });
      return json(res, 200, { sent: true, sms_status: sms, whatsapp_status: wa, dev_code: IS_PROD ? undefined : code });
    }
    if (route === 'auth/otp/phone/verify' && req.method === 'POST') {
      const u = await needUser(req, res); if (!u) return;
      const phone = String(B.phone || u.phone || '').trim();
      const o = await q(`SELECT * FROM otps WHERE email=? AND purpose='verify_phone' AND used_at IS NULL ORDER BY created_at DESC LIMIT 1`, phone);
      if (!o || new Date(o.expires_at) < new Date()) return err(res, 422, 'Code expired — request a new one');
      if (o.attempts >= 5) return err(res, 429, 'Too many attempts — request a new code');
      if (sha256(B.code || '') !== o.code_hash) { await run(`UPDATE otps SET attempts=attempts+1 WHERE id=?`, o.id); return err(res, 401, 'Wrong code'); }
      await run(`UPDATE otps SET used_at=? WHERE id=?`, nowISO(), o.id);
      await run(`UPDATE users SET phone=? , phone_verified=1, verification_level=MAX(verification_level,1), updated_at=? WHERE id=?`, phone, nowISO(), u.id);
      await audit(u.id, 'auth.phone_verified', 'user', u.id, {}, ip);
      return json(res, 200, { user: pub(await q(`SELECT * FROM users WHERE id=?`, u.id)) });
    }
    if (route === 'auth/totp/setup' && req.method === 'POST') {
      const u = await needUser(req, res, D.STAFF_ROLES); if (!u) return;
      const secret = totpSecret(); await run(`UPDATE users SET totp_secret=?,updated_at=? WHERE id=?`, encryptSecret(secret), nowISO(), u.id);
      return json(res, 200, { secret, otpauth_url: otpauthUrl(secret, u.email) });
    }
    if (route === 'auth/totp/enable' && req.method === 'POST') {
      const u = await needUser(req, res, D.STAFF_ROLES); if (!u) return;
      if (!verifyTotp(u.totp_secret, B.code || '')) return err(res, 401, 'Invalid authenticator code');
      await run(`UPDATE users SET totp_enabled=1,updated_at=? WHERE id=?`, nowISO(), u.id); await audit(u.id, 'auth.totp_enabled', 'user', u.id, {}, ip);
      return json(res, 200, { ok: true });
    }

    // ----- media upload (base64 from client-compressed images; private by default for docs) -----
    if (route === 'media' && req.method === 'POST') {
      const u = await needUser(req, res); if (!u) return;
      const m = String(B.data_url || '').match(/^data:([^;]+);base64,(.+)$/s);
      if (!m) return err(res, 422, 'Expected data_url image (client compresses first)');
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(m[1])) return err(res, 422, 'Only JPEG/PNG/WebP images accepted');
      const buf = Buffer.from(m[2], 'base64');
      const __sigOk = (m[1] === 'image/jpeg' && buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) || (m[1] === 'image/png' && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47) || (m[1] === 'image/webp' && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP');
      if (!__sigOk) return err(res, 422, 'Image content does not match its declared type — please re-upload the original photo');
      if (buf.length > 4 * 1024 * 1024) return err(res, 413, 'Image >4MB after compression');
      const kind = B.kind === 'document' ? 'document' : 'photo';
      const visibility = B.visibility === 'public' && kind === 'photo' ? 'public' : 'private';
      const id = uid('med_'); const rel = `${visibility === 'public' ? 'uploads-public' : 'uploads-private'}/${id}.jpg`;
      await putFile(rel, buf);
      const vehicleId = B.vehicle_id || null;
      await run(`INSERT INTO vehicle_media(id,vehicle_id,kind,visibility,file_path,mime,size_bytes,sha256,label,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)`,
        id, vehicleId || null, kind, visibility, rel, m[1], buf.length, sha256(buf), B.label || '', u.id, nowISO());
      return json(res, 201, { media_id: id, visibility, note: visibility === 'private' ? 'Private file — served only to authorised staff via signed-access API (admin media endpoint).' : 'Public media attached.' });
    }
    if (seg[0] === 'media' && seg[1] && req.method === 'GET') {
      const u = await needUser(req, res, [...D.STAFF_ROLES, 'buyer', 'dealer_owner', 'vendor_individual']); if (!u) return;
      const m = await q(`SELECT * FROM vehicle_media WHERE id=?`, seg[1]); if (!m || !m.file_path) return err(res, 404, 'Media not found');
      const staff = D.STAFF_ROLES.includes(u.role);
      const ownVehicle = m.vehicle_id && await q(`SELECT v.id FROM vehicles v JOIN vendor_profiles vp ON vp.org_id=v.vendor_org_id WHERE v.id=? AND vp.user_id=?`, m.vehicle_id, u.id);
      const isDealBuyer = !staff && !ownVehicle && m.vehicle_id && await q(`SELECT d.id FROM deals d WHERE d.vehicle_id=? AND d.buyer_id=?`, m.vehicle_id, u.id);
      if (!staff && !ownVehicle && !isDealBuyer) { await audit(u.id, 'media.private_access_denied', 'media', m.id, {}, ip); return err(res, 403, 'Private media is staff/owner only'); }
      await audit(u.id, 'media.private_access', 'media', m.id, {}, ip);
      res.writeHead(200, { 'Content-Type': m.mime || 'image/jpeg', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      return res.end(await getFile(m.file_path));
    }

    if (route === 'notifications/mine' && req.method === 'GET') {
      const u = await needUser(req, res); if (!u) return;
      const list = await qa(`SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 50`, u.id);
      return json(res, 200, { notifications: list });
    }
    if (route === 'notifications/read' && req.method === 'POST') {
      const u = await needUser(req, res); if (!u) return;
      await run(`UPDATE notifications SET status='sent',sent_at=? WHERE user_id=? AND status='queued'`, nowISO(), u.id);
      return json(res, 200, { ok: true });
    }
    // ----- buyer -----
    if (route === 'buyer/kyc/nin' && req.method === 'POST') {
      const u = await needUser(req, res, ['buyer', 'dealer_owner', 'vendor_individual']); if (!u) return;
      const nin = String(B.nin || '').replace(/\D/g, '');
      if (!/^\d{11}$/.test(nin)) return err(res, 422, 'A valid 11-digit NIN is required');
      const out = await verifyNIN(nin); const id = uid('ver_');
      if (out.verified) {
        await run(`INSERT INTO verifications(id,user_id,level,provider,status,result_code,nin_hash,nin_last4,decided_at,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)`, id, u.id, 2, 'nin_api', 'verified', out.ref || 'nin_ok', sha256(nin), nin.slice(-4), nowISO(), nowISO());
        await run(`UPDATE users SET verification_level=MAX(verification_level,2), updated_at=? WHERE id=?`, nowISO(), u.id);
        await audit(u.id, 'kyc.nin_verified', 'user', u.id, { provider: 'nin_api' }, ip);
        return json(res, 200, { status: 'verified', level: 2, message: 'Identity verified at Level 2 ✓' });
      }
      await run(`INSERT INTO verifications(id,user_id,level,provider,status,nin_hash,nin_last4,created_at) VALUES(?,?,?,?,?,?,?,?)`, id, u.id, 2, 'manual_document_review', 'pending', sha256(nin), nin.slice(-4), nowISO());
      await audit(u.id, 'kyc.nin_queued', 'user', u.id, { provider: out.provider }, ip);
      return json(res, 200, { status: 'manual_review_required', message: 'NIN received securely (stored hashed). Our team will complete Level-2 review and update your account.' });
    }
    if (route === 'buyer/verifications' && req.method === 'POST') {
      const u = await needUser(req, res); if (!u) return;
      const id = uid('ver_');
      await run(`INSERT INTO verifications(id,user_id,level,provider,status,document_media_id,created_at) VALUES(?,?,?,?,?,?,?)`, id, u.id, 2, 'manual_document_review', 'pending', B.media_id || '', nowISO());
      await audit(u.id, 'verification.requested_level2_manual', 'verification', id, {}, ip);
      return json(res, 201, { id, note: 'Level 2 is a MANUAL document review at $0 (no paid KYC API). Staff record outcome only; raw ID copies are access-logged.' });
    }
    if (route === 'buyer/saved' && req.method === 'GET') { const u = await needUser(req, res); if (!u) return; return json(res, 200, { saved: (await qa(`SELECT vehicle_id FROM saved_vehicles WHERE user_id=?`, u.id)).map((r) => r.vehicle_id) }); }
    if (seg[0] === 'buyer' && seg[1] === 'saved' && seg[2] && req.method === 'POST') {
      const u = await needUser(req, res); if (!u) return;
      await run(`INSERT OR IGNORE INTO saved_vehicles(user_id,vehicle_id,created_at) VALUES(?,?,?)`, u.id, seg[2], nowISO());
      return json(res, 200, { ok: true });
    }
    if (route === 'buyer/deals' && req.method === 'GET') { const u = await needUser(req, res); if (!u) return; return json(res, 200, { deals: await qa(`SELECT * FROM deals WHERE buyer_id=? ORDER BY created_at DESC`, u.id) }); }

    if (route === 'public/newsletter' && req.method === 'POST') {
      if (rateLimited('news:' + ip, 10, 60000)) return err(res, 429, 'Too many requests — please slow down');
      const email = String(B.email || '').toLowerCase().trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return err(res, 422, 'Please enter a valid email address.');
      await run(`INSERT OR IGNORE INTO subscribers(id,email,created_at) VALUES(?,?,?)`, uid('sub_'), email, nowISO());
      return json(res, 201, { ok: true, message: 'Subscribed ✓ Fresh arrivals will land in your inbox.' });
    }
    if (route === 'admin/subscribers' && req.method === 'GET') {
      const u = await needUser(req, res, D.STAFF_ROLES); if (!u) return;
      return json(res, 200, { subscribers: await qa(`SELECT * FROM subscribers ORDER BY created_at DESC LIMIT 200`) });
    }
    // ----- public sales leads: no account, no OTP — name + phone is enough (prototype storefront) -----
    if (route === 'public/leads' && req.method === 'POST') {
      if (rateLimited('leads:' + ip, 20, 60000)) return err(res, 429, 'Too many requests — please slow down');
      const name = String(B.name || '').trim(); const phone = String(B.phone || '').trim();
      if (!name || phone.replace(/\D/g, '').length < 7) return err(res, 422, 'Please add your name and a valid phone number so we can call you back.');
      let vehicle = null;
      if (B.vehicle_id) { vehicle = await q(`SELECT * FROM vehicles WHERE id=?`, B.vehicle_id); if (!vehicle) return err(res, 404, 'That car is no longer listed — call us and we will help you find another.'); }
      const id = uid('lead_'); const ref = 'LD-' + Math.random().toString(36).slice(2, 8).toUpperCase();
      await run(`INSERT INTO leads(id,ref,name,phone,email,vehicle_id,type,message,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)`,
        id, ref, name.slice(0, 120), phone.slice(0, 40), String(B.email || '').slice(0, 160), vehicle?.id || null,
        ['enquiry','viewing','offer','callback','sell','sourcing'].includes(B.type) ? B.type : 'enquiry',
        String(B.message || '').slice(0, 2000), 'new', nowISO());
      await audit(null, 'lead.created', 'lead', id, { ref, type: B.type, vehicle: vehicle?.id }, ip);
      for (const o of await qa(`SELECT id FROM users WHERE role IN ('operations','super_admin')`)) await notify(o.id, `New sales lead ${ref}`, `${name} (${phone}) — ${vehicle ? vehicle.make + ' ' + vehicle.model : B.type || 'general enquiry'}`);
      return json(res, 201, { ok: true, ref, message: `Thanks ${name.split(' ')[0]}! Our sales team will call ${phone} shortly.` });
    }
    if (route === 'admin/leads' && req.method === 'GET') {
      const u = await needUser(req, res, D.STAFF_ROLES); if (!u) return;
      return json(res, 200, { leads: await qa(`SELECT l.*,v.make,v.model FROM leads l LEFT JOIN vehicles v ON v.id=l.vehicle_id ORDER BY l.created_at DESC LIMIT 100`) });
    }
    if (seg[0] === 'admin' && seg[1] === 'leads' && seg[2] && seg[3] === 'status' && req.method === 'POST') {
      const u = await needUser(req, res, D.STAFF_ROLES); if (!u) return;
      const l = await q(`SELECT * FROM leads WHERE id=?`, seg[2]); if (!l) return err(res, 404, 'Lead not found');
      if (!['new','contacted','qualified','converted','closed'].includes(B.status)) return err(res, 422, 'Invalid lead status');
      await run(`UPDATE leads SET status=? WHERE id=?`, B.status, l.id);
      await audit(u.id, 'lead.status', 'lead', l.id, { status: B.status }, ip);
      return json(res, 200, { ok: true });
    }
    if (seg[0] === 'admin' && seg[1] === 'leads' && seg[2] && seg[3] === 'convert' && req.method === 'POST') {
      const u = await needUser(req, res, ['operations','super_admin','listing_manager']); if (!u) return;
      const l = await q(`SELECT * FROM leads WHERE id=?`, seg[2]); if (!l) return err(res, 404, 'Lead not found');
      let result = { ok: true, converted: false };
      if (l.vehicle_id) {
        let buyerU = l.email ? await q(`SELECT * FROM users WHERE email=?`, l.email) : null;
        if (!buyerU) { const { salt, hash } = hashPassword(randomToken() + 'Aa1'); const bid = uid('u_');
          const em = l.email || ('lead' + l.id.replace(/\D/g,'').slice(-8) + '@lead.local');
          await run(`INSERT INTO users(id,email,phone,password_hash,salt,role,display_name,email_verified,verification_level,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)`, bid, em, l.phone, hash, salt, 'buyer', l.name, 1, 1, nowISO(), nowISO());
          buyerU = await q(`SELECT * FROM users WHERE id=?`, bid); }
        const v = await q(`SELECT * FROM vehicles WHERE id=?`, l.vehicle_id);
        const code = 'DL-' + Math.random().toString(36).slice(2, 8).toUpperCase(); const did = uid('deal_');
        await run(`INSERT INTO deals(id,code,buyer_id,vehicle_id,vendor_org_id,assigned_staff_id,channel,type,status,buyer_note,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`,
          did, code, buyerU.id, v.id, v.vendor_org_id, u.id, 'website_lead', l.type === 'sell' ? 'sourcing' : l.type, 'new_enquiry', l.message || '', nowISO(), nowISO());
        await run(`UPDATE leads SET status='converted' WHERE id=?`, l.id);
        result = { ok: true, converted: true, deal_id: did, code };
      } else { await run(`UPDATE leads SET status='qualified' WHERE id=?`, l.id); result = { ok: true, converted: false, note: 'General lead qualified (no vehicle attached).' }; }
      await audit(u.id, 'lead.converted', 'lead', l.id, result, ip);
      return json(res, 201, result);
    }
    // ----- enquiries / deals (public surface) -----
    if (route === 'deals' && req.method === 'POST') {
      const u = await needUser(req, res); if (!u) return;
      if (u.role !== 'buyer') return err(res, 403, 'Only buyers create enquiries');
      const v = await q(`SELECT * FROM vehicles WHERE id=?`, B.vehicle_id);
      if (!v) return err(res, 404, 'Vehicle not found');
      const highIntent = ['viewing', 'offer', 'sourcing'].includes(B.type);
      if (highIntent && u.verification_level < 1 && !DEMO_MODE) return err(res, 403, 'Verify your email (Level 1 OTP) before viewing/offer requests', { needs_level: 1 });
      if (highIntent && v.status !== 'published' && !DEMO_MODE) return err(res, 422, 'Vehicle is not currently available to book. It may be awaiting fresh availability confirmation.');
      const code = 'DL-' + Math.random().toString(36).slice(2, 8).toUpperCase();
      const id = uid('deal_');
      await run(`INSERT INTO deals(id,code,buyer_id,vehicle_id,vendor_org_id,channel,type,status,buyer_note,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)`,
        id, code, u.id, v.id, v.vendor_org_id, B.channel || 'web', B.type || 'enquiry', 'new_enquiry', B.note || '', nowISO(), nowISO());
      await run(`INSERT INTO deal_events(id,deal_id,actor_id,action,note,created_at) VALUES(?,?,?,?,?,?)`, uid('de_'), id, u.id, 'created', B.type || 'enquiry', nowISO());
      await audit(u.id, 'deal.created', 'deal', id, { vehicle: v.id, code }, ip);
      const ops = await qa(`SELECT id FROM users WHERE role='operations'`);
      for (const o of ops) await notify(o.id, `New ${B.type || 'enquiry'} ${code}`, `${v.make} ${v.model} — reconfirm availability with vendor.`);
      return json(res, 201, { deal_id: id, code, status: 'new_enquiry' });
    }
    if (seg[0] === 'deals' && seg[1] && seg[2] === 'documents' && req.method === 'GET') {
      const u = await needUser(req, res); if (!u) return;
      const d = await q(`SELECT * FROM deals WHERE id=?`, seg[1]); if (!d) return err(res, 404, 'Deal not found');
      const isParty = d.buyer_id === u.id || d.assigned_staff_id === u.id || D.STAFF_ROLES.includes(u.role) || (await vpFor(u.id) && (await vpFor(u.id)).org_id === d.vendor_org_id);
      if (!isParty) return err(res, 403, 'Not a participant in this deal');
      const documents = await qa(`SELECT id,kind,label,created_at FROM vehicle_media WHERE vehicle_id=? AND kind='document' ORDER BY created_at`, d.vehicle_id);
      const handover = await q(`SELECT * FROM handover_records WHERE deal_id=? ORDER BY created_at DESC LIMIT 1`, d.id);
      return json(res, 200, { documents, handover });
    }
    if (seg[0] === 'deals' && seg[1] && seg[2] === 'viewing-requests' && req.method === 'POST') {
      const u = await needUser(req, res); if (!u) return;
      const d = await q(`SELECT * FROM deals WHERE id=?`, seg[1]); if (!d) return err(res, 404, 'Deal not found');
      if (d.buyer_id !== u.id) return err(res, 403, 'Only the buyer on this deal can request a viewing');
      if (rateLimited('viewreq:' + u.id, 10, 600000)) return err(res, 429, 'Too many requests — please wait a few minutes');
      const id = uid('vw_');
      await run(`INSERT INTO viewings(id,deal_id,scheduled_at,location_text,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?)`, id, d.id, String(B.preferred_at || 'To be confirmed').slice(0, 30), String(B.location_text || '').slice(0, 200), 'requested', nowISO(), nowISO());
      for (const o of await qa(`SELECT id FROM users WHERE role IN ('operations','super_admin') AND status='active'`)) await notify(o.id, 'Viewing requested', `Buyer requested a viewing for deal ${d.code}${B.preferred_at ? ' — preferred ' + B.preferred_at : ''}.`);
      await audit(u.id, 'deal.viewing_requested', 'deal', d.id, {}, ip);
      return json(res, 201, { ok: true, viewing_id: id });
    }
    if (seg[0] === 'public' && seg[1] === 'dealers' && seg[2] && req.method === 'GET') {
      const agg = await q(`SELECT COUNT(*) reviews, ROUND(AVG(r.rating), 1) avg_rating FROM reviews r JOIN vehicles v ON v.id=r.vehicle_id WHERE v.vendor_org_id=? AND r.status='approved'`, seg[2]);
      const listings = (await q(`SELECT COUNT(*) n FROM vehicles WHERE vendor_org_id=? AND status='published'`, seg[2])).n;
      return json(res, 200, { org_id: seg[2], reviews: agg.reviews || 0, avg_rating: agg.avg_rating ? +agg.avg_rating : null, listings });
    }
    if (seg[0] === 'deals' && seg[1] && req.method === 'GET') {
      const u = await needUser(req, res); if (!u) return;
      const d = await q(`SELECT * FROM deals WHERE id=?`, seg[1]); if (!d) return err(res, 404, 'Deal not found');
      const isParty = d.buyer_id === u.id || d.assigned_staff_id === u.id || D.STAFF_ROLES.includes(u.role)
        || !!await q(`SELECT 1 FROM vendor_profiles vp WHERE vp.org_id=? AND vp.user_id=?`, d.vendor_org_id, u.id)
        || !!await q(`SELECT 1 FROM org_members m JOIN vendor_profiles vp ON vp.org_id=m.org_id WHERE vp.org_id=? AND m.user_id=?`, d.vendor_org_id, u.id);
      if (!isParty) return err(res, 403, 'Not a participant in this deal');
      const msgs = await qa(`SELECT * FROM messages WHERE deal_id=? AND (visibility='buyer_visible' OR ?<> 'buyer') ORDER BY created_at`, d.id, u.role);
      return json(res, 200, { deal: d, events: await qa(`SELECT * FROM deal_events WHERE deal_id=? ORDER BY created_at`, d.id), messages: msgs, offers: await qa(`SELECT * FROM offers WHERE deal_id=? ORDER BY created_at`, d.id), viewings: await qa(`SELECT * FROM viewings WHERE deal_id=? ORDER BY scheduled_at`, d.id) });
    }
    if (seg[0] === 'deals' && seg[2] === 'messages' && req.method === 'POST') {
      const u = await needUser(req, res); if (!u) return;
      const d = await q(`SELECT * FROM deals WHERE id=?`, seg[1]); if (!d) return err(res, 404, 'Deal not found');
      const visibility = D.STAFF_ROLES.includes(u.role) ? (B.visibility === 'internal' ? 'internal' : 'buyer_visible') : 'buyer_visible';
      await run(`INSERT INTO messages(id,deal_id,sender_id,visibility,body,created_at) VALUES(?,?,?,?,?,?)`, uid('msg_'), d.id, u.id, visibility, String(B.body || '').slice(0, 4000), nowISO());
      return json(res, 201, { ok: true });
    }
    if (seg[0] === 'deals' && seg[2] === 'offers' && req.method === 'POST') {
      const u = await needUser(req, res); if (!u) return;
      if (u.role === 'buyer' && u.verification_level < 1 && !DEMO_MODE) return err(res, 403, 'Level 1 verification required for offers');
      const d = await q(`SELECT * FROM deals WHERE id=?`, seg[1]); if (!d) return err(res, 404, 'Deal not found');
      const amount = nairaToKobo(B.amount_naira);
      if (!amount || amount <= 0) return err(res, 422, 'Offer amount required');
      const id = uid('off_');
      await run(`INSERT INTO offers(id,deal_id,author_id,author_role,kind,amount_kobo,expiry,conditions,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)`,
        id, d.id, u.id, u.role, B.kind === 'counter' ? 'counter' : 'offer', amount, B.expiry || '', B.conditions || '', 'open', nowISO());
      if (['offer_accepted'].includes(d.status) === false) await transitionDeal(d, d.status === 'offer_submitted' ? 'negotiation' : 'offer_submitted', u, 'offer ' + id);
      await audit(u.id, 'offer.created', 'deal', d.id, { amount_kobo: amount }, ip);
      return json(res, 201, { offer_id: id });
    }

    // ----- vendor -----
    if (route === 'vendor/profile' && req.method === 'GET') {
      const u = await needUser(req, res); if (!u) return;
      let vp = await vpFor(u.id);
      return json(res, 200, { profile: vp || null, vehicles: vp ? await qa(`SELECT * FROM vehicles WHERE vendor_org_id=? ORDER BY created_at DESC`, vp.org_id) : [] });
    }
    if (route === 'vendor/profile' && req.method === 'POST') {
      const u = await needUser(req, res); if (!u) return;
      let vp = await q(`SELECT * FROM vendor_profiles WHERE user_id=?`, u.id);
      if (!vp) {
        const orgId = uid('org_');
        await run(`INSERT INTO organisations(id,type,name,status,created_at,updated_at) VALUES(?,?,?,?,?,?)`, orgId, B.kind === 'dealer' ? 'dealer' : 'individual', B.legal_name || '', 'draft', nowISO(), nowISO());
        await run(`INSERT INTO vendor_profiles(id,org_id,user_id,kind,legal_name,phone,state,city,lga,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)`, uid('vp_'), orgId, u.id, B.kind || 'individual', B.legal_name || '', B.phone || '', B.state || 'Rivers', B.city || 'Port Harcourt', B.lga || '', nowISO(), nowISO());
        vp = await q(`SELECT * FROM vendor_profiles WHERE user_id=?`, u.id);
      }
      await run(`UPDATE vendor_profiles SET legal_name=?,phone=?,state=?,city=?,lga=?,bank_name=?,account_last4=?,agreement_accepted_at=?,updated_at=? WHERE id=?`,
        B.legal_name ?? vp.legal_name, B.phone ?? vp.phone, B.state ?? vp.state, B.city ?? vp.city, B.lga ?? vp.lga,
        B.bank_name ?? vp.bank_name, String(B.account_number || '').slice(-4), B.accept_agreement ? nowISO() : vp.agreement_accepted_at, nowISO(), vp.id);
      if (DEMO_MODE) { await run(`UPDATE vendor_profiles SET status='approved',bank_verified=1,updated_at=? WHERE id=?`, nowISO(), vp.id); }
      await audit(u.id, 'vendor.profile_update', 'vendor', vp.id, { demo_auto_approved: DEMO_MODE }, ip);
      return json(res, 200, { profile: await q(`SELECT * FROM vendor_profiles WHERE id=?`, vp.id) });
    }
    if (route === 'vendor/team' && req.method === 'GET') {
      const u = await needUser(req, res); if (!u) return;
      const vp = await vpFor(u.id); if (!vp) return err(res, 403, 'No vendor organisation for this account');
      return json(res, 200, { members: await qa(`SELECT m.*,u.role,u.display_name FROM org_members m LEFT JOIN users u ON u.id=m.user_id WHERE m.org_id=?`, vp.org_id) });
    }
    if (route === 'vendor/team/invite' && req.method === 'POST') {
      const u = await needUser(req, res, ['dealer_owner','vendor_individual','super_admin']); if (!u) return;
      const vp = await vpFor(u.id); if (!vp) return err(res, 403, 'No vendor organisation for this account');
      const email = String(B.email || '').toLowerCase().trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return err(res, 422, 'Valid staff email required');
      let member = await q(`SELECT * FROM users WHERE email=?`, email);
      if (!member) { const { salt, hash } = hashPassword(randomToken() + 'Aa1'); const mid = uid('u_');
        await run(`INSERT INTO users(id,email,phone,password_hash,salt,role,display_name,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)`, mid, email, B.phone || '', hash, salt, 'dealer_staff', B.display_name || email, nowISO(), nowISO());
        member = await q(`SELECT * FROM users WHERE id=?`, mid); }
      await run(`INSERT INTO org_members(id,org_id,user_id,email,role_in_org,status,created_at) VALUES(?,?,?,?,?,?,?)
           ON CONFLICT(org_id,email) DO UPDATE SET user_id=excluded.user_id,status='active'`,
        uid('mem_'), vp.org_id, member.id, email, B.role_in_org || 'staff', 'active', nowISO());
      await audit(u.id, 'vendor.team_invite', 'vendor', vp.id, { email }, ip);
      const __rcode = String(Math.floor(100000 + Math.random() * 900000));
      await run(`INSERT INTO otps(id,email,code_hash,purpose,expires_at,created_at) VALUES(?,?,?,?,?,?)`, uid('otp_'), email, sha256(__rcode), 'password_reset', new Date(Date.now() + 86400000).toISOString(), nowISO());
      await sendEmail({ to: email, subject: 'Your Delgra Autos dealer-portal invitation', text: `You were added to a dealer team on Delgra Autos (${email}). Set your password with this code (valid 24 hours): ${__rcode} — open the sign-in page, choose "Forgot password?", enter the code, then sign in and complete your profile. If you did not expect this, ignore this email.` });
      return json(res, 201, { ok: true, member_email: email, dev_code: IS_PROD ? undefined : __rcode, note: 'Invitation sent — the new member receives a password-reset code by email to set their password.' });
    }
    if (route === 'vendor/vehicles' && req.method === 'POST') {
      const u = await needUser(req, res); if (!u) return;
      let vp = await vpFor(u.id); if (!vp) return err(res, 403, 'Create a vendor profile first');
      const price = Math.round(+B.asking_price_naira * 100);
      if (!B.make || !B.model || !price) return err(res, 422, 'Make, model and asking price required');
      const id = uid('veh_');
      await run(`INSERT INTO vehicles(id,ownership_type,vendor_org_id,seller_of_record,make,model,year,trim,vin,engine_no,engine_size,body_type,seating,drivetrain,fuel,transmission,mileage,mileage_source,usage_category,origin,first_reg_year,known_owners,service_history,accident_history,repainting,repairs,known_faults,spare_key,state,city,lga,inspection_location,asking_price_kobo,negotiable,min_payout_kobo,description_public,features_json,status,created_by,created_at,updated_at)
           VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        id, 'third_party', vp.org_id, vp.legal_name, B.make, B.model, +B.year || null, B.trim || '', B.vin || '', B.engine_no || '', B.engine_size || '', B.body_type || '', +B.seating || null,
        B.drivetrain || '', B.fuel || '', B.transmission || '', +B.mileage || null, B.mileage_source || '', B.usage_category || '', B.origin || '', +B.first_reg_year || null,
        B.known_owners || '', B.service_history || '', B.accident_history || '', B.repainting || '', B.repairs || '', B.known_faults || '', B.spare_key ? 1 : 0,
        B.state || vp.state, B.city || vp.city, B.lga || '', B.inspection_location || '', price, B.negotiable === false ? 0 : 1,
        B.min_payout_naira ? Math.round(+B.min_payout_naira * 100) : null, B.description_public || '', JSON.stringify(B.features || []), 'draft', u.id, nowISO(), nowISO());
      await run(`INSERT INTO vehicle_status_events(id,vehicle_id,from_status,to_status,actor_id,created_at) VALUES(?,?,?,?,?,?)`, uid('vs_'), id, '', 'draft', u.id, nowISO());
      // attach any pre-uploaded media
      if (Array.isArray(B.media_ids)) for (const mid of B.media_ids) await run(`UPDATE vehicle_media SET vehicle_id=? WHERE id=?`, id, mid);
      if (B.video_url) await run(`INSERT INTO vehicle_media(id,vehicle_id,kind,visibility,label,external_url,created_at) VALUES(?,?,?,?,?,?,?)`, uid('med_'), id, 'video', 'public', 'Walkaround video', String(B.video_url).slice(0, 500), nowISO());
      await audit(u.id, 'vehicle.created_draft', 'vehicle', id, {}, ip);
      return json(res, 201, { vehicle_id: id, vin_check_advisory: B.vin ? D.vinCheckDigitOk(B.vin) : null });
    }
    if (seg[0] === 'vendor' && seg[1] === 'vehicles' && seg[2] && seg[3] === 'update' && req.method === 'POST') {
      const u = await needUser(req, res); if (!u) return;
      const vp = await vpFor(u.id); if (!vp) return err(res, 403, 'Create a vendor profile first');
      const v = await q(`SELECT * FROM vehicles WHERE id=?`, seg[2]); if (!v) return err(res, 404, 'Vehicle not found');
      if (v.vendor_org_id !== vp.org_id) return err(res, 403, 'You can only edit your own vehicles');
      if (!['draft', 'submitted'].includes(v.status)) return err(res, 422, 'Only draft or submitted vehicles can be edited — published listings go through staff review');
      const val = (k, cur, num) => (B[k] === undefined ? cur : (num ? (+B[k] || null) : B[k]));
      const price = B.asking_price_naira ? Math.round(+B.asking_price_naira * 100) : v.asking_price_kobo;
      await run(`UPDATE vehicles SET make=?,model=?,year=?,trim=?,vin=?,engine_no=?,engine_size=?,body_type=?,seating=?,drivetrain=?,fuel=?,transmission=?,mileage=?,mileage_source=?,usage_category=?,origin=?,known_owners=?,service_history=?,accident_history=?,repainting=?,repairs=?,known_faults=?,spare_key=?,state=?,city=?,lga=?,inspection_location=?,asking_price_kobo=?,negotiable=?,min_payout_kobo=?,description_public=?,updated_at=? WHERE id=?`,
        val('make', v.make), val('model', v.model), val('year', v.year, 1), val('trim', v.trim), val('vin', v.vin), val('engine_no', v.engine_no), val('engine_size', v.engine_size), val('body_type', v.body_type), val('seating', v.seating, 1), val('drivetrain', v.drivetrain), val('fuel', v.fuel), val('transmission', v.transmission), val('mileage', v.mileage, 1), val('mileage_source', v.mileage_source), val('usage_category', v.usage_category), val('origin', v.origin), val('known_owners', v.known_owners), val('service_history', v.service_history), val('accident_history', v.accident_history), val('repainting', v.repainting), val('repairs', v.repairs), val('known_faults', v.known_faults),
        B.spare_key === undefined ? v.spare_key : (B.spare_key ? 1 : 0), val('state', v.state), val('city', v.city), val('lga', v.lga), val('inspection_location', v.inspection_location), price,
        B.negotiable === undefined ? v.negotiable : (B.negotiable === false ? 0 : 1), B.min_payout_naira === undefined ? v.min_payout_kobo : (B.min_payout_naira ? Math.round(+B.min_payout_naira * 100) : null), val('description_public', v.description_public), nowISO(), v.id);
      if (price < v.asking_price_kobo) { for (const s of await qa(`SELECT user_id FROM saved_vehicles WHERE vehicle_id=?`, v.id)) if (s.user_id !== u.id) await notify(s.user_id, 'Price drop on a saved car', `The ${v.year} ${v.make} ${v.model} you saved dropped to ₦${Math.round(price / 100).toLocaleString('en-NG')}.`); }
      await audit(u.id, 'vehicle.updated_draft', 'vehicle', v.id, {}, ip);
      return json(res, 200, { ok: true, vehicle_id: v.id });
    }
    if (seg[0] === 'vendor' && seg[1] === 'vehicles' && seg[2] && seg[3] === 'submit' && req.method === 'POST') {
      const u = await needUser(req, res); if (!u) return;
      const v = await q(`SELECT * FROM vehicles WHERE id=?`, seg[2]); if (!v) return err(res, 404, 'Vehicle not found');
      if (!await transitionVehicle(v, 'submitted', u, 'vendor submit', res)) return;
      return json(res, 200, { ok: true, status: 'submitted' });
    }
    if (route === 'vendor/plan' && req.method === 'GET') {
      const u = await needUser(req, res, ['dealer_owner', 'vendor_individual', 'dealer_staff']); if (!u) return;
      const vp = await vpFor(u.id); if (!vp) return err(res, 404, 'Dealer profile not found');
      return json(res, 200, { org_id: vp.org_id, plan: await planForOrg(vp.org_id), plans: PLANS, purchases: await qa(`SELECT * FROM plan_purchases WHERE org_id=? ORDER BY created_at DESC LIMIT 20`, vp.org_id) });
    }
    if (route === 'vendor/plan/purchase' && req.method === 'POST') {
      const u = await needUser(req, res, ['dealer_owner', 'vendor_individual']); if (!u) return;
      const vp = await vpFor(u.id); if (!vp) return err(res, 404, 'Dealer profile not found');
      const plan = String(B.plan || ''); if (!PLANS[plan]) return err(res, 422, 'Unknown plan');
      const id = uid('pp_'); const price = PLANS[plan].price_kobo;
      await run(`INSERT INTO plan_purchases(id,org_id,plan,amount_kobo,status,provider,provider_ref,auto_renew,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)`, id, vp.org_id, plan, price, 'created', B.provider || 'manual', '', (B.auto_renew ? 1 : 0), u.id, nowISO(), nowISO());
      if (price === 0) { await activatePlan({ id, org_id: vp.org_id, plan }, '', u.id); return json(res, 201, { ok: true, purchase_id: id, activated: true, plan }); }
      let gw = null; const autoRenew = !!B.auto_renew;
      if (B.provider === 'paystack' || B.provider === 'flutterwave') {
        let planCode = null;
        if (autoRenew) { const gp = await createGatewayPlan({ provider: B.provider, name: 'Delgra ' + plan, amountKobo: price }); if (gp.ok) planCode = gp.plan_code; }
        gw = await initializePayment({ provider: B.provider, amountKobo: price, email: u.email, reference: id, callbackUrl: B.callback_url || '', planCode });
        if (gw.ok) await run(`UPDATE plan_purchases SET provider=?, provider_ref=?, auto_renew=?, gateway_plan_code=?, updated_at=? WHERE id=?`, B.provider, id, autoRenew ? 1 : 0, planCode || '', nowISO(), id);
      }
      return json(res, 201, { ok: true, purchase_id: id, amount_kobo: price, plan, status: 'pending_confirmation', authorization_url: gw?.ok ? gw.authorization_url : null, gateway_error: gw && !gw.ok ? gw.error : null, message: 'Plan reserved. Complete payment with the gateway link, or our finance team confirms your bank transfer — the plan activates on confirmation.' });
    }
    if (seg[0] === 'vendor' && seg[1] === 'vehicles' && seg[2] && seg[3] === 'publish' && req.method === 'POST') {
      const u = await needUser(req, res); if (!u) return;
      const v = await q(`SELECT * FROM vehicles WHERE id=?`, seg[2]); if (!v) return err(res, 404, 'Vehicle not found');
      const vp = await vpFor(u.id);
      if (!vp || (v.vendor_org_id && v.vendor_org_id !== vp.org_id)) return err(res, 403, 'You can only publish your own vehicles');
      const limitErr = await publishLimitError(v); if (limitErr) return err(res, 422, limitErr);
      if (!DEMO_MODE) return err(res, 422, 'Strict mode: vehicles publish after inspection approval by admin.');
      await run(`UPDATE vehicles SET status='published',featured=?,last_confirmed_at=?,updated_at=? WHERE id=?`, (B.featured && planForOrg(v.vendor_org_id).featured) ? 1 : (v.featured ? 1 : 0), nowISO(), nowISO(), v.id);
      await run(`INSERT INTO vehicle_status_events(id,vehicle_id,from_status,to_status,actor_id,note,created_at) VALUES(?,?,?,?,?,?,?)`, uid('vs_'), v.id, v.status, 'published', u.id, 'Vendor publish (storefront)', nowISO());
      await run(`INSERT INTO availability_confirmations(id,vehicle_id,confirmed_by,result,source,created_at) VALUES(?,?,?,?,?,?)`, uid('av_'), v.id, u.id, 'available','vendor_portal', nowISO());
      await audit(u.id, 'vehicle.vendor_publish', 'vehicle', v.id, {}, ip);
      return json(res, 200, { ok: true, status: 'published' });
    }
    if (seg[0] === 'vendor' && seg[1] === 'vehicles' && seg[2] && seg[3] === 'availability' && req.method === 'POST') {
      const u = await needUser(req, res); if (!u) return;
      const v = await q(`SELECT * FROM vehicles WHERE id=?`, seg[2]); if (!v) return err(res, 404, 'Vehicle not found');
      await run(`INSERT INTO availability_confirmations(id,vehicle_id,confirmed_by,result,source,note,created_at) VALUES(?,?,?,?,?,?,?)`, uid('av_'), v.id, u.id, B.result || 'available', B.source || 'vendor_portal', B.note || '', nowISO());
      await run(`UPDATE vehicles SET last_confirmed_at=?,updated_at=? WHERE id=?`, nowISO(), nowISO(), v.id);
      if (v.status === 'confirmation_due' && (B.result || 'available') === 'available') await transitionVehicle({ ...v, status: 'confirmation_due' }, 'published', u, 'availability reconfirmed', res);
      return json(res, 200, { ok: true, last_confirmed_at: nowISO() });
    }

    // ----- inspector -----
    if (route === 'inspector/assignments' && req.method === 'GET') {
      const u = await needUser(req, res, ['inspector']); if (!u) return;
      return json(res, 200, { inspections: await qa(`SELECT i.*,v.make,v.model,v.year,v.status vstatus FROM inspections i JOIN vehicles v ON v.id=i.vehicle_id WHERE i.inspector_id=? ORDER BY i.created_at DESC`, u.id) });
    }
    if (seg[0] === 'inspections' && seg[1] && req.method === 'GET') {
      const u = await needUser(req, res, ['inspector','listing_manager','operations','super_admin','auditor']); if (!u) return;
      const i = await q(`SELECT * FROM inspections WHERE id=?`, seg[1]); if (!i) return err(res, 404, 'Inspection not found');
      if (u.role === 'inspector' && i.inspector_id !== u.id) return err(res, 403, 'Assigned inspector only');
      return json(res, 200, { inspection: i, checklist: safeJson(i.checklist_json, {}), vehicle: await q(`SELECT * FROM vehicles WHERE id=?`, i.vehicle_id) });
    }
    if (seg[0] === 'inspections' && seg[1] && seg[2] === 'submit' && req.method === 'POST') {
      const u = await needUser(req, res, ['inspector']); if (!u) return;
      const i = await q(`SELECT * FROM inspections WHERE id=?`, seg[1]); if (!i) return err(res, 404, 'Inspection not found');
      if (i.inspector_id !== u.id) return err(res, 403, 'Assigned inspector only');
      if (i.status === 'submitted') return err(res, 422, 'Already submitted — amendments create a new version via listing manager');
      if (!D.INSPECTION_OUTCOMES.includes(B.outcome)) return err(res, 422, 'Valid outcome required');
      await run(`UPDATE inspections SET status='submitted',outcome=?,odometer=?,checklist_json=?,limitations=?,diagnostic_notes=?,location_text=?,inspected_at=?,updated_at=? WHERE id=?`,
        B.outcome, +B.odometer || null, JSON.stringify(B.checklist || {}), B.limitations || '', B.diagnostic_notes || '', B.location_text || '', nowISO(), nowISO(), i.id);
      const v = await q(`SELECT * FROM vehicles WHERE id=?`, i.vehicle_id);
      if (v && v.status === 'inspection_scheduled') await transitionVehicle(v, 'inspection_submitted', u, 'inspection submitted', res);
      if (v && B.outcome === 'fail' && v.status === 'inspection_submitted') await transitionVehicle({ ...v, status: 'inspection_submitted' }, 'inspection_failed', u, 'inspection fail', res);
      await audit(u.id, 'inspection.submitted', 'inspection', i.id, { outcome: B.outcome }, ip);
      return json(res, 200, { ok: true });
    }

    // ----- admin: vehicles / inspections / publication -----
    if (route === 'admin/vehicles' && req.method === 'GET') {
      const u = await needUser(req, res, ['listing_manager','operations','super_admin','auditor','finance']); if (!u) return;
      const st = P.get('status');
      const rows = st ? await qa(`SELECT * FROM vehicles WHERE status=? ORDER BY created_at DESC LIMIT 100`, st) : await qa(`SELECT * FROM vehicles ORDER BY created_at DESC LIMIT 100`);
      return json(res, 200, { vehicles: await Promise.all(rows.map(async (v) => ({ ...v, blockers: await gateCheck(v), media: await qa(`SELECT id,kind,visibility,label FROM vehicle_media WHERE vehicle_id=?`, v.id) }))) });
    }
    if (seg[0] === 'admin' && seg[1] === 'vehicles' && seg[2] && seg[3] === 'schedule-inspection' && req.method === 'POST') {
      const u = await needUser(req, res, ['listing_manager','operations','super_admin']); if (!u) return;
      const v = await q(`SELECT * FROM vehicles WHERE id=?`, seg[2]); if (!v) return err(res, 404, 'Vehicle not found');
      const inspId = uid('insp_');
      await run(`INSERT INTO inspections(id,vehicle_id,inspector_id,status,created_at,updated_at) VALUES(?,?,?,?,?,?)`, inspId, v.id, B.inspector_id || null, 'assigned', nowISO(), nowISO());
      // vehicle submitted -> inspection_scheduled (or re-schedule from failed/under_review paths allowed by state machine)
      const cur = await q(`SELECT * FROM vehicles WHERE id=?`, v.id);
      if (cur.status === 'submitted' || cur.status === 'inspection_failed' || cur.status === 'under_review') await transitionVehicle(cur, 'inspection_scheduled', u, 'inspection scheduled ' + inspId, res);
      await audit(u.id, 'inspection.assigned', 'vehicle', v.id, { inspection: inspId }, ip);
      return json(res, 201, { inspection_id: inspId });
    }
    if (seg[0] === 'admin' && seg[1] === 'vehicles' && seg[2] && seg[3] === 'review' && req.method === 'POST') {
      const u = await needUser(req, res, ['listing_manager','super_admin']); if (!u) return;
      const v = await q(`SELECT * FROM vehicles WHERE id=?`, seg[2]); if (!v) return err(res, 404, 'Vehicle not found');
      const insp = await q(`SELECT * FROM inspections WHERE vehicle_id=? ORDER BY version DESC LIMIT 1`, v.id);
      if (B.action === 'review-inspection' && insp) {
        await run(`UPDATE inspections SET review_status='reviewed',reviewed_by=?,updated_at=? WHERE id=?`, u.id, nowISO(), insp.id);
        const cur = await q(`SELECT * FROM vehicles WHERE id=?`, v.id);
        if (cur.status === 'inspection_submitted') await transitionVehicle(cur, 'under_review', u, 'inspection reviewed', res);
        return json(res, 200, { ok: true });
      }
      if (B.action === 'approve') {
        const blockers = await gateCheck(v);
        if (blockers.length) return err(res, 422, 'Cannot approve yet', { blockers });
        if (v.status !== 'under_review') { // allow approve from inspection_submitted only after review step
          return err(res, 422, `Vehicle must be under_review (currently ${v.status}). Review the inspection first.`);
        }
        await transitionVehicle(v, 'approved', u, 'approved for publication', res);
        return json(res, 200, { ok: true });
      }
      if (B.action === 'publish') { const le = await publishLimitError(v); if (le) return err(res, 422, le); }
      if (B.action === 'publish' && DEMO_MODE) {
        await run(`UPDATE vehicles SET status='published',featured=?,updated_at=? WHERE id=?`, (B.featured && planForOrg(v.vendor_org_id).featured) ? 1 : 0, nowISO(), v.id);
        await run(`INSERT INTO vehicle_status_events(id,vehicle_id,from_status,to_status,actor_id,note,created_at) VALUES(?,?,?,?,?,?,?)`, uid('vs_'), v.id, v.status, 'published', u.id, 'DEMO_MODE publish (prototype)', nowISO());
        await run(`INSERT INTO availability_confirmations(id,vehicle_id,confirmed_by,result,source,created_at) VALUES(?,?,?,?,?,?)`, uid('av_'), v.id, u.id, 'available','demo_publish', nowISO());
        await audit(u.id, 'vehicle.demo_publish_bypass', 'vehicle', v.id, {}, ip);
        return json(res, 200, { ok: true, demo_bypass: true });
      }
      if (B.action === 'publish') {
        const blockers = await gateCheck(v);
        if (blockers.length) return err(res, 422, 'Publication gate not met', { blockers });
        const cur = await q(`SELECT * FROM vehicles WHERE id=?`, v.id);
        if (cur.status !== 'approved') return err(res, 422, `Vehicle must be approved first (currently ${cur.status})`);
        await run(`INSERT INTO availability_confirmations(id,vehicle_id,confirmed_by,result,source,created_at) VALUES(?,?,?,?,?,?)`, uid('av_'), v.id, u.id, 'available', 'admin_publish', nowISO());
        await run(`UPDATE vehicles SET featured=? WHERE id=?`, (B.featured && planForOrg(cur.vendor_org_id).featured) ? 1 : 0, cur.id);
        await transitionVehicle(cur, 'published', u, 'published', res);
        return json(res, 200, { ok: true });
      }
      if (B.action === 'reject') { const cur = await q(`SELECT * FROM vehicles WHERE id=?`, v.id); await transitionVehicle(cur, 'rejected', u, B.note || 'rejected', res); return json(res, 200, { ok: true }); }
      return err(res, 422, 'Unknown review action');
    }
    if (seg[0] === 'admin' && seg[1] === 'vendors' && seg[2] && req.method === 'POST') {
      const u = await needUser(req, res, ['listing_manager','super_admin','operations']); if (!u) return;
      const vp = await q(`SELECT * FROM vendor_profiles WHERE id=?`, seg[2]); if (!vp) return err(res, 404, 'Vendor not found');
      await run(`UPDATE vendor_profiles SET status=?,bank_verified=?,updated_at=? WHERE id=?`, B.status || vp.status, B.bank_verified ? 1 : vp.bank_verified, nowISO(), vp.id);
      await audit(u.id, 'vendor.admin_update', 'vendor', vp.id, { status: B.status }, ip);
      return json(res, 200, { ok: true });
    }
    if (route === 'admin/vendors' && req.method === 'GET') {
      const u = await needUser(req, res, ['listing_manager','operations','super_admin','auditor']); if (!u) return;
      return json(res, 200, { vendors: await qa(`SELECT vp.*,o.name org_name FROM vendor_profiles vp LEFT JOIN organisations o ON o.id=vp.org_id ORDER BY vp.created_at DESC`) });
    }

    // ----- admin: deals / viewings / offers acceptance -----
    if (route === 'admin/deals' && req.method === 'GET') {
      const u = await needUser(req, res, [...D.STAFF_ROLES]); if (!u) return;
      const st = P.get('status');
      const deals = st ? await qa(`SELECT d.*,v.make,v.model,v.asking_price_kobo,v.ownership_type FROM deals d JOIN vehicles v ON v.id=d.vehicle_id WHERE d.status=? ORDER BY d.created_at DESC LIMIT 100`, st)
        : await qa(`SELECT d.*,v.make,v.model,v.asking_price_kobo,v.ownership_type FROM deals d JOIN vehicles v ON v.id=d.vehicle_id ORDER BY d.created_at DESC LIMIT 100`);
      return json(res, 200, { deals });
    }
    if (seg[0] === 'deals' && seg[2] && seg[3] === 'delivery' && req.method === 'POST') {
      const u = await needUser(req, res, ['operations', 'super_admin', 'dealer_owner', 'vendor_individual']); if (!u) return;
      const d = await q(`SELECT * FROM deals WHERE id=?`, seg[2]); if (!d) return err(res, 404, 'Deal not found');
      const vp = await vpFor(u.id); const isStaff = ['operations', 'super_admin'].includes(u.role);
      if (!isStaff && (!vp || vp.org_id !== d.vendor_org_id)) return err(res, 403, 'Only operations or the selling dealer can update delivery');
      const status = String(B.status || ''); if (!['dispatched', 'in_transit', 'delivered'].includes(status)) return err(res, 422, 'Status must be dispatched, in_transit or delivered');
      await run(`UPDATE deals SET delivery_status=?, delivery_note=?, updated_at=? WHERE id=?`, status, String(B.note || '').slice(0, 500), nowISO(), d.id);
      await run(`INSERT INTO deal_events(id,deal_id,actor_id,action,note,created_at) VALUES(?,?,?,?,?,?)`, uid('de_'), d.id, u.id, 'delivery:' + status, String(B.note || '').slice(0, 500), nowISO());
      await audit(u.id, 'deal.delivery', 'deal', d.id, { status }, ip);
      return json(res, 200, { ok: true, delivery_status: status });
    }
    if (seg[0] === 'admin' && seg[1] === 'deals' && seg[2] && seg[3] === 'transition' && req.method === 'POST') {
      const u = await needUser(req, res, ['operations','listing_manager','super_admin','support']); if (!u) return;
      const d = await q(`SELECT * FROM deals WHERE id=?`, seg[2]); if (!d) return err(res, 404, 'Deal not found');
      if (B.assign_staff_id) await run(`UPDATE deals SET assigned_staff_id=? WHERE id=?`, B.assign_staff_id, d.id);
      // Enquiry-time reconfirmation gate: viewing/offer/payment progression needs fresh confirmation.
      if (['viewing_scheduled','offer_submitted','payment_pending'].includes(B.to) && !DEMO_MODE) {
        const last = (await q(`SELECT created_at c FROM availability_confirmations WHERE vehicle_id=? ORDER BY created_at DESC LIMIT 1`, d.vehicle_id))?.c;
        if (!last || D.confirmationDue(last)) return err(res, 422, 'Fresh vendor availability reconfirmation required before progression (PRD §13)', { last_confirmed_at: last });
      }
      if (!await transitionDeal(d, B.to, u, B.note || '')) return err(res, 422, `Deal cannot move ${d.status} → ${B.to}`);
      return json(res, 200, { ok: true, status: B.to });
    }
    if (seg[0] === 'admin' && seg[1] === 'deals' && seg[2] && seg[3] === 'confirm-availability' && req.method === 'POST') {
      const u = await needUser(req, res, ['operations','listing_manager','super_admin']); if (!u) return;
      const d = await q(`SELECT * FROM deals WHERE id=?`, seg[2]); if (!d) return err(res, 404, 'Deal not found');
      await run(`INSERT INTO availability_confirmations(id,vehicle_id,confirmed_by,result,source,note,created_at) VALUES(?,?,?,?,?,?,?)`, uid('av_'), d.vehicle_id, u.id, B.result || 'available', B.source || 'ops_phone', B.note || '', nowISO());
      await run(`UPDATE vehicles SET last_confirmed_at=?,updated_at=? WHERE id=?`, nowISO(), nowISO(), d.vehicle_id);
      return json(res, 200, { ok: true });
    }
    if (seg[0] === 'admin' && seg[1] === 'deals' && seg[2] && seg[3] === 'viewings' && req.method === 'POST') {
      const u = await needUser(req, res, ['operations','support','super_admin']); if (!u) return;
      const d = await q(`SELECT * FROM deals WHERE id=?`, seg[2]); if (!d) return err(res, 404, 'Deal not found');
      const id = uid('view_');
      await run(`INSERT INTO viewings(id,deal_id,scheduled_at,location_text,location_private,assigned_staff_id,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)`,
        id, d.id, B.scheduled_at, B.location_text || '', B.location_private || '', B.assigned_staff_id || u.id, 'scheduled', nowISO(), nowISO());
      if (d.status === 'qualified') await transitionDeal(d, 'viewing_scheduled', u, 'viewing booked');
      return json(res, 201, { viewing_id: id });
    }
    if (seg[0] === 'admin' && seg[1] === 'deals' && seg[2] && seg[3] === 'viewing-attendance' && req.method === 'POST') {
      const u = await needUser(req, res, ['operations','support','super_admin']); if (!u) return;
      await run(`UPDATE viewings SET attendance=?,feedback=?,status=?,updated_at=? WHERE id=?`, B.attendance || '', B.feedback || '', B.attendance === 'attended' ? 'completed' : 'scheduled', nowISO(), B.viewing_id);
      const d = await q(`SELECT * FROM deals WHERE id=?`, seg[2]);
      if (d && B.attendance === 'attended' && d.status === 'viewing_scheduled') await transitionDeal(d, 'viewed', u, 'viewing attended');
      return json(res, 200, { ok: true });
    }
    if (seg[0] === 'admin' && seg[1] === 'deals' && seg[2] && seg[3] === 'commercial-lock' && req.method === 'POST') {
      const u = await needUser(req, res, ['operations','finance','super_admin']); if (!u) return;
      const d = await q(`SELECT * FROM deals WHERE id=?`, seg[2]); if (!d) return err(res, 404, 'Deal not found');
      const v = await q(`SELECT * FROM vehicles WHERE id=?`, d.vehicle_id);
      const amt = (x) => Math.round(+x * 100);
      const lock = { buyerPriceKobo: amt(B.buyer_price_naira), vendorPayoutKobo: v.ownership_type === 'third_party' ? amt(B.vendor_payout_naira) : 0, companyFeeKobo: amt(B.company_fee_naira || 0), directKobo: amt(B.direct_naira || 0), taxKobo: amt(B.tax_naira || 0) };
      if (v.ownership_type === 'company_owned') {
        // Owned stock: buyer price is company sale revenue. Payout/commission split does not apply;
        // costs live in ledger entries. Lock records price + terms version only.
        if (!lock.buyerPriceKobo) return err(res, 422, 'Buyer price required for owned-stock lock');
        lock.vendorPayoutKobo = 0; lock.companyFeeKobo = 0;
      } else if (!D.lockReconciles(lock)) return err(res, 422, 'Commercial lock does not reconcile: buyer price must equal vendor payout + company fee + direct + tax (kobo-exact).', { lock });
      const ver = ((await q(`SELECT MAX(version) m FROM commercial_agreements WHERE deal_id=?`, d.id))?.m || 0) + 1;
      await run(`UPDATE commercial_agreements SET status='superseded' WHERE deal_id=? AND status='locked'`, d.id);
      const id = uid('lock_');
      await run(`INSERT INTO commercial_agreements(id,deal_id,vehicle_id,ownership_type,buyer_price_kobo,vendor_payout_kobo,company_fee_kobo,direct_kobo,tax_kobo,expiry,status,version,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        id, d.id, v.id, v.ownership_type, lock.buyerPriceKobo, lock.vendorPayoutKobo || null, lock.companyFeeKobo, lock.directKobo, lock.taxKobo, B.expiry || '', 'locked', ver, u.id, nowISO());
      await qa(`UPDATE offers SET status='accepted' WHERE deal_id=? AND status='open'`, d.id);
      if (['offer_submitted','negotiation'].includes(d.status)) await transitionDeal(d, 'offer_accepted', u, 'commercial lock ' + id);
      await audit(u.id, 'deal.commercial_lock', 'deal', d.id, { lock_id: id, version: ver }, ip);
      return json(res, 201, { lock_id: id, version: ver });
    }

    // ----- finance: payment intents (orchestration ONLY; no custody) -----
    if (seg[0] === 'admin' && seg[1] === 'deals' && seg[2] && seg[3] === 'payment-intents' && req.method === 'POST') {
      const u = await needUser(req, res, ['finance','operations','super_admin']); if (!u) return;
      const d = await q(`SELECT * FROM deals WHERE id=?`, seg[2]); if (!d) return err(res, 404, 'Deal not found');
      const lock = await q(`SELECT * FROM commercial_agreements WHERE deal_id=? AND status='locked' ORDER BY version DESC LIMIT 1`, d.id);
      if (!lock) return err(res, 422, 'No locked commercial terms — accept an offer and lock terms before any payment instruction');
      const id = uid('pay_');
      await run(`INSERT INTO payment_intents(id,deal_id,provider,provider_ref,amount_kobo,currency,purpose,beneficiary_type,status,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`,
        id, d.id, 'manual_bank_verification', B.provider_ref || '', lock.buyer_price_kobo, 'NGN', B.purpose || 'vehicle_purchase', d.ownership_type === 'company_owned' ? 'company_owned_sale' : 'vendor_via_provider', 'created', u.id, nowISO(), nowISO());
      if (d.status === 'offer_accepted') await transitionDeal(d, 'payment_pending', u, 'payment intent ' + id);
      await audit(u.id, 'payment.intent_created', 'deal', d.id, { payment: id, note: 'orchestration only, no custody' }, ip);
      return json(res, 201, { payment_id: id, amount_kobo: lock.buyer_price_kobo, warning: 'Funds must move via the validated bank/provider route outside this app. This system never holds buyer money.' });
    }
    if (seg[0] === 'payments' && seg[2] === 'gateway-link' && req.method === 'POST') {
      const u = await needUser(req, res); if (!u) return;
      const pay = await q(`SELECT * FROM payment_intents WHERE id=?`, seg[1]); if (!pay) return err(res, 404, 'Payment not found');
      const deal = await q(`SELECT * FROM deals WHERE id=?`, pay.deal_id);
      if (!(deal && deal.buyer_id === u.id) && !D.STAFF_ROLES.includes(u.role)) return err(res, 403, 'Only the buyer or finance staff can open the payment link');
      const provider = B.provider === 'flutterwave' ? 'flutterwave' : 'paystack';
      const gw = await initializePayment({ provider, amountKobo: pay.amount_kobo, email: u.email, reference: pay.id, callbackUrl: B.callback_url || '' });
      if (!gw.ok) return err(res, 503, gw.error);
      await run(`UPDATE payment_intents SET provider=?, provider_ref=?, updated_at=? WHERE id=?`, provider, pay.id, nowISO(), pay.id);
      await audit(u.id, 'payment.gateway_link', 'payment', pay.id, { provider }, ip);
      return json(res, 200, { ok: true, provider, authorization_url: gw.authorization_url, reference: pay.id });
    }
    if (seg[0] === 'admin' && seg[1] === 'payments' && seg[2] && seg[3] === 'confirm' && req.method === 'POST') {
      const u = await needUser(req, res, ['finance','super_admin']); if (!u) return;
      const p = await q(`SELECT * FROM payment_intents WHERE id=?`, seg[2]); if (!p) return err(res, 404, 'Payment not found');
      if (!B.provider_ref) return err(res, 422, 'Provider/bank confirmation reference required — screenshots are NOT proof');
      if (!D.canTransitionPayment(p.status, 'provider_confirmed')) return err(res, 422, `Payment cannot be confirmed from ${p.status}`);
      await applyProviderConfirmed(p, B.provider_ref, u.id);
      return json(res, 200, { ok: true, status: 'provider_confirmed' });
    }
    if (seg[0] === 'admin' && seg[1] === 'payments' && seg[2] && seg[3] === 'reconcile' && req.method === 'POST') {
      const u = await needUser(req, res, ['finance','super_admin']); if (!u) return;
      const p = await q(`SELECT * FROM payment_intents WHERE id=?`, seg[2]); if (!p) return err(res, 404, 'Payment not found');
      if (!D.canTransitionPayment(p.status, 'reconciled')) return err(res, 422, `Cannot reconcile from ${p.status}`);
      await run(`UPDATE payment_intents SET status='reconciled',updated_at=? WHERE id=?`, nowISO(), p.id);
      const d = await q(`SELECT * FROM deals WHERE id=?`, p.deal_id);
      if (d && d.status === 'payment_pending') await transitionDeal(d, 'payment_confirmed', u, 'payment reconciled');
      return json(res, 200, { ok: true });
    }
    if (seg[0] === 'admin' && seg[1] === 'deals' && seg[2] && seg[3] === 'settle' && req.method === 'POST') {
      const u = await needUser(req, res, ['finance','super_admin']); if (!u) return;
      const d = await q(`SELECT * FROM deals WHERE id=?`, seg[2]); if (!d) return err(res, 404, 'Deal not found');
      const lock = await q(`SELECT * FROM commercial_agreements WHERE deal_id=? AND status='locked' ORDER BY version DESC LIMIT 1`, d.id);
      if (!lock) return err(res, 422, 'No locked commercial terms for this deal');
      const pay = await q(`SELECT * FROM payment_intents WHERE deal_id=? ORDER BY created_at DESC LIMIT 1`, d.id);
      if (!pay || !['provider_confirmed','reconciled','settlement_eligible'].includes(pay.status)) return err(res, 422, 'Settlement needs a provider-confirmed, reconciled payment first');
      const id = uid('set_');
      await run(`INSERT INTO settlements(id,deal_id,payment_intent_id,vendor_payable_kobo,company_fee_kobo,status,prepared_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)`,
        id, d.id, pay.id, lock.vendor_payout_kobo || 0, lock.company_fee_kobo, 'prepared', u.id, nowISO(), nowISO());
      await audit(u.id, 'settlement.prepared', 'deal', d.id, { settlement: id }, ip);
      return json(res, 201, { settlement_id: id, vendor_payable_kobo: lock.vendor_payout_kobo || 0, company_fee_kobo: lock.company_fee_kobo });
    }
    if (seg[0] === 'admin' && seg[1] === 'settlements' && seg[2] && seg[3] === 'approve' && req.method === 'POST') {
      const u = await needUser(req, res, ['finance','super_admin']); if (!u) return;
      const s = await q(`SELECT * FROM settlements WHERE id=?`, seg[2]); if (!s) return err(res, 404, 'Settlement not found');
      if (s.status !== 'prepared') return err(res, 422, 'Settlement is not awaiting approval');
      if (s.prepared_by === u.id && !DEMO_MODE) return err(res, 422, 'Maker-checker: a second finance officer must approve');
      await run(`UPDATE settlements SET status='approved',approved_by=?,updated_at=? WHERE id=?`, u.id, nowISO(), s.id);
      if (s.payment_intent_id) await run(`UPDATE payment_intents SET status='settlement_eligible',updated_at=? WHERE id=? AND status IN ('provider_confirmed','reconciled')`, nowISO(), s.payment_intent_id);
      await audit(u.id, 'settlement.approved', 'settlement', s.id, { demo_single_approval: DEMO_MODE && s.prepared_by === u.id }, ip);
      return json(res, 200, { ok: true });
    }
    if (seg[0] === 'admin' && seg[1] === 'settlements' && seg[2] && seg[3] === 'complete' && req.method === 'POST') {
      const u = await needUser(req, res, ['finance','super_admin']); if (!u) return;
      const s = await q(`SELECT * FROM settlements WHERE id=?`, seg[2]); if (!s) return err(res, 404, 'Settlement not found');
      if (s.status !== 'approved') return err(res, 422, 'Approve the settlement before completing it');
      if (!B.provider_ref) return err(res, 422, 'Bank/provider settlement reference required');
      await run(`UPDATE settlements SET status='settled',provider_ref=?,updated_at=? WHERE id=?`, B.provider_ref, nowISO(), s.id);
      if (s.payment_intent_id) await run(`UPDATE payment_intents SET status='settled',updated_at=? WHERE id=?`, nowISO(), s.payment_intent_id);
      await audit(u.id, 'settlement.completed', 'settlement', s.id, { ref: B.provider_ref }, ip);
      return json(res, 200, { ok: true });
    }
    if (seg[0] === 'admin' && seg[1] === 'payments' && seg[2] && seg[3] === 'refund' && req.method === 'POST') {
      const u = await needUser(req, res, ['finance','super_admin']); if (!u) return;
      const p = await q(`SELECT * FROM payment_intents WHERE id=?`, seg[2]); if (!p) return err(res, 404, 'Payment not found');
      const amt = B.amount_naira ? nairaToKobo(B.amount_naira) : p.amount_kobo;
      if (!amt || amt > p.amount_kobo) return err(res, 422, 'Refund amount must be >0 and no more than the payment');
      const caseId = uid('case_');
      await run(`INSERT INTO support_cases(id,deal_id,type,status,owner_id,severity,summary,evidence_note,approved_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)`,
        caseId, p.deal_id, B.reason || 'refund', 'open', u.id, 'high', `Refund of ${amt} kobo requested`, B.evidence_note || B.provider_ref || '', u.id, nowISO(), nowISO());
      let gatewayRefund = null;
      if (p.provider === 'paystack' || p.provider === 'flutterwave') {
        const gr = await refundPayment({ provider: p.provider, reference: p.provider_ref || p.id, amountKobo: amt, reason: B.reason || 'customer_return' });
        if (gr.ok) gatewayRefund = gr;
        else if (gr.configured) return err(res, 502, 'Gateway refund failed: ' + gr.error + ' — retry, or refund manually via the provider dashboard');
      }
      await run(`UPDATE payment_intents SET status='refund_pending',updated_at=? WHERE id=?`, nowISO(), p.id);
      await run(`INSERT INTO ledger_entries(id,deal_id,account,amount_kobo,memo,created_by,created_at) VALUES(?,?,?,?,?,?,?)`, uid('led_'), p.deal_id, 'refund', -amt, `Refund ${B.reason || ''} case ${caseId}`, u.id, nowISO());
      await audit(u.id, 'payment.refund_initiated', 'payment', p.id, { amount_kobo: amt, case: caseId }, ip);
      return json(res, 201, { ok: true, case_id: caseId, status: 'refund_pending', gateway_refund: gatewayRefund ? { provider: p.provider, ref: gatewayRefund.ref } : null });
    }
    if (seg[0] === 'admin' && seg[1] === 'payments' && seg[2] && seg[3] === 'refund-complete' && req.method === 'POST') {
      const u = await needUser(req, res, ['finance','super_admin']); if (!u) return;
      const p = await q(`SELECT * FROM payment_intents WHERE id=?`, seg[2]); if (!p) return err(res, 404, 'Payment not found');
      if (p.status !== 'refund_pending') return err(res, 422, 'No refund is pending for this payment');
      const led = await q(`SELECT ABS(amount_kobo) amt FROM ledger_entries WHERE deal_id=? AND account='refund' ORDER BY created_at DESC LIMIT 1`, p.deal_id);
      const full = !led || led.amt >= p.amount_kobo;
      await run(`UPDATE payment_intents SET status=?,updated_at=? WHERE id=?`, full ? 'refunded' : 'partially_refunded', nowISO(), p.id);
      await audit(u.id, 'payment.refund_completed', 'payment', p.id, { ref: B.provider_ref || '' }, ip);
      return json(res, 200, { ok: true, status: full ? 'refunded' : 'partially_refunded' });
    }
    if (route === 'admin/finance/summary' && req.method === 'GET') {
      const u = await needUser(req, res, ['finance','super_admin','auditor']); if (!u) return;
      const deals = await qa(`SELECT d.*,v.ownership_type,v.make,v.model FROM deals d JOIN vehicles v ON v.id=d.vehicle_id`);
      const withMoney = await Promise.all(deals.map(async (d) => {
        const lock = await q(`SELECT * FROM commercial_agreements WHERE deal_id=? AND status='locked' ORDER BY version DESC LIMIT 1`, d.id);
        const entries = await qa(`SELECT account,SUM(amount_kobo) total FROM ledger_entries WHERE deal_id=? GROUP BY account`, d.id);
        const sum = (a) => entries.find((e) => e.account === a)?.total || 0;
        let contribution = null;
        if (lock) contribution = lock.ownership_type === 'company_owned'
          ? D.ownedContribution({ saleKobo: lock.buyer_price_kobo, acquisitionKobo: sum('acquisition_cost'), reconditioningKobo: -sum('reconditioning'), inspectionKobo: -sum('inspection_cost'), directKobo: -sum('direct_expense') })
          : D.thirdPartyContribution({ buyerPriceKobo: lock.buyer_price_kobo, vendorPayoutKobo: lock.vendor_payout_kobo || 0, directKobo: lock.direct_kobo });
        return { deal_id: d.id, code: d.code, status: d.status, ownership_type: d.ownership_type, lock, contribution_kobo: contribution, entries };
      }));
      return json(res, 200, { deals: withMoney, ledger_totals: await qa(`SELECT account,SUM(amount_kobo) total FROM ledger_entries GROUP BY account`), settlements: await qa(`SELECT * FROM settlements ORDER BY created_at DESC LIMIT 50`), payments: await qa(`SELECT * FROM payment_intents ORDER BY created_at DESC LIMIT 50`) });
    }
    if (route === 'admin/finance/ledger' && req.method === 'POST') {
      const u = await needUser(req, res, ['finance','super_admin']); if (!u) return;
      const amt = nairaToKobo(B.amount_naira);
      if (!B.account || !amt) return err(res, 422, 'account and amount_naira required (signed)');
      await run(`INSERT INTO ledger_entries(id,deal_id,account,amount_kobo,memo,created_by,period,created_at) VALUES(?,?,?,?,?,?,?,?)`, uid('led_'), B.deal_id || null, B.account, B.direction === 'out' ? -Math.abs(amt) : amt, B.memo || '', u.id, B.period || '', nowISO());
      await audit(u.id, 'finance.ledger_entry', 'ledger', B.deal_id || '', { account: B.account, amount_kobo: amt }, ip);
      return json(res, 201, { ok: true });
    }
    if (route === 'admin/finance/allocations' && req.method === 'POST') {
      const u = await needUser(req, res, ['finance','super_admin']); if (!u) return;
      const base = Math.round(+B.profit_base_naira * 100);
      const combined = D.partnerAllocation(base, +(B.rate_bps || 2000));
      const { aKobo, bKobo } = D.splitAllocation(combined, +(B.split_a_bps || 5000));
      const id = uid('alloc_');
      await run(`INSERT INTO partner_allocations(id,period_label,profit_base_kobo,rate_bps,combined_kobo,split_json,status,prepared_by,created_at) VALUES(?,?,?,?,?,?,?,?,?)`,
        id, B.period_label || '', base, +(B.rate_bps || 2000), combined, JSON.stringify({ a_kobo: aKobo, b_kobo: bKobo, split_a_bps: +(B.split_a_bps || 5000), note: 'Combined allocation on defined profit pool only. Individual split is a placeholder until signed agreement.' }), 'proposed', u.id, nowISO());
      return json(res, 201, { allocation_id: id, combined_kobo: combined, a_kobo: aKobo, b_kobo: bKobo });
    }
    if (seg[0] === 'admin' && seg[1] === 'allocations' && seg[2] && seg[3] === 'approve' && req.method === 'POST') {
      const u = await needUser(req, res, ['finance','super_admin']); if (!u) return;
      const a = await q(`SELECT * FROM partner_allocations WHERE id=?`, seg[2]); if (!a) return err(res, 404, 'Allocation not found');
      if (a.prepared_by === u.id) return err(res, 422, 'Maker-checker: preparer cannot approve their own allocation');
      await run(`UPDATE partner_allocations SET status='approved',approved_by=? WHERE id=?`, u.id, a.id);
      await audit(u.id, 'finance.allocation_approved', 'allocation', a.id, {}, ip);
      return json(res, 200, { ok: true });
    }
    if (seg[0] === 'admin' && seg[1] === 'deals' && seg[2] && seg[3] === 'handover' && req.method === 'POST') {
      const u = await needUser(req, res, ['operations','finance','super_admin']); if (!u) return;
      const d = await q(`SELECT * FROM deals WHERE id=?`, seg[2]); if (!d) return err(res, 404, 'Deal not found');
      const pay = await q(`SELECT * FROM payment_intents WHERE deal_id=? ORDER BY created_at DESC LIMIT 1`, d.id);
      if (B.complete && !(B.signed_buyer && B.signed_vendor)) return err(res, 422, 'Both signatures/acknowledgements required to complete handover');
      if (B.complete && (!pay || !['provider_confirmed','reconciled','settlement_eligible','settled'].includes(pay.status))) return err(res, 422, 'Deal cannot complete before provider-confirmed payment');
      await run(`INSERT INTO handover_records(id,deal_id,checklist_json,odometer,signed_buyer,signed_vendor,completed_at,created_at) VALUES(?,?,?,?,?,?,?,?)`,
        uid('ho_'), d.id, JSON.stringify(B.checklist || {}), +B.odometer || null, B.signed_buyer ? 1 : 0, B.signed_vendor ? 1 : 0, B.complete ? nowISO() : null, nowISO());
      if (B.complete && d.status === 'handover') await transitionDeal(d, 'completed', u, 'handover complete');
      return json(res, 200, { ok: true });
    }
    if (route === 'admin/cases' && req.method === 'POST') {
      const u = await needUser(req, res, D.STAFF_ROLES); if (!u) return;
      const id = uid('case_');
      await run(`INSERT INTO support_cases(id,deal_id,type,status,owner_id,severity,summary,evidence_note,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)`, id, B.deal_id || null, B.type || 'complaint', 'open', B.owner_id || u.id, B.severity || 'normal', B.summary || '', B.evidence_note || '', nowISO(), nowISO());
      return json(res, 201, { case_id: id });
    }
    if (route === 'admin/cases' && req.method === 'GET') {
      const u = await needUser(req, res, D.STAFF_ROLES); if (!u) return;
      return json(res, 200, { cases: await qa(`SELECT * FROM support_cases ORDER BY created_at DESC`) });
    }
    if (route === 'buyer/data-export' && req.method === 'GET') {
      const u = await needUser(req, res); if (!u) return;
      return json(res, 200, { exported_at: nowISO(), profile: await q(`SELECT id,email,phone,phone_verified,role,display_name,email_verified,verification_level,totp_enabled,status,created_at,updated_at FROM users WHERE id=?`, u.id),
        deals: await qa(`SELECT * FROM deals WHERE buyer_id=? ORDER BY created_at DESC`, u.id),
        reviews: await qa(`SELECT * FROM reviews WHERE user_id=? ORDER BY created_at DESC`, u.id),
        verifications: await qa(`SELECT id,level,provider,status,result_code,nin_last4,created_at,decided_at FROM verifications WHERE user_id=? ORDER BY created_at DESC`, u.id),
        notifications: await qa(`SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 200`, u.id),
        finance_applications: await qa(`SELECT * FROM finance_applications WHERE user_id=? ORDER BY created_at DESC`, u.id) });
    }
    if (route === 'buyer/account/close' && req.method === 'POST') {
      const u = await needUser(req, res); if (!u) return;
      if (B.confirm !== true) return err(res, 422, 'Send {confirm:true} to close your account');
      await run(`DELETE FROM sessions WHERE user_id=?`, u.id);
      await run(`DELETE FROM push_subscriptions WHERE user_id=?`, u.id);
      await run(`UPDATE users SET status='closed', email=?, display_name='Deleted User', phone='', phone_verified=0, totp_enabled=0, totp_secret=NULL, updated_at=? WHERE id=?`, `closed-${u.id}@deleted.local`, nowISO(), u.id);
      await audit(u.id, 'account.closed', 'user', u.id, {}, ip);
      res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax`);
      return json(res, 200, { ok: true, message: 'Account closed. Personal profile data has been scrubbed; transaction records are retained anonymised as required by law.' });
    }
    if (route === 'public/push-key' && req.method === 'GET') return json(res, 200, { public_key: process.env.VAPID_PUBLIC_KEY || null });
    if (route === 'buyer/push/subscriptions' && req.method === 'POST') {
      const u = await needUser(req, res); if (!u) return;
      const sub = B.subscription || {}; const endpoint = String(sub.endpoint || ''); const keys = sub.keys || {};
      if (!endpoint || !keys.p256dh || !keys.auth) return err(res, 422, 'Valid push subscription required');
      await run(`INSERT OR REPLACE INTO push_subscriptions(id,user_id,endpoint,keys_p256dh,keys_auth,created_at) VALUES(?,?,?,?,?,?)`, uid('ps_'), u.id, endpoint, String(keys.p256dh), String(keys.auth), nowISO());
      return json(res, 201, { ok: true });
    }
    if (route === 'buyer/push/subscriptions' && req.method === 'DELETE') {
      const u = await needUser(req, res); if (!u) return;
      await run(`DELETE FROM push_subscriptions WHERE user_id=? AND endpoint=?`, u.id, String(B.endpoint || ''));
      return json(res, 200, { ok: true });
    }
    if (route === 'admin/push/test' && req.method === 'POST') {
      const u = await needUser(req, res, ['operations', 'finance', 'super_admin']); if (!u) return;
      const subs = await qa(`SELECT * FROM push_subscriptions WHERE user_id=?`, B.user_id || '');
      const results = [];
      for (const s of subs) results.push(await sendWebPush({ endpoint: s.endpoint, keys: { p256dh: s.keys_p256dh, auth: s.keys_auth } }, { title: 'Delgra Autos', body: String(B.body || 'Test notification from Delgra Autos'), url: '#/buyer' }));
      return json(res, 200, { ok: true, sent: results.filter((r) => r.ok).length, results });
    }
    if (route === 'vendor/deals' && req.method === 'GET') {
      const u = await needUser(req, res, ['dealer_owner', 'vendor_individual', 'dealer_staff']); if (!u) return;
      const vp = await vpFor(u.id); if (!vp) return json(res, 200, { deals: [] });
      return json(res, 200, { deals: await qa(`SELECT d.id,d.code,d.type,d.status,d.delivery_status,d.delivery_note,d.created_at,v.make,v.model,v.year FROM deals d JOIN vehicles v ON v.id=d.vehicle_id WHERE d.vendor_org_id=? ORDER BY d.created_at DESC LIMIT 50`, vp.org_id) });
    }
    // ----- audit-pass additions: bank changes, inspection bookings, analytics, system, sold prices -----
    if (route === 'vendor/bank-change' && req.method === 'POST') {
      const u = await needUser(req, res, ['dealer_owner', 'vendor_individual', 'dealer_staff']); if (!u) return;
      const vp = await vpFor(u.id); if (!vp) return err(res, 404, 'Dealer profile not found');
      const acct = String(B.account_number || '').replace(/\s/g, ''); if (!B.bank_name || acct.length < 6) return err(res, 422, 'Bank name and a valid account number required');
      if (await q(`SELECT id FROM bank_change_requests WHERE org_id=? AND status='pending'`, vp.org_id)) return err(res, 409, 'A bank change is already pending approval');
      const id = uid('bcr_');
      await run(`INSERT INTO bank_change_requests(id,org_id,requested_by,bank_name,account_last4,status,created_at) VALUES(?,?,?,?,?,?,?)`, id, vp.org_id, u.id, String(B.bank_name).slice(0, 80), acct.slice(-4), 'pending', nowISO());
      await audit(u.id, 'vendor.bank_change_requested', 'vendor', vp.id, { last4: acct.slice(-4) }, ip);
      for (const o of await qa(`SELECT id FROM users WHERE role IN ('finance','super_admin') AND status='active'`)) await notify(o.id, 'Bank change requested', `${vp.legal_name || 'A dealer'} requested a settlement bank change (•••${acct.slice(-4)}). Review in Admin → Overview.`);
      return json(res, 201, { ok: true, request_id: id });
    }
    if (route === 'admin/bank-changes' && req.method === 'GET') {
      const u = await needUser(req, res, ['finance', 'super_admin']); if (!u) return;
      return json(res, 200, { requests: await qa(`SELECT bcr.*, vp.legal_name FROM bank_change_requests bcr LEFT JOIN vendor_profiles vp ON vp.org_id=bcr.org_id ORDER BY bcr.created_at DESC LIMIT 50`) });
    }
    if (seg[0] === 'admin' && seg[1] === 'bank-changes' && seg[2] && seg[3] === 'decision' && req.method === 'POST') {
      const u = await needUser(req, res, ['finance', 'super_admin']); if (!u) return;
      const r = await q(`SELECT * FROM bank_change_requests WHERE id=?`, seg[2]); if (!r) return err(res, 404, 'Request not found');
      if (r.status !== 'pending') return err(res, 422, 'Already decided');
      const approve = B.decision === 'approve';
      await run(`UPDATE bank_change_requests SET status=?, decided_by=?, decided_at=? WHERE id=?`, approve ? 'approved' : 'rejected', u.id, nowISO(), r.id);
      if (approve) { await run(`UPDATE vendor_profiles SET bank_name=?, account_last4=?, bank_verified=0, updated_at=? WHERE org_id=?`, r.bank_name, r.account_last4, nowISO(), r.org_id); const vp = await q(`SELECT user_id FROM vendor_profiles WHERE org_id=?`, r.org_id); if (vp) await notify(vp.user_id, 'Bank details updated', `Your settlement bank is now ${r.bank_name} ••••${r.account_last4}. Our team will verify ownership before the next settlement.`); }
      await audit(u.id, 'admin.bank_change_' + (approve ? 'approved' : 'rejected'), 'bank_change', r.id, {}, ip);
      return json(res, 200, { ok: true, status: approve ? 'approved' : 'rejected' });
    }
    if (route === 'public/inspection-bookings' && req.method === 'POST') {
      if (rateLimited('inspbook:' + ip, 10, 60000)) return err(res, 429, 'Too many requests — please slow down');
      if (!B.name || !B.phone) return err(res, 422, 'Name and phone required');
      const id = uid('ibk_');
      await run(`INSERT INTO inspection_bookings(id,name,phone,email,city,vehicle_text,preferred_date,status,created_at) VALUES(?,?,?,?,?,?,?,?,?)`, id, String(B.name).slice(0, 120), String(B.phone).slice(0, 30), String(B.email || '').slice(0, 120), String(B.city || 'Port Harcourt').slice(0, 60), String(B.vehicle_text || '').slice(0, 200), String(B.preferred_date || '').slice(0, 20), 'new', nowISO());
      for (const o of await qa(`SELECT id FROM users WHERE role IN ('operations','super_admin','listing_manager') AND status='active'`)) await notify(o.id, 'New inspection booking', `${B.name} (${B.phone}) wants their ${B.vehicle_text || 'vehicle'} inspected${B.preferred_date ? ' on ' + B.preferred_date : ''}.`);
      await audit(null, 'inspection_booking.created', 'booking', id, {}, ip);
      return json(res, 201, { ok: true, ref: id, message: 'Booking received — our team will call you to confirm the inspection.' });
    }
    if (route === 'admin/inspection-bookings' && req.method === 'GET') {
      const u = await needUser(req, res, ['operations', 'super_admin', 'listing_manager']); if (!u) return;
      return json(res, 200, { bookings: await qa(`SELECT * FROM inspection_bookings ORDER BY created_at DESC LIMIT 50`) });
    }
    if (route === 'admin/system' && req.method === 'GET') {
      const u = await needUser(req, res, ['super_admin', 'operations', 'finance']); if (!u) return;
      let backups = { count: 0, latest: null };
      try { const fs = await import('node:fs'); const pth = await import('node:path'); const dir = pth.join(DATA_DIR, '..', 'backups'); const names = fs.readdirSync(dir).sort(); backups = { count: names.length, latest: names[names.length - 1] || null }; } catch {}
      return json(res, 200, { ok: true, uptime_s: 0, memory_mb: 0, db: { users: (await q(`SELECT COUNT(*) n FROM users`)).n, vehicles: (await q(`SELECT COUNT(*) n FROM vehicles`)).n, deals: (await q(`SELECT COUNT(*) n FROM deals`)).n, pending_reviews: (await q(`SELECT COUNT(*) n FROM reviews WHERE status='pending'`)).n, new_finance_applications: (await q(`SELECT COUNT(*) n FROM finance_applications WHERE status='new'`)).n, new_bookings: (await q(`SELECT COUNT(*) n FROM inspection_bookings WHERE status='new'`)).n }, backups, providers: { paystack: !!process.env.PAYSTACK_SECRET_KEY, flutterwave: !!process.env.FLUTTERWAVE_SECRET_KEY, email: !!(process.env.RESEND_API_KEY || process.env.BREVO_API_KEY), sms: !!process.env.SMS_API_URL, whatsapp: !!process.env.WHATSAPP_TOKEN, vapid: !!process.env.VAPID_PUBLIC_KEY }, demo_mode: DEMO_MODE });
    }
    if (route === 'vendor/analytics' && req.method === 'GET') {
      const u = await needUser(req, res, ['dealer_owner', 'vendor_individual', 'dealer_staff']); if (!u) return;
      const vp = await vpFor(u.id); if (!vp) return json(res, 200, { vehicles: [], totals: { enquiries: 0, saves: 0, published: 0 } });
      const vehicles = await qa(`SELECT v.id, v.make, v.model, v.year, v.status, v.asking_price_kobo, (SELECT COUNT(*) FROM deals d WHERE d.vehicle_id=v.id) enquiries, (SELECT COUNT(*) FROM saved_vehicles s WHERE s.vehicle_id=v.id) saves FROM vehicles v WHERE v.vendor_org_id=? ORDER BY enquiries DESC LIMIT 50`, vp.org_id);
      return json(res, 200, { vehicles, totals: { enquiries: vehicles.reduce((a, v) => a + v.enquiries, 0), saves: vehicles.reduce((a, v) => a + v.saves, 0), published: vehicles.filter((v) => v.status === 'published').length } });
    }
    if (route === 'public/sold-prices' && req.method === 'GET') {
      const make = P.get('make') || ''; const model = P.get('model') || '';
      const rows = await qa(`SELECT v.make, v.model, COUNT(*) sales, MIN(ca.buyer_price_kobo) min_kobo, MAX(ca.buyer_price_kobo) max_kobo, CAST(AVG(ca.buyer_price_kobo) AS INTEGER) avg_kobo FROM deals d JOIN vehicles v ON v.id=d.vehicle_id JOIN commercial_agreements ca ON ca.deal_id=d.id WHERE d.status='completed' AND ca.status='locked' AND (?='' OR v.make=?) AND (?='' OR v.model=?) GROUP BY v.make, v.model ORDER BY sales DESC LIMIT 30`, make, make, model, model);
      return json(res, 200, { sold_prices: rows });
    }
    if (route === 'admin/reviews' && req.method === 'GET') {
      const u = await needUser(req, res, ['operations', 'super_admin']); if (!u) return;
      return json(res, 200, { reviews: await qa(`SELECT r.*,u.display_name,u.email FROM reviews r JOIN users u ON u.id=r.user_id ORDER BY r.created_at DESC LIMIT 100`) });
    }
    if (seg[0] === 'admin' && seg[1] === 'reviews' && seg[2] && req.method === 'POST') {
      const u = await needUser(req, res, ['operations', 'super_admin']); if (!u) return;
      const r = await q(`SELECT * FROM reviews WHERE id=?`, seg[2]); if (!r) return err(res, 404, 'Review not found');
      const status = B.decision === 'reject' ? 'rejected' : 'approved';
      await run(`UPDATE reviews SET status=? WHERE id=?`, status, r.id); await audit(u.id, 'review.moderated', 'review', r.id, { status }, ip);
      return json(res, 200, { ok: true, status });
    }
    if (route === 'admin/plan-purchases' && req.method === 'GET') {
      const u = await needUser(req, res, ['finance', 'super_admin', 'operations']); if (!u) return;
      return json(res, 200, { purchases: await qa(`SELECT pp.*,vp.legal_name FROM plan_purchases pp JOIN vendor_profiles vp ON vp.org_id=pp.org_id ORDER BY pp.created_at DESC LIMIT 50`) });
    }
    if (seg[0] === 'admin' && seg[1] === 'plan-purchases' && seg[2] && seg[3] === 'confirm' && req.method === 'POST') {
      const u = await needUser(req, res, ['finance', 'super_admin']); if (!u) return;
      const pur = await q(`SELECT * FROM plan_purchases WHERE id=?`, seg[2]); if (!pur) return err(res, 404, 'Purchase not found');
      if (pur.status !== 'created') return err(res, 422, 'Purchase already ' + pur.status);
      if (!B.provider_ref) return err(res, 422, 'Confirmation reference required');
      await activatePlan(pur, B.provider_ref, u.id);
      return json(res, 200, { ok: true, plan: pur.plan, status: 'activated' });
    }
    if (route === 'admin/finance-applications' && req.method === 'GET') {
      const u = await needUser(req, res, ['finance', 'operations', 'super_admin']); if (!u) return;
      return json(res, 200, { applications: await qa(`SELECT * FROM finance_applications ORDER BY created_at DESC LIMIT 100`) });
    }
    if (route === 'admin/analytics' && req.method === 'GET') {
      const u = await needUser(req, res, ['super_admin', 'operations', 'finance', 'listing']); if (!u) return;
      const c = async (sql) => (await q(sql)).n;
      return json(res, 200, { analytics: {
        vehicles_by_status: await qa(`SELECT status, COUNT(*) n FROM vehicles GROUP BY status`),
        deals_by_status: await qa(`SELECT status, COUNT(*) n FROM deals GROUP BY status`),
        published_cars: c(`SELECT COUNT(*) n FROM vehicles WHERE status='published'`),
        total_deals: c(`SELECT COUNT(*) n FROM deals`),
        completed_deals: c(`SELECT COUNT(*) n FROM deals WHERE status='completed'`),
        leads: c(`SELECT COUNT(*) n FROM leads`),
        revenue_kobo: c(`SELECT COALESCE(SUM(amount_kobo),0) n FROM ledger_entries WHERE account LIKE 'revenue%'`),
        pending_reviews: c(`SELECT COUNT(*) n FROM reviews WHERE status='pending'`),
        new_finance_applications: c(`SELECT COUNT(*) n FROM finance_applications WHERE status='new'`),
        active_plans: await qa(`SELECT plan, COUNT(*) n FROM vendor_profiles GROUP BY plan`),
      } });
    }
    if (route === 'admin/verifications' && req.method === 'GET') {
      const u = await needUser(req, res, ['operations','listing_manager','super_admin','support']); if (!u) return;
      return json(res, 200, { verifications: await qa(`SELECT v.*,u.email,u.display_name FROM verifications v JOIN users u ON u.id=v.user_id ORDER BY v.created_at DESC`) });
    }
    if (seg[0] === 'admin' && seg[1] === 'verifications' && seg[2] && req.method === 'POST') {
      const u = await needUser(req, res, ['operations','listing_manager','super_admin']); if (!u) return;
      const v = await q(`SELECT * FROM verifications WHERE id=?`, seg[2]); if (!v) return err(res, 404, 'Verification not found');
      const status = B.decision === 'approve' ? 'approved' : 'rejected';
      await run(`UPDATE verifications SET status=?,result_code=?,reviewer_id=?,notes_private=?,decided_at=? WHERE id=?`, status, B.decision === 'approve' ? 'manual_doc_ok' : 'manual_doc_rejected', u.id, B.notes_private || '', nowISO(), v.id);
      if (status === 'approved') await run(`UPDATE users SET verification_level=MAX(verification_level,2),updated_at=? WHERE id=?`, nowISO(), v.user_id);
      await audit(u.id, 'verification.decided', 'verification', v.id, { status }, ip);
      return json(res, 200, { ok: true });
    }
    if (route === 'admin/inspectors' && req.method === 'GET') {
      const u = await needUser(req, res, ['listing_manager','super_admin','operations']); if (!u) return;
      return json(res, 200, { inspectors: await qa(`SELECT id,email,display_name FROM users WHERE role='inspector' AND status='active'`) });
    }
    if (route === 'admin/users' && req.method === 'GET') {
      const u = await needUser(req, res, ['super_admin','auditor']); if (!u) return;
      return json(res, 200, { users: await qa(`SELECT id,email,phone,role,status,display_name,email_verified,verification_level,totp_enabled,created_at FROM users ORDER BY created_at DESC`) });
    }
    if (seg[0] === 'admin' && seg[1] === 'users' && seg[2] && seg[3] === 'reset-password' && req.method === 'POST') {
      const u = await needUser(req, res, ['super_admin']); if (!u) return;
      const target = await q(`SELECT * FROM users WHERE id=?`, seg[2]); if (!target) return err(res, 404, 'User not found');
      const code = String(Math.floor(100000 + Math.random() * 900000));
      await run(`INSERT INTO otps(id,email,code_hash,purpose,expires_at,created_at) VALUES(?,?,?,?,?,?)`, uid('otp_'), target.email, sha256(code), 'password_reset', new Date(Date.now() + 3600000).toISOString(), nowISO());
      await sendEmail({ to: target.email, subject: 'Your password reset code', text: `An administrator requested a password reset for your Delgra Autos account. Your code is ${code} (valid 1 hour). If you did not ask for this, ignore this email — your password is unchanged.` });
      await audit(u.id, 'admin.password_reset_issued', 'user', target.id, {}, ip);
      return json(res, 200, { sent: true, dev_code: IS_PROD ? undefined : code });
    }
    if (seg[0] === 'admin' && seg[1] === 'users' && seg[2] && req.method === 'POST') {
      const u = await needUser(req, res, ['super_admin']); if (!u) return;
      if (seg[2] === u.id) return err(res, 422, 'Cannot change your own role/status (separation of duties)');
      await run(`UPDATE users SET role=COALESCE(?,role),status=COALESCE(?,status),updated_at=? WHERE id=?`, D.ROLES.includes(B.role) ? B.role : null, ['active','suspended'].includes(B.status) ? B.status : null, nowISO(), seg[2]);
      await audit(u.id, 'admin.user_update', 'user', seg[2], { role: B.role, status: B.status }, ip);
      return json(res, 200, { ok: true });
    }
    if (route === 'admin/zones' && req.method === 'POST') {
      const u = await needUser(req, res, ['super_admin','listing_manager']); if (!u) return;
      await run(`INSERT INTO zones(id,state,city,lga,tier,capacity_note,created_at) VALUES(?,?,?,?,?,?,?)
           ON CONFLICT(state,city,lga) DO UPDATE SET tier=excluded.tier,capacity_note=excluded.capacity_note`,
        uid('zone_'), B.state, B.city, B.lga || '', B.tier || 'listing_only', B.capacity_note || '', nowISO());
      return json(res, 200, { ok: true });
    }
    if (route === 'admin/audit' && req.method === 'GET') {
      const u = await needUser(req, res, ['super_admin','auditor']); if (!u) return;
      return json(res, 200, { events: await qa(`SELECT * FROM audit_events ORDER BY created_at DESC LIMIT 200`) });
    }
    if (route === 'admin/kpis' && req.method === 'GET') {
      const u = await needUser(req, res, D.STAFF_ROLES); if (!u) return;
      const c = async (s, ...a) => (await q(s, ...a)).n;
      return json(res, 200, {
        published: c(`SELECT COUNT(*) n FROM vehicles WHERE status='published'`),
        pending_review: c(`SELECT COUNT(*) n FROM vehicles WHERE status IN ('submitted','inspection_submitted','under_review')`),
        inspections_pending_review: c(`SELECT COUNT(*) n FROM inspections WHERE status='submitted' AND review_status='pending'`),
        open_deals: c(`SELECT COUNT(*) n FROM deals WHERE status NOT IN ('completed','cancelled')`),
        stale_hidden: c(`SELECT COUNT(*) n FROM vehicles WHERE status='confirmation_due'`),
        open_cases: c(`SELECT COUNT(*) n FROM support_cases WHERE status='open'`),
        unreconciled_payments: c(`SELECT COUNT(*) n FROM payment_intents WHERE status='provider_confirmed'`),
      });
    }
    if (route === 'admin/export/deals.csv' && req.method === 'GET') {
      const u = await needUser(req, res, ['finance','super_admin','auditor']); if (!u) return;
      await audit(u.id, 'export.deals_csv', 'export', '', {}, ip);
      const rows = await qa(`SELECT d.code,d.status,d.type,d.created_at,v.make,v.model FROM deals d JOIN vehicles v ON v.id=d.vehicle_id ORDER BY d.created_at DESC`);
      const __csvCell = (v) => { const s = String(v ?? ''); const safe = (/^[=+\-@\t\r]/.test(s) ? "'" + s : s).split('"').join('""'); return '"' + safe + '"'; };
      const csv = 'code,status,type,created_at,make,model\n' + rows.map((r) => [r.code, r.status, r.type, r.created_at, r.make, r.model].map(__csvCell).join(',')).join('\n');
      res.writeHead(200, { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename=deals-export.csv' });
      return res.end(csv);
    }

    // ----- cron: stale auto-hide + reminders (Cloudflare Cron / system cron / manual) -----
    if (route === 'internal/cron' && req.method === 'POST') {
      const secret = process.env.CRON_SECRET;
      if (secret && req.headers['x-cron-secret'] !== secret) return err(res, 401, 'Bad cron secret');
      await freshPublished();
      const due = await qa(`SELECT v.* FROM vehicles v WHERE v.status='published'`);
      let reminded = 0;
      for (const v of due) {
        const last = (await q(`SELECT created_at c FROM availability_confirmations WHERE vehicle_id=? ORDER BY created_at DESC LIMIT 1`, v.id))?.c || v.last_confirmed_at;
        if (D.confirmationDue(last) && !D.isStale(last)) {
          const vp = v.vendor_org_id ? await q(`SELECT user_id FROM vendor_profiles WHERE org_id=?`, v.vendor_org_id) : null;
          if (vp) { await notify(vp.user_id, 'Availability confirmation due', `${v.make} ${v.model} ${v.year} — confirm availability within ${D.CONFIRM_GRACE_DAYS} days or it auto-hides.`); reminded++; }
        }
      }
      let planNotices = 0, backups = 0;
      const expiring = await qa(`SELECT vp.org_id, vp.plan, vp.plan_expires_at, vp.auto_renew, u.id vendor_user FROM vendor_profiles vp JOIN users u ON u.id=vp.user_id WHERE vp.plan_expires_at IS NOT NULL AND vp.plan_expires_at <= datetime('now','+3 days') AND vp.plan_expires_at >= datetime('now','-1 days') AND vp.plan != 'launch'`);
      for (const vp of expiring) { await notify(vp.vendor_user, 'Dealer plan expiring soon', `Your ${vp.plan} plan expires ${vp.plan_expires_at}. ${vp.auto_renew ? 'Auto-renew is on — your gateway will rebill automatically.' : 'Renew in the vendor portal to keep publishing without interruption.'}`); planNotices++; if (vp.auto_renew) await run(`UPDATE vendor_profiles SET next_billing_at=? WHERE org_id=?`, vp.plan_expires_at, vp.org_id); }
      if (B.backup) { try { await runBackup(); backups = 1; } catch (e) { alertHook('backup_failed', String(e.message || e)); } }
      let digestSent = 0, serviceReminders = 0;
      if (B.digest || B.backup) { const today = nowISO().slice(0, 10); if (__lastDigest !== today) { __lastDigest = today; const fresh = await qa(`SELECT * FROM vehicles WHERE status='published' AND created_at >= datetime('now','-7 days') ORDER BY created_at DESC LIMIT 10`); if (fresh.length) { const text = 'New inspected arrivals on Delgra Autos:\n' + fresh.map((v2) => `${v2.year} ${v2.make} ${v2.model} — ${v2.city}`).join('\n') + '\n\nBrowse cars: /cars'; for (const s of await qa(`SELECT email FROM subscribers`)) { await sendEmail({ to: s.email, subject: 'New inspected cars on Delgra Autos', text }); digestSent++; } } } }
      for (const d of await qa(`SELECT d.id, d.buyer_id, v.make, v.model FROM deals d JOIN vehicles v ON v.id=d.vehicle_id WHERE d.status='completed' AND d.updated_at <= datetime('now','-170 days') AND d.updated_at >= datetime('now','-200 days')`)) { if (!await q(`SELECT id FROM notifications WHERE user_id=? AND title='Service reminder' AND created_at >= datetime('now','-30 days')`, d.buyer_id)) { await notify(d.buyer_id, 'Service reminder', `Your ${d.make} ${d.model} was handed over about 6 months ago — time to book a service and inspection.`); serviceReminders++; } }
      return json(res, 200, { ok: true, reminded, planNotices, backups, digestSent, serviceReminders, at: nowISO(), note: 'Runs freshPublished(): stale listings auto-hide. Schedule daily via cron/Cloudflare Cron (free tier limits in docs).' });
    }

    return err(res, 404, 'Route not found: ' + route);
  } catch (e) {
    console.error(e);
    alertHook('server_error', (e && e.message) || 'unknown');
    return err(res, e.code && Number.isInteger(e.code) ? e.code : 500, e.code ? e.message : 'Internal error (see server log)');
  }
}

export default {
  async fetch(request, env, ctx) {
    __env = env;
    const url = new URL(request.url); const path = url.pathname;
    if (!path.startsWith('/api/v1/') && !path.startsWith('/files/public/')) {
      if (env.ASSETS) {
        let r = await env.ASSETS.fetch(request);
        if (r.status === 404 && request.method === 'GET') {
          for (const cand of [path + '.html', path.replace(/\/$/, '') + '/index.html', '/index.html']) {
            const u = new URL(request.url); u.pathname = cand;
            r = await env.ASSETS.fetch(new Request(u.toString(), request));
            if (r.status !== 404) break;
          }
        }
        return r;
      }
      return new Response('Not found', { status: 404 });
    }
    const rawBody = ['POST', 'PUT', 'PATCH'].includes(request.method) ? await request.text() : '';
    const headers = {}; request.headers.forEach((v, k) => { headers[k] = v; });
    if (!headers.host) headers.host = url.host;
    if (!headers['x-forwarded-for'] && headers['cf-connecting-ip']) headers['x-forwarded-for'] = headers['cf-connecting-ip'];
    const req = { method: request.method, url: request.url, headers, rawBody, socket: { remoteAddress: headers['cf-connecting-ip'] || '' } };
    const res = fakeRes();
    await handleRequest(req, res);
    return new Response(res.body ?? '', { status: res.status, headers: res.headers });
  },
  async scheduled(event, env, ctx) {
    __env = env;
    const headers = {}; if (env.CRON_SECRET) headers['x-cron-secret'] = env.CRON_SECRET;
    const req = { method: 'POST', url: 'https://worker.invalid/api/v1/internal/cron', headers, rawBody: JSON.stringify({ backup: true }), socket: { remoteAddress: '' } };
    const res = fakeRes(); await handleRequest(req, res);
  },
};
