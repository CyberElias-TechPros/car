#!/usr/bin/env python3
"""Generate lib/api-handler.js (Next route-handler core) from server/index.js.
Same monolith logic; Node-runtime sync DB helpers kept; only transport changes:
http.createServer -> handleApiRequest(req,res) with buffered rawBody, static
dist serving removed (Next serves the frontend), /files/public kept on fs."""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
src = (ROOT / 'server/index.js').read_text()
def rep(old, new, label):
    global src
    assert src.count(old) == 1, (label, src.count(old), old[:80])
    src = src.replace(old, new); print('ok:', label)
i0 = src.index("import http from 'node:http';")
i1 = src.index("from 'node:zlib';"); i1 = src.index('\n', i1) + 1
HEADER = """// Delgra Autos API core for Next.js route handlers (GENERATED from server/index.js by scripts/gen-next-api.py).
// Business rules identical to the Node server; transport adapted (fake req/res with pre-read rawBody).
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { q, qa, run, uid, nowISO, audit, DATA_DIR } from './db.js';
import * as D from './domain.js';
import { hashPassword, verifyPassword, randomToken, hashToken, totpSecret, verifyTotp, otpauthUrl, encryptSecret } from './security.js';
import { sendEmail, sendSms, sendWhatsApp, initializePayment, verifyPaystackWebhook, verifyFlutterwaveWebhook, verifyNIN, refundPayment, createGatewayPlan, sendWebPush, sha256 } from './providers.js';
import { runBackup } from './backup.js';
import { seedIfEmpty } from './seed.js';

let __seeded = false;
function maybeSeed() { if (__seeded) return; __seeded = true; if (process.env.SEED_DEMO === '1' || process.env.VERCEL) { try { seedIfEmpty(); } catch (e) { console.error('seed failed', e); } } }
"""
src = HEADER + src[i1:]; print('ok: header')
rep("const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');\n", '', 'ROOT line')
rep("const PORT = process.env.PORT || 8787;\n", '', 'PORT line')
rep("if (process.env.SEED_DEMO === '1') { try { (await import('./seed.js')).seedIfEmpty(); } catch (e) { console.error('seed failed', e); } }\n", '', 'seed block')
b0 = src.index('function body(req) {'); b1 = src.index('\nfunction cookies', b0)
src = src[:b0] + """async function body(req) {
  const raw = req.rawBody || '';
  if (raw.length > 6 * 1024 * 1024) throw new Error('body_too_large_max_6MB — compress images client-side');
  return raw ? JSON.parse(raw) : {};
}""" + src[b1:]
print('ok: body()')
s0 = src.index("    // Static public files"); s1 = src.index("    if (!path.startsWith('/api/v1/'))", s0)
FILES_BLOCK = """    // Public media files (uploaded photos served from disk)
    if (path.startsWith('/files/public/')) {
      const id = decodeURIComponent(path.slice('/files/public/'.length));
      const m = q(`SELECT * FROM vehicle_media WHERE id=? AND visibility='public'`, id);
      if (!m || !m.file_path) return err(res, 404, 'File not found');
      const fp = join(DATA_DIR, m.file_path);
      if (!existsSync(fp)) return err(res, 404, 'File missing');
      res.writeHead(200, { 'Content-Type': m.mime || 'application/octet-stream', 'Cache-Control': 'public,max-age=86400' });
      return res.end(readFileSync(fp));
    }
"""
src = src[:s0] + FILES_BLOCK + src[s1:]; print('ok: files block')
g0 = src.index('function gzipCached(file) {'); g1 = src.index('\n', g0) + 1
src = src[:g0] + src[g1:]; print('ok: gzipCached removed')
rep("const server = http.createServer(async (req, res) => {", "export async function handleApiRequest(req, res) {\n  maybeSeed();", 'handler open')
t0 = src.index("\n});\nif (+(process.env.BACKUP_INTERVAL_HOURS")
src = src[:t0] + "\n}\n// Optional in-process backup scheduler (same as Node server).\nif (+(process.env.BACKUP_INTERVAL_HOURS || 0) > 0) setInterval(() => { try { runBackup(); } catch (e) { alertHook('backup_failed', String(e.message || e)); } }, +(process.env.BACKUP_INTERVAL_HOURS) * 3600e3);\n"
print('ok: footer')
src += """
// In-process cron: same internal/cron jobs (stale auto-hide, availability reminders,
// plan-expiry notices, backup dump) every CRON_INTERVAL_MINUTES (default 360 = 6h;
// set 0 to disable and call POST /internal/cron from an external scheduler instead).
if (process.env.CRON_INTERVAL_MINUTES !== '0' && !globalThis.__daCronTimer) {
  const __mins = Math.max(1, +(process.env.CRON_INTERVAL_MINUTES || 360));
  globalThis.__daCronTimer = setInterval(() => {
    const res = { status: 200, headers: {}, body: '', writeHead(c, h) { this.status = c; if (h) Object.assign(this.headers, h); return this; }, setHeader(k, v) { this.headers[k] = v; }, end(b) { this.body = b ?? ''; } };
    const headers = {}; if (process.env.CRON_SECRET) headers['x-cron-secret'] = process.env.CRON_SECRET;
    handleApiRequest({ method: 'POST', url: 'https://internal.invalid/api/v1/internal/cron', headers, rawBody: JSON.stringify({ backup: true }), socket: { remoteAddress: '' } }, res).catch(() => {});
  }, __mins * 60e3);
  globalThis.__daCronTimer.unref?.();
}
"""
(ROOT / 'lib/api-handler.js').write_text(src)
for _f in ('db.js', 'seed.js', 'domain.js', 'security.js', 'providers.js', 'backup.js'):
    (ROOT / 'lib' / _f).write_text((ROOT / 'server' / _f).read_text()); print('copied lib/' + _f)
for bad in ('node:http', 'createServer', 'server.listen', 'fileURLToPath', 'web/dist', 'gzipCached'):
    if src.count(bad): print('WARN leftover', bad, src.count(bad))
print('lib/api-handler.js written:', len(src.splitlines()), 'lines')
