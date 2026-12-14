import { randomBytes } from 'node:crypto';
import { decrypt, encrypt, isStale } from '../src/common/crypto';
import { config, resetConfigForTests } from '../src/config';
import { legacyEncrypt } from './helpers';

const KEY_A = randomBytes(32).toString('base64');
const KEY_B = randomBytes(32).toString('base64');

function withEnv(env: Record<string, string | undefined>, fn: () => void) {
  const before = Object.fromEntries(Object.keys(env).map((k) => [k, process.env[k]]));
  try {
    for (const [k, v] of Object.entries(env)) v === undefined ? delete process.env[k] : (process.env[k] = v);
    resetConfigForTests();
    fn();
  } finally {
    for (const [k, v] of Object.entries(before)) v === undefined ? delete process.env[k] : (process.env[k] = v);
    resetConfigForTests();
  }
}

describe('encryption of stored secrets', () => {
  it('encrypts with ENCRYPTION_KEY, independent of SESSION_SECRET', () => {
    let token = '';
    withEnv({ ENCRYPTION_KEY: KEY_A, SESSION_SECRET: 'a'.repeat(40) }, () => {
      token = encrypt('JBSWY3DPEHPK3PXP');
      expect(token.startsWith('v2.')).toBe(true);
      expect(isStale(token)).toBe(false);
    });
    // Rotating the session secret no longer breaks stored secrets.
    withEnv({ ENCRYPTION_KEY: KEY_A, SESSION_SECRET: 'b'.repeat(40) }, () => {
      expect(decrypt(token)).toBe('JBSWY3DPEHPK3PXP');
    });
  });

  it('reads secrets from the first build and marks them for re-encryption', () => {
    withEnv({ ENCRYPTION_KEY: KEY_A }, () => {
      const old = legacyEncrypt('OLDSECRET');
      expect(decrypt(old)).toBe('OLDSECRET');
      expect(isStale(old)).toBe(true);
    });
  });

  it('supports key rotation through ENCRYPTION_KEY_PREVIOUS', () => {
    let token = '';
    withEnv({ ENCRYPTION_KEY: KEY_A }, () => {
      token = encrypt('ROTATE');
    });
    withEnv({ ENCRYPTION_KEY: KEY_B, ENCRYPTION_KEY_PREVIOUS: KEY_A }, () => {
      expect(decrypt(token)).toBe('ROTATE');
      expect(isStale(token)).toBe(true);
      expect(isStale(encrypt('ROTATE'))).toBe(false);
    });
    withEnv({ ENCRYPTION_KEY: KEY_B, ENCRYPTION_KEY_PREVIOUS: undefined }, () => {
      expect(() => decrypt(token)).toThrow(/unknown key/);
    });
  });

  it('rejects tampered ciphertexts', () => {
    withEnv({ ENCRYPTION_KEY: KEY_A }, () => {
      const parts = encrypt('TAMPER').split('.');
      parts[4] = Buffer.from('changed').toString('base64url');
      expect(() => decrypt(parts.join('.'))).toThrow();
    });
  });

  it('refuses to start in production without a separate 32 byte key', () => {
    const prod = { NODE_ENV: 'production', PAYMENT_PROVIDER: 'flutterwave', SESSION_SECRET: 'x'.repeat(44), COOKIE_SECURE: 'true', ENABLE_DEV_TOOLS: 'false' };
    withEnv({ ...prod, ENCRYPTION_KEY: undefined }, () => expect(() => config()).toThrow(/ENCRYPTION_KEY/));
    withEnv({ ...prod, ENCRYPTION_KEY: Buffer.alloc(16).toString('base64') }, () => expect(() => config()).toThrow(/ENCRYPTION_KEY/));
    const same = randomBytes(32).toString('base64');
    withEnv({ ...prod, SESSION_SECRET: same, ENCRYPTION_KEY: same }, () => expect(() => config()).toThrow(/differ/));
    withEnv({ ...prod, ENCRYPTION_KEY: KEY_A }, () => expect(config().ENCRYPTION_KEY).toBe(KEY_A));
  });
});
