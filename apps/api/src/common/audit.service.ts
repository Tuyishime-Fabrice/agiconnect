import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { ipHash } from './crypto';

const SECRET_FIELDS = new Set(['passwordHash', 'totpSecret', 'recoveryCodeHashes', 'tokenHash', 'codeHash']);

function scrub(v: unknown): unknown {
  if (v == null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(scrub);
  const out: Record<string, unknown> = {};
  for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
    out[k] = SECRET_FIELDS.has(k) ? '[redacted]' : val instanceof Date ? val.toISOString() : scrub(val);
  }
  return out;
}

/** Append-only audit log for admin, payment and permission events (NFR-16). */
@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(entry: {
    actorId?: string | null;
    action: string;
    entity: string;
    entityId?: string | null;
    before?: unknown;
    after?: unknown;
    ip?: string | null;
  }) {
    await this.prisma.auditLog.create({
      data: {
        actorId: entry.actorId ?? null,
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId ?? null,
        before: entry.before === undefined ? undefined : (scrub(entry.before) as object),
        after: entry.after === undefined ? undefined : (scrub(entry.after) as object),
        ipHash: ipHash(entry.ip),
      },
    });
  }
}
