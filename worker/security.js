// Stdlib security: scrypt passwords, timing-safe compares, RFC 6238 TOTP (staff MFA).
import { scryptSync, randomBytes, createHmac, timingSafeEqual, createHash, createCipheriv, createDecipheriv } from 'node:crypto';

export function hashPassword(pw) {
  const salt = randomBytes(16).toString('hex');
  return { salt, hash: scryptSync(pw, salt, 64).toString('hex') };
}
export function verifyPassword(pw, salt, hash) {
  const h = scryptSync(pw, salt, 64);
  const exp = Buffer.from(hash, 'hex');
  return h.length === exp.length && timingSafeEqual(h, exp);
}
export const randomToken = () => randomBytes(32).toString('hex');
export const hashToken = (t) => createHmac('sha256', 'marketplace-session-v1').update(t).digest('hex');

const b32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function totpSecret() { const b = randomBytes(20); let s = ''; for (const byte of b) s += b32[byte % 32]; return s; }
function b32decode(s) {
  const clean = s.toUpperCase().replace(/=+$/, ''); let bits = 0, val = 0; const out = [];
  for (const c of clean) { const idx = b32.indexOf(c); if (idx < 0) continue; val = (val << 5) | idx; bits += 5; if (bits >= 8) { out.push((val >> (bits - 8)) & 0xff); bits -= 8; } }
  return Buffer.from(out);
}
export function totpCode(secret, timeStep = Math.floor(Date.now() / 30000)) {
  const key = b32decode(secret); const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(timeStep));
  const h = createHmac('sha1', key).update(msg).digest();
  const o = h[h.length - 1] & 0x0f;
  return String(((h[o] & 0x7f) << 24 | (h[o + 1] & 0xff) << 16 | (h[o + 2] & 0xff) << 8 | (h[o + 3] & 0xff)) % 1000000).padStart(6, '0');
}
export function verifyTotp(secret, code) {
  secret = decryptSecret(secret);
  if (!secret || !/^\d{6}$/.test(code || '')) return false;
  const step = Math.floor(Date.now() / 30000);
  return [step - 1, step, step + 1].some((s) => totpCode(secret, s) === code);
}
export const otpauthUrl = (secret, email) =>
  `otpauth://totp/Marketplace:${encodeURIComponent(email)}?secret=${secret}&issuer=ManagedMarketplace&digits=6&period=30`;

// TOTP secrets encrypted at rest (AES-256-GCM) when APP_ENCRYPTION_KEY is set.
// Without a key, values pass through unchanged (dev/$0) so existing setups keep working.
function encKey() { return process.env.APP_ENCRYPTION_KEY ? createHash('sha256').update(process.env.APP_ENCRYPTION_KEY).digest() : null; }
export function encryptSecret(plain) {
  const key = encKey(); if (!key || !plain) return plain;
  const iv = randomBytes(12); const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  return `enc:v1:${iv.toString('hex')}:${cipher.getAuthTag().toString('hex')}:${ct.toString('hex')}`;
}
export function decryptSecret(stored) {
  if (!stored || !String(stored).startsWith('enc:v1:')) return stored || '';
  const key = encKey(); if (!key) return null;
  try {
    const [, , ivHex, tagHex, ctHex] = String(stored).split(':');
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    return Buffer.concat([decipher.update(Buffer.from(ctHex, 'hex')), decipher.final()]).toString('utf8');
  } catch { return null; }
}
