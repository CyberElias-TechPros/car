// Provider adapters (§7 of master prompt). Core app never depends on a paid provider.
// Email: console (dev/$0 default) -> Resend free tier -> Brevo free tier. No key = console queue.
// When a free quota is exhausted these return {queued:true} and the app still works in-app (fail-safe).
import { createHash } from 'node:crypto';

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

// SMS: intentionally NOT implemented as a paid call. Nigeria SMS OTP has no reliable $0 tier.
// Adapter records the intent; staff can complete Level-1 by email OTP or manual callback (Tier-4 documented).
export async function sendSms({ phone, text }) {
  console.log(`[sms:adapter-disabled-$0] to=${phone} :: ${text.slice(0, 120)}`);
  return { queued: true, provider: 'none', reason: 'sms_requires_funded_provider_see_cost_ledger' };
}

export function sha256(bufOrStr) { return createHash('sha256').update(bufOrStr).digest('hex'); }
