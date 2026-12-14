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
