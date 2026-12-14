import { PrismaClient } from '@prisma/client';
import { decrypt, encrypt, isStale } from '../common/crypto';

/**
 * Re-encrypts every stored secret with the current ENCRYPTION_KEY.
 * Run after setting ENCRYPTION_KEY for the first time, and after each key rotation, before removing the old key
 * from ENCRYPTION_KEY_PREVIOUS (or before changing SESSION_SECRET, for secrets from the first build).
 * Safe to run more than once: secrets already under the current key are left alone.
 * Prints counts only, never a secret.
 */
export async function reencryptSecrets(prisma: PrismaClient) {
  const users = await prisma.user.findMany({ where: { totpSecret: { not: null } }, select: { id: true, totpSecret: true } });
  let updated = 0;
  const failed: string[] = [];
  for (const u of users) {
    if (!u.totpSecret || !isStale(u.totpSecret)) continue;
    try {
      // Only update the row if it still holds the value read above, so a concurrent change is not overwritten.
      const r = await prisma.user.updateMany({ where: { id: u.id, totpSecret: u.totpSecret }, data: { totpSecret: encrypt(decrypt(u.totpSecret)) } });
      updated += r.count;
    } catch {
      failed.push(u.id);
    }
  }
  return { checked: users.length, updated, failed };
}

if (require.main === module) {
  const prisma = new PrismaClient();
  reencryptSecrets(prisma)
    .then((r) => {
      console.log(`Checked ${r.checked} stored secrets, re-encrypted ${r.updated}.`);
      if (r.failed.length) {
        console.error(`${r.failed.length} could not be read with the configured keys (user ids: ${r.failed.join(', ')}). Add the old key to ENCRYPTION_KEY_PREVIOUS and run again, or ask those staff members to set up two-factor again.`);
        process.exitCode = 1;
      }
    })
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
