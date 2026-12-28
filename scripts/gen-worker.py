#!/usr/bin/env python3
"""Generate the Cloudflare Worker port (worker/index.js) from server/index.js.

Same routes + business rules. Transforms:
 - Node http/fs/zlib imports -> D1 (async q/qa/run) + R2 (getFile/putFile/runBackup) shims
 - sync DB helper calls -> awaited (paren/string/template-aware scanner)
 - static-file block -> R2 public-media block (frontend served via ASSETS binding)
 - http.createServer tail -> export default { fetch, scheduled }
Regenerate: python3 scripts/gen-worker.py && node --check worker/index.js && node worker/harness.mjs
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
src = (ROOT / 'server/index.js').read_text()

HEADER = """// Delgra Autos — Cloudflare Worker port (GENERATED from server/index.js by scripts/gen-worker.py — do not edit by hand).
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
"""

FOOTER = """}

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
"""

ASYNC_FNS = ['currentUser','setSession','needUser','notify','publicVehicleProjection','vehiclesBulk','freshPublished','vpFor','planForOrg','publishLimitError','activatePlan','gateCheck','transitionVehicle','transitionDeal','applyProviderConfirmed']
AWAIT_SET = set(ASYNC_FNS) | {'q','qa','run','audit','runBackup'}

def rep(old, new, label):
    global src
    assert src.count(old) == 1, (label, src.count(old), old[:90])
    src = src.replace(old, new); print('ok:', label)

# 1) imports block -> worker header
i0 = src.index("import http from 'node:http';")
i1 = src.index("from 'node:zlib';"); i1 = src.index('\n', i1) + 1
src = HEADER + src[i1:]; print('ok: header')

rep("const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');", "const ROOT = '';", 'ROOT')
rep("const PORT = process.env.PORT || 8787;\n", '', 'PORT line')
rep("if (process.env.SEED_DEMO === '1') { try { (await import('./seed.js')).seedIfEmpty(); } catch (e) { console.error('seed failed', e); } }\n", '', 'seed block')

# 2) body() -> buffered version (adapter pre-reads the body)
b0 = src.index('function body(req) {'); b1 = src.index('\nfunction cookies', b0)
src = src[:b0] + """async function body(req) {
  const raw = req.rawBody || '';
  if (raw.length > 6 * 1024 * 1024) throw new Error('body_too_large_max_6MB — compress images client-side');
  return raw ? JSON.parse(raw) : {};
}""" + src[b1:]
print('ok: body()')

# 3) helpers become async
for fn in ASYNC_FNS:
    rep(f'function {fn}(', f'async function {fn}(', f'async {fn}')

# 4) pre-fix special call sites (before scanner)
rep("rows.map((v) => publicVehicleProjection(v, __bulk))", "await Promise.all(rows.map(async (v) => publicVehicleProjection(v, __bulk)))", 'public map')
rep("qa(`SELECT id FROM users WHERE role IN ('operations','super_admin')`).forEach((o) => notify(o.id,",
    "for (const o of qa(`SELECT id FROM users WHERE role IN ('operations','super_admin')`)) await notify(o.id,", 'lead forEach open')
rep("`${name} (${phone}) — ${vehicle ? vehicle.make + ' ' + vehicle.model : B.type || 'general enquiry'}`));",
    "`${name} (${phone}) — ${vehicle ? vehicle.make + ' ' + vehicle.model : B.type || 'general enquiry'}`);", 'lead forEach close')
rep("ops.forEach((o) => notify(o.id,", "for (const o of ops) await notify(o.id,", 'ops forEach open')
rep("`${v.make} ${v.model} — reconfirm availability with vendor.`));",
    "`${v.make} ${v.model} — reconfirm availability with vendor.`);", 'ops forEach close')
rep("rows.map((v) => ({ ...v, blockers: gateCheck(v), media: qa(`SELECT id,kind,visibility,label FROM vehicle_media WHERE vehicle_id=?`, v.id) }))",
    "await Promise.all(rows.map(async (v) => ({ ...v, blockers: await gateCheck(v), media: await qa(`SELECT id,kind,visibility,label FROM vehicle_media WHERE vehicle_id=?`, v.id) })))", 'admin vehicles map')
rep("const withMoney = deals.map((d) => {", "const withMoney = await Promise.all(deals.map(async (d) => {", 'finance map open')
rep("return { deal_id: d.id, code: d.code, status: d.status, ownership_type: d.ownership_type, lock, contribution_kobo: contribution, entries };\n      });",
    "return { deal_id: d.id, code: d.code, status: d.status, ownership_type: d.ownership_type, lock, contribution_kobo: contribution, entries };\n      }));", 'finance map close')
rep("models_by_make: (() => {", "models_by_make: (async () => {", 'models_by_make IIFE')
rep("const c = (sql) => q(sql).n;", "const c = async (sql) => (await q(sql)).n;", 'analytics c arrow')
rep("const c = (s, ...a) => q(s, ...a).n;", "const c = async (s, ...a) => (await q(s, ...a)).n;", 'csv c arrow')

# 5) static block -> R2 public files block
s0 = src.index("    // Static public files"); s1 = src.index("    if (!path.startsWith('/api/v1/'))", s0)
FILES_BLOCK = """    // Static public files (uploaded public media served from R2)
    if (path.startsWith('/files/public/')) {
      const id = decodeURIComponent(path.slice('/files/public/'.length));
      const m = q(`SELECT * FROM vehicle_media WHERE id=? AND visibility='public'`, id);
      if (!m || !m.file_path) return err(res, 404, 'File not found');
      const buf = await getFile(m.file_path);
      if (!buf) return err(res, 404, 'File missing');
      res.writeHead(200, { 'Content-Type': m.mime || 'application/octet-stream', 'Cache-Control': 'public,max-age=86400' });
      return res.end(buf);
    }
