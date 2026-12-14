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

/**
 * Encryption of secrets stored at rest, such as staff authenticator seeds (AES-256-GCM).
 *
 * The key is ENCRYPTION_KEY, kept apart from SESSION_SECRET so either can be rotated without breaking the
 * other. Ciphertexts name the key that made them ("v2.<key id>...."), so old keys listed in
 * ENCRYPTION_KEY_PREVIOUS keep working during a rotation. "v1" ciphertexts come from the first build, whose key
 * was derived from SESSION_SECRET; they are still read, and are re-encrypted on use or by `secrets:reencrypt`.
 */
const DEV_KEY = createHash('sha256').update('dev-only-encryption-key').digest();

/** Decodes a base64 key of exactly 32 bytes, or returns null. */
export function parseKey(v: string | undefined): Buffer | null {
  if (!v) return null;
  const b = Buffer.from(v.trim(), 'base64');
  return b.length === 32 ? b : null;
}

const keyId = (key: Buffer) => createHash('sha256').update(key).digest('hex').slice(0, 8);

function currentKey(): Buffer {
  return parseKey(config().ENCRYPTION_KEY) ?? DEV_KEY; // production refuses to start without a valid key (config.ts)
}

function knownKeys(): Map<string, Buffer> {
  const keys = new Map<string, Buffer>();
  const cur = currentKey();
  keys.set(keyId(cur), cur);
  for (const v of (config().ENCRYPTION_KEY_PREVIOUS ?? '').split(',')) {
    const k = parseKey(v);
    if (k) keys.set(keyId(k), k);
  }
  return keys;
}

const legacyKey = () => createHash('sha256').update('enc:' + config().SESSION_SECRET).digest();

export function encrypt(plain: string): string {
  const key = currentKey();
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key, iv);
  const body = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return ['v2', keyId(key), iv.toString('base64url'), c.getAuthTag().toString('base64url'), body.toString('base64url')].join('.');
}

function open(key: Buffer, iv: string, tag: string, body: string): string {
  const d = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64url'));
  d.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([d.update(Buffer.from(body, 'base64url')), d.final()]).toString('utf8');
}

export function decrypt(token: string): string {
  const parts = token.split('.');
  if (parts[0] === 'v2' && parts.length === 5) {
    const key = knownKeys().get(parts[1]);
    if (!key) throw new Error('ciphertext made with an unknown key: add it to ENCRYPTION_KEY_PREVIOUS');
    return open(key, parts[2], parts[3], parts[4]);
  }
  if (parts[0] === 'v1' && parts.length === 4) return open(legacyKey(), parts[1], parts[2], parts[3]);
  throw new Error('bad ciphertext');
}

/** True when a ciphertext was not made with the current key, so it should be encrypted again. */
export function isStale(token: string): boolean {
  const parts = token.split('.');
  return !(parts[0] === 'v2' && parts[1] === keyId(currentKey()));
}
