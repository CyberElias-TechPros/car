// Provider adapters (§7 of master prompt). Core app never depends on a paid provider.
// Email: console (dev/$0 default) -> Resend free tier -> Brevo free tier. No key = console queue.
// When a free quota is exhausted these return {queued:true} and the app still works in-app (fail-safe).
import { createHash, createHmac, timingSafeEqual, createECDH, createCipheriv, createPrivateKey, sign, hkdfSync, randomBytes } from 'node:crypto';

export async function sendEmail({ to, subject, text }) {
  const provider = (process.env.EMAIL_PROVIDER || 'console').toLowerCase();
  try {
    if (provider === 'resend' && process.env.RESEND_API_KEY) {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST', headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: process.env.EMAIL_FROM || 'onboarding@resend.dev', to: [to], subject, text }),
      });
      if (r.status === 429) return { queued: true, reason: 'resend_free_quota_exhausted_100_per_day' };
      if (!r.ok) return { queued: true, reason: 'resend_error_' + r.status };
      return { sent: true, provider: 'resend' };
    }
    if (provider === 'brevo' && process.env.BREVO_API_KEY) {
      const r = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST', headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ sender: { email: process.env.EMAIL_FROM || 'no-reply@example.com' }, to: [{ email: to }], subject, textContent: text }),
      });
      if (r.status === 429) return { queued: true, reason: 'brevo_free_quota_exhausted_300_per_day' };
      if (!r.ok) return { queued: true, reason: 'brevo_error_' + r.status };
      return { sent: true, provider: 'brevo' };
    }
  } catch (e) { return { queued: true, reason: 'email_provider_unreachable' }; }
  // Console/$0 default: log only in server console. Never returned over the API.
  console.log(`[email:console] to=${to} subject="${subject}" :: ${text.slice(0, 160)}`);
  return { queued: true, provider: 'console', reason: 'no_email_key_configured_dev_mode' };
}