"""
src = src[:s0] + FILES_BLOCK + src[s1:]; print('ok: files block')

rep("writeFileSync(join(DATA_DIR, rel), buf);", "await putFile(rel, buf);", 'media write -> R2')
rep("return res.end(readFileSync(join(DATA_DIR, m.file_path)));", "return res.end(await getFile(m.file_path));", 'media read -> R2')
for __pat, __repl in [("Math.round(process.uptime())", "0"), ("Math.round(process.memoryUsage().rss / 1048576)", "0")]:
    __c = src.count(__pat); src = src.replace(__pat, __repl); print('ok generic process', __pat, 'x', __c)
g0 = src.index('function gzipCached(file) {'); g1 = src.index('\n', g0) + 1
src = src[:g0] + src[g1:]; print('ok: gzipCached removed')

# 6) handler restructure
rep("const server = http.createServer(async (req, res) => {", "async function handleRequest(req, res) {", 'handler open')
t0 = src.index("\n});\nif (+(process.env.BACKUP_INTERVAL_HOURS")
src = src[:t0] + '\n' + FOOTER; print('ok: footer')

# 7) await scanner (string/template/comment aware)
def find_close(s, i):
    """i at '('. Return index of matching ')'."""
    depth = 0; mode = 'code'; tpl_expr = []
    j = i
    while j < len(s):
        c = s[j]
        if mode == 'code':
            if c == '/' and j + 1 < len(s) and s[j+1] == '/':
                k = s.find('\n', j); j = len(s) if k < 0 else k; continue
            if c == '/' and j + 1 < len(s) and s[j+1] == '*':
                k = s.find('*/', j); j = len(s) if k < 0 else k + 2; continue
            if c == "'": mode = 'sq'
            elif c == '"': mode = 'dq'
            elif c == '`': mode = 'tpl'
            elif c == '(' : depth += 1
            elif c == ')':
                depth -= 1
                if depth == 0: return j
            elif c == '}' and tpl_expr:
                if tpl_expr[-1] == 0: tpl_expr.pop(); mode = 'tpl'
                else: tpl_expr[-1] -= 1
            elif c == '{' and tpl_expr: tpl_expr[-1] += 1
        elif mode in ('sq', 'dq'):
            if c == '\\': j += 1
            elif (mode == 'sq' and c == "'") or (mode == 'dq' and c == '"'): mode = 'code'
        elif mode == 'tpl':
            if c == '\\': j += 1
            elif c == '`': mode = 'code'
            elif c == '$' and j + 1 < len(s) and s[j+1] == '{': tpl_expr.append(0); mode = 'code'; j += 1
        j += 1
    raise ValueError('unbalanced parens')

def scan(s):
    out = []; i = 0; mode = 'code'; tpl_expr = []
    n = len(s)
    while i < n:
        c = s[i]
        if mode == 'code':
            if c == '/' and i + 1 < n and s[i+1] == '/':
                k = s.find('\n', i); k = n if k < 0 else k; out.append(s[i:k]); i = k; continue
            if c == '/' and i + 1 < n and s[i+1] == '*':
                k = s.find('*/', i); k = n if k < 0 else k + 2; out.append(s[i:k]); i = k; continue
            if c == "'": mode = 'sq'; out.append(c); i += 1; continue
            if c == '"': mode = 'dq'; out.append(c); i += 1; continue
            if c == '`': mode = 'tpl'; out.append(c); i += 1; continue
            if c == '}' and tpl_expr:
                if tpl_expr[-1] == 0: tpl_expr.pop(); mode = 'tpl'
                else: tpl_expr[-1] -= 1
                out.append(c); i += 1; continue
            if c == '{' and tpl_expr: tpl_expr[-1] += 1
            if c.isalpha() or c in '_$':
                j = i
                while j < n and (s[j].isalnum() or s[j] in '_$'): j += 1
                name = s[i:j]
                if name in AWAIT_SET:
                    # lookback: skip property calls, definitions, already-awaited
                    prev = ''.join(out).rstrip()
                    already = prev.endswith('await') and (len(prev) == 5 or not (prev[-6].isalnum() or prev[-6] in '_$'))
                    isdef = prev.endswith('function')
                    k = j
                    while k < n and s[k] in ' \t': k += 1
                    if prev.endswith('.') or already or isdef or k >= n or s[k] != '(':
                        out.append(name); i = j; continue
                    close = find_close(s, k)
                    call = s[i:close+1]
                    nxt = s[close+1] if close + 1 < n else ''
                    nxt2 = s[close+1:close+3]
                    if nxt in '.[' or nxt2 == '?.':
                        out.append(f'(await {call})')
                    else:
                        out.append(f'await {call}')
                    i = close + 1; continue
                out.append(name); i = j; continue
            out.append(c); i += 1; continue
        elif mode in ('sq', 'dq'):
            out.append(c)
            if c == '\\' and i + 1 < n: out.append(s[i+1]); i += 2; continue
            if (mode == 'sq' and c == "'") or (mode == 'dq' and c == '"'): mode = 'code'
            i += 1; continue
        elif mode == 'tpl':
            out.append(c)
            if c == '\\' and i + 1 < n: out.append(s[i+1]); i += 2; continue
            if c == '`': mode = 'code'
            elif c == '$' and i + 1 < n and s[i+1] == '{': tpl_expr.append(0); mode = 'code'; out.append('{'); i += 2; continue
            i += 1; continue
    return ''.join(out)

src = scan(src); print('ok: await scan')

wdir = ROOT / 'worker'; wdir.mkdir(exist_ok=True)
(wdir / 'index.js').write_text(src)
for f in ('domain.js', 'security.js', 'providers.js'):
    (wdir / f).write_text((ROOT / 'server' / f).read_text())
print('worker/index.js written:', len(src.splitlines()), 'lines')

# leftovers audit
for bad in ('node:http', 'node:fs', 'node:path', 'readFileSync', 'writeFileSync', 'existsSync', 'statSync', 'DATA_DIR', 'gzipCached', 'server.listen', 'createServer'):
    c = src.count(bad)
    if c: print('WARN leftover', bad, c)
