// Provider adapters (§7 of master prompt). Core app never depends on a paid provider.
// Email: console (dev/$0 default) -> Resend free tier -> Brevo free tier. No key = console queue.
// When a free quota is exhausted these return {queued:true} and the app still works in-app (fail-safe).
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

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
export async function initializePayment({ provider, amountKobo, email, reference, callbackUrl }) {
  try {
    if (provider === 'flutterwave') {
      if (!process.env.FLUTTERWAVE_SECRET_KEY) return { ok: false, error: 'Flutterwave not configured (set FLUTTERWAVE_SECRET_KEY)' };
      const r = await fetch('https://api.flutterwave.com/v3/payments', { method: 'POST', headers: { Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ tx_ref: reference, amount: amountKobo / 100, currency: 'NGN', redirect_url: callbackUrl || '', payment_options: 'card,transfer,banktransfer', customer: { email }, customizations: { title: 'Delgra Autos', description: 'Vehicle purchase / dealer plan' } }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.data?.link) return { ok: false, error: 'Flutterwave initialize failed: ' + (d.message || r.status) };
      return { ok: true, authorization_url: d.data.link, reference, provider };
    }
    if (!process.env.PAYSTACK_SECRET_KEY) return { ok: false, error: 'Paystack not configured (set PAYSTACK_SECRET_KEY)' };
    const r = await fetch('https://api.paystack.co/transaction/initialize', { method: 'POST', headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, amount: amountKobo, reference, callback_url: callbackUrl || undefined, currency: 'NGN' }) });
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
