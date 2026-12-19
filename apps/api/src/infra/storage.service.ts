import { Injectable } from '@nestjs/common';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { config } from '../config';
import { hmac, randomToken, safeEqual } from '../common/crypto';
import { PrismaService } from '../common/prisma.service';

export const ALLOWED_UPLOADS: Record<string, { types: string[]; maxBytes: number }> = {
  photo: { types: ['image/jpeg', 'image/png', 'image/webp'], maxBytes: 2 * 1024 * 1024 },
  verification: { types: ['image/jpeg', 'image/png', 'application/pdf'], maxBytes: 5 * 1024 * 1024 },
  resource: {
    types: [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'audio/mpeg',
      'image/png',
      'image/jpeg',
    ],
    maxBytes: 50 * 1024 * 1024,
  },
  // Lesson notes: PDF only, kept small for members on mobile data.
  notes: { types: ['application/pdf'], maxBytes: 5 * 1024 * 1024 },
  cover: { types: ['image/jpeg', 'image/png', 'image/webp'], maxBytes: 3 * 1024 * 1024 },
  // SVG is refused: it can carry script, and files are served from the app's own origin.
  logo: { types: ['image/png', 'image/jpeg', 'image/webp'], maxBytes: 1024 * 1024 },
  import: { types: ['text/csv', 'application/vnd.ms-excel', 'text/plain'], maxBytes: 5 * 1024 * 1024 },
};

const MAGIC: Record<string, (b: Buffer) => boolean> = {
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8,
  'image/png': (b) => b.subarray(0, 4).toString('hex') === '89504e47',
  'image/webp': (b) => b.subarray(8, 12).toString() === 'WEBP',
  'application/pdf': (b) => b.subarray(0, 4).toString() === '%PDF',
};

/**
 * File storage. Local disk with HMAC-signed links in development, S3 compatible storage in production.
 * Every file is private; access is through short-lived signed links (SRS 10.1).
 */
@Injectable()
export class StorageService {
  private s3: S3Client | null = null;
  constructor(private readonly prisma: PrismaService) {
    const c = config();
    if (c.STORAGE_DRIVER === 's3') {
      this.s3 = new S3Client({
        region: c.S3_REGION,
        endpoint: c.S3_ENDPOINT,
        forcePathStyle: !!c.S3_ENDPOINT,
        credentials: c.S3_ACCESS_KEY ? { accessKeyId: c.S3_ACCESS_KEY, secretAccessKey: c.S3_SECRET_KEY ?? '' } : undefined,
      });
    }
  }

  validate(purpose: string, contentType: string, buf: Buffer): string | null {
    const rule = ALLOWED_UPLOADS[purpose];
    if (!rule) return 'Unknown upload type.';
    if (!rule.types.includes(contentType)) return 'This file type is not allowed.';
    if (buf.length > rule.maxBytes) return `The file is too large. The limit is ${Math.round(rule.maxBytes / 1024 / 1024)} MB.`;
    const check = MAGIC[contentType];
    if (check && !check(buf)) return 'The file content does not match its type.';
    return null;
  }

  private localPath(key: string) {
    const base = resolve(config().STORAGE_LOCAL_DIR);
    const p = resolve(join(base, key));
    if (!p.startsWith(base)) throw new Error('bad key');
    return p;
  }

  async put(purpose: string, ownerId: string | null, contentType: string, buf: Buffer, ext = 'bin'): Promise<string> {
    const key = `${purpose}/${new Date().getUTCFullYear()}/${randomToken(16)}.${ext.replace(/[^a-z0-9]/gi, '').slice(0, 5)}`;
    if (this.s3) {
      await this.s3.send(new PutObjectCommand({ Bucket: config().S3_BUCKET, Key: key, Body: buf, ContentType: contentType }));
    } else {
      const p = this.localPath(key);
      await mkdir(dirname(p), { recursive: true });
      await writeFile(p, buf);
    }
    await this.prisma.fileObject.create({ data: { key, ownerId, purpose, contentType, size: buf.length } });
    return key;
  }

  async get(key: string): Promise<{ body: Buffer; contentType: string } | null> {
    const meta = await this.prisma.fileObject.findUnique({ where: { key } });
    if (!meta || meta.deletedAt) return null;
    if (this.s3) {
      const r = await this.s3.send(new GetObjectCommand({ Bucket: config().S3_BUCKET, Key: key }));
      const bytes = await r.Body!.transformToByteArray();
      return { body: Buffer.from(bytes), contentType: meta.contentType };
    }
    try {
      return { body: await readFile(this.localPath(key)), contentType: meta.contentType };
    } catch {
      return null;
    }
  }

  async remove(key: string) {
    if (this.s3) await this.s3.send(new DeleteObjectCommand({ Bucket: config().S3_BUCKET, Key: key })).catch(() => undefined);
    else await unlink(this.localPath(key)).catch(() => undefined);
    await this.prisma.fileObject.updateMany({ where: { key }, data: { deletedAt: new Date() } });
  }

  /** Short-lived link (default 10 minutes). */
  async signedUrl(key: string, ttlSec = 600, download = false): Promise<string> {
    if (this.s3) {
      return getSignedUrl(this.s3, new GetObjectCommand({ Bucket: config().S3_BUCKET, Key: key }), { expiresIn: ttlSec });
    }
    const exp = Math.floor(Date.now() / 1000) + ttlSec;
    const sig = hmac(`file:${key}:${exp}`);
    return `/api/files/${encodeURIComponent(key)}?exp=${exp}&sig=${sig}${download ? '&dl=1' : ''}`;
  }

  verifyLocal(key: string, exp: string, sig: string): boolean {
    const e = Number(exp);
    if (!e || e < Date.now() / 1000) return false;
    return safeEqual(sig, hmac(`file:${key}:${e}`));
  }
}
