import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { config } from '../config';

export const randomToken = (bytes = 32) => randomBytes(bytes).toString('base64url');
export const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');
export const hmac = (v: string, secret = config().SESSION_SECRET) => createHmac('sha256', secret).update(v).digest('base64url');

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export const sixDigitCode = () => String(randomInt(0, 1_000_000)).padStart(6, '0');

/** Short, unambiguous verification code for certificates, for example "AGI-7KQ2-M9XD". */
export function shortCode(prefix = 'AGI'): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const pick = () => Array.from({ length: 4 }, () => alphabet[randomInt(0, alphabet.length)]).join('');
  return `${prefix}-${pick()}-${pick()}`;
}

/** IPs are stored only as a keyed hash (logs exclude personal data, SRS 10.1). */
export const ipHash = (ip?: string | null) => (ip ? hmac('ip:' + ip).slice(0, 24) : null);

import { createCipheriv, createDecipheriv } from 'node:crypto';

function encKey() {
  return createHash('sha256').update('enc:' + config().SESSION_SECRET).digest();
}

/** AES-256-GCM for secrets stored at rest, such as TOTP seeds. */
export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', encKey(), iv);
  const body = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return ['v1', iv.toString('base64url'), c.getAuthTag().toString('base64url'), body.toString('base64url')].join('.');
}

export function decrypt(token: string): string {
  const [v, iv, tag, body] = token.split('.');
  if (v !== 'v1') throw new Error('bad ciphertext');
  const d = createDecipheriv('aes-256-gcm', encKey(), Buffer.from(iv, 'base64url'));
  d.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([d.update(Buffer.from(body, 'base64url')), d.final()]).toString('utf8');
}