// SMS: generic HTTP adapter (Termii / Africa's Talking / any gateway exposing the same shape).
// Configure SMS_API_URL + SMS_API_KEY + optional SMS_SENDER_ID. No key = console queue (dev/$0).
export async function sendSms({ phone, text }) {
  if (process.env.SMS_API_URL && process.env.SMS_API_KEY) {
    try {
      const r = await fetch(process.env.SMS_API_URL, { method: 'POST', headers: { Authorization: `Bearer ${process.env.SMS_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ to: phone, phone, message: text, text, sender_id: process.env.SMS_SENDER_ID || 'DelgraAutos', from: process.env.SMS_SENDER_ID || 'DelgraAutos' }) });
      if (r.ok) return { sent: true, provider: 'http_sms' };
      return { queued: true, provider: 'http_sms', reason: 'sms_provider_error_' + r.status };
    } catch { return { queued: true, provider: 'http_sms', reason: 'sms_provider_unreachable' }; }
  }
  console.log(`[sms:console] to=${phone} :: ${text.slice(0, 120)}`);
  return { queued: true, provider: 'console', reason: 'no_sms_key_configured_dev_mode' };
}

// WhatsApp (Meta Cloud API): configure WHATSAPP_TOKEN + WHATSAPP_PHONE_NUMBER_ID.
export async function sendWhatsApp({ phone, text }) {
  const to = String(phone || '').replace(/[^0-9]/g, '').replace(/^0/, '234');
  if (process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID && to) {
    try {
      const r = await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, { method: 'POST', headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body: text } }) });
      if (r.ok) return { sent: true, provider: 'whatsapp_cloud' };
      return { queued: true, provider: 'whatsapp_cloud', reason: 'whatsapp_error_' + r.status };
    } catch { return { queued: true, provider: 'whatsapp_cloud', reason: 'whatsapp_unreachable' }; }
  }
  console.log(`[whatsapp:console] to=${phone} :: ${text.slice(0, 120)}`);
  return { queued: true, provider: 'console', reason: 'no_whatsapp_token_configured_dev_mode' };
}

// ---------- Payment gateways (initialize + signed webhooks) ----------
// PAYSTACK_SECRET_KEY / FLUTTERWAVE_SECRET_KEY unconfigured => honest 503 from routes, never faked.
export async function initializePayment({ provider, amountKobo, email, reference, callbackUrl, planCode }) {
  try {
    if (provider === 'flutterwave') {
      if (!process.env.FLUTTERWAVE_SECRET_KEY) return { ok: false, error: 'Flutterwave not configured (set FLUTTERWAVE_SECRET_KEY)' };
      const r = await fetch('https://api.flutterwave.com/v3/payments', { method: 'POST', headers: { Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ tx_ref: reference, amount: amountKobo / 100, currency: 'NGN', redirect_url: callbackUrl || '', payment_options: 'card,transfer,banktransfer', ...(planCode ? { payment_plan: planCode } : {}), customer: { email }, customizations: { title: 'Delgra Autos', description: 'Vehicle purchase / dealer plan' } }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.data?.link) return { ok: false, error: 'Flutterwave initialize failed: ' + (d.message || r.status) };
      return { ok: true, authorization_url: d.data.link, reference, provider };
    }
    if (!process.env.PAYSTACK_SECRET_KEY) return { ok: false, error: 'Paystack not configured (set PAYSTACK_SECRET_KEY)' };
    const r = await fetch('https://api.paystack.co/transaction/initialize', { method: 'POST', headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, amount: amountKobo, reference, callback_url: callbackUrl || undefined, currency: 'NGN', ...(planCode ? { plan: planCode } : {}) }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.data?.authorization_url) return { ok: false, error: 'Paystack initialize failed: ' + (d.message || r.status) };
    return { ok: true, authorization_url: d.data.authorization_url, reference, provider: 'paystack' };
  } catch { return { ok: false, error: 'payment_gateway_unreachable' }; }
}
export function verifyPaystackWebhook(rawBody, signature) {
  if (!process.env.PAYSTACK_SECRET_KEY || !signature) return false;
  const expected = createHmac('sha512', process.env.PAYSTACK_SECRET_KEY).update(rawBody || '').digest('hex');
  const a = Buffer.from(expected), b = Buffer.from(String(signature));
  return a.length === b.length && timingSafeEqual(a, b);
}
export function verifyFlutterwaveWebhook(verifHash) {
  const secret = process.env.FLUTTERWAVE_WEBHOOK_SECRET || process.env.FLUTTERWAVE_SECRET_KEY;
  if (!secret || !verifHash) return false;
  const a = Buffer.from(String(secret)), b = Buffer.from(String(verifHash));
  return a.length === b.length && timingSafeEqual(a, b);
}

// ---------- KYC (NIN) ----------
// Configure KYC_API_URL + KYC_API_KEY for an automated provider. Without keys, routes fall
// back to the manual document review queue. Raw NIN is never stored by callers (hash + last4 only).
export async function verifyNIN(nin) {
  if (process.env.KYC_API_URL && process.env.KYC_API_KEY) {
    try {
      const r = await fetch(process.env.KYC_API_URL, { method: 'POST', headers: { Authorization: `Bearer ${process.env.KYC_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ nin }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return { verified: false, provider: 'kyc_api', error: 'kyc_provider_error_' + r.status };
      const verified = d.verified === true || d.status === 'verified' || d.data?.verified === true;
      return { verified, provider: 'kyc_api', ref: d.reference || d.ref || '' };
    } catch { return { verified: false, provider: 'kyc_api', error: 'kyc_provider_unreachable' }; }
  }
  return { manual: true, provider: 'manual_document_review' };
}

export function sha256(bufOrStr) { return createHash('sha256').update(bufOrStr).digest('hex'); }

// ---------- Gateway plans (auto-renew subscriptions) + refunds ----------
export async function createGatewayPlan({ provider, name, amountKobo }) {
  try {
    if (provider === 'flutterwave') {
      if (!process.env.FLUTTERWAVE_SECRET_KEY) return { ok: false, configured: false, error: 'Flutterwave not configured' };
      const r = await fetch('https://api.flutterwave.com/v3/payment-plans', { method: 'POST', headers: { Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ amount: amountKobo / 100, name, interval: 'monthly', duration: '12 months', currency: 'NGN' }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.data?.id) return { ok: false, configured: true, error: 'Flutterwave plan failed: ' + (d.message || r.status) };
      return { ok: true, plan_code: d.data.id };
    }
    if (!process.env.PAYSTACK_SECRET_KEY) return { ok: false, configured: false, error: 'Paystack not configured' };
    const r = await fetch('https://api.paystack.co/plan', { method: 'POST', headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ name, interval: 'monthly', amount: amountKobo, currency: 'NGN' }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.data?.plan_code) return { ok: false, configured: true, error: 'Paystack plan failed: ' + (d.message || r.status) };
    return { ok: true, plan_code: d.data.plan_code };
  } catch { return { ok: false, configured: true, error: 'gateway_plan_unreachable' }; }
}
export async function refundPayment({ provider, reference, amountKobo, reason }) {
  try {
    if (provider === 'flutterwave') {
      if (!process.env.FLUTTERWAVE_SECRET_KEY) return { ok: false, configured: false };
      const r = await fetch('https://api.flutterwave.com/v3/refunds', { method: 'POST', headers: { Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ tx_ref: reference, amount: amountKobo / 100, comments: reason || 'refund' }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return { ok: false, configured: true, error: d.message || ('status ' + r.status) };
      return { ok: true, configured: true, ref: d.data?.id || reference };
    }
    if (!process.env.PAYSTACK_SECRET_KEY) return { ok: false, configured: false };
    const r = await fetch('https://api.paystack.co/refund', { method: 'POST', headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ transaction: reference, amount: amountKobo, reason: reason || 'customer_request' }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || d.status === false) return { ok: false, configured: true, error: d.message || ('status ' + r.status) };
    return { ok: true, configured: true, ref: d.data?.reference || reference };
  } catch { return { ok: false, configured: true, error: 'gateway_refund_unreachable' }; }
}

// ---------- Web Push (RFC 8291 aes128gcm + VAPID ES256, stdlib only) ----------
function hkdf(ikm, salt, info, len) { return Buffer.from(hkdfSync('sha256', ikm, salt, info, len)); }
const b64url = (buf) => Buffer.from(buf).toString('base64url');
export async function sendWebPush(subscription, payloadObj) {
  const pub = process.env.VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv || !subscription?.keys?.p256dh || !subscription?.keys?.auth) return { ok: false, error: 'vapid_not_configured' };
  try {
    const uaPub = Buffer.from(subscription.keys.p256dh, 'base64url');
    const auth = Buffer.from(subscription.keys.auth, 'base64url');
    const eph = createECDH('prime256v1'); eph.generateKeys();
    const asPub = eph.getPublicKey(null, 'uncompressed');
    const shared = eph.computeSecret(uaPub);
    const salt = randomBytes(16);
    const ikm = hkdf(shared, auth, Buffer.concat([Buffer.from('Content-Encoding: auth\0'), Buffer.from('WebPush: info\0'), uaPub, asPub]), 32);
    const len32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
    const cek = hkdf(ikm, salt, Buffer.concat([Buffer.from('Content-Encoding: aes128gcm\0'), len32(32)]), 32);
    const nonce = hkdf(ikm, salt, Buffer.concat([Buffer.from('Content-Encoding: nonce\0'), len32(12)]), 12);
    const header = Buffer.concat([salt, len32(4096), Buffer.from([asPub.length]), asPub]);
    const cipher = createCipheriv('aes-128-gcm', cek, nonce);
    const payload = Buffer.from(JSON.stringify(payloadObj || {}), 'utf8');
    const ct = Buffer.concat([cipher.update(Buffer.concat([payload, Buffer.from([2])])), cipher.final(), cipher.getAuthTag()]);
    const body = Buffer.concat([header, ct]);
    const aud = new URL(subscription.endpoint).origin;
    const enc = (o) => b64url(Buffer.from(JSON.stringify(o)));
    const now = Math.floor(Date.now() / 1000);
    const unsigned = enc({ typ: 'JWT', alg: 'ES256' }) + '.' + enc({ aud, exp: now + 43200, sub: process.env.VAPID_SUBJECT || 'mailto:support@delgraautos.example' });
    const pubBuf = Buffer.from(pub, 'base64url');
    const jwk = { kty: 'EC', crv: 'P-256', x: b64url(pubBuf.subarray(1, 33)), y: b64url(pubBuf.subarray(33, 65)), d: priv };
    const sig = sign(null, Buffer.from(unsigned), { key: createPrivateKey({ key: jwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' });
    const jwt = unsigned + '.' + b64url(sig);
    const r = await fetch(subscription.endpoint, { method: 'POST', headers: { Authorization: `vapid t=${jwt}, k=${pub}`, 'Content-Type': 'application/octet-stream', 'Content-Encoding': 'aes128gcm', TTL: '86400', Urgency: 'normal' }, body });
    return { ok: r.ok, status: r.status };
  } catch (e) { return { ok: false, error: String(e.message || e) }; }
}
