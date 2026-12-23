import { BadRequestException, Controller, Get, HttpCode, NotFoundException, Param, PayloadTooLargeException, Post, Put, Query, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { Public } from '../../common/decorators';
import { PrismaService } from '../../common/prisma.service';
import { StorageService } from '../../infra/storage.service';
import { devOutbox } from '../../infra/channels';
import { config, isDevTools } from '../../config';
import { RateLimitService } from '../../common/rate-limit.service';

@Controller()
export class SystemController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly rl: RateLimitService,
  ) {}

  @Public()
  @Get('health')
  async health() {
    await this.prisma.$queryRaw`select 1`;
    return { status: 'ok', time: new Date().toISOString() };
  }

  /** Serves local files through short-lived signed links (development and single-server installs). */
  @Public()
  @Get('files/*key')
  async file(@Param('key') key: string | string[], @Query('exp') exp: string, @Query('sig') sig: string, @Query('dl') dl: string, @Res() res: Response) {
    const k = Array.isArray(key) ? key.join('/') : key;
    if (!this.storage.verifyLocal(k, exp, sig)) throw new NotFoundException();
    const f = await this.storage.get(k);
    if (!f) throw new NotFoundException();
    res.setHeader('Content-Type', f.contentType);
    res.setHeader('Cache-Control', 'private, max-age=600');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    // Uploaded files never run script, even if one slips past the type checks.
    res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox");
    if (dl || !f.contentType.startsWith('image/')) res.setHeader('Content-Disposition', `${dl ? 'attachment' : 'inline'}; filename="${k.split('/').pop()}"`);
    res.send(f.body);
  }

  /**
   * Local disk only: receives one file sent to a signed upload address (AGI Learn assignments). The signature fixes the
   * key and the size; reading stops as soon as more bytes arrive than were signed for. With S3 the browser sends files
   * straight to the bucket, so this address does not exist.
   */
  @Public()
  @Put('uploads/*key')
  @HttpCode(204)
  async upload(@Param('key') key: string | string[], @Query('size') size: string, @Query('exp') exp: string, @Query('sig') sig: string, @Req() req: Request) {
    const k = Array.isArray(key) ? key.join('/') : key;
    if (config().STORAGE_DRIVER !== 'local' || !this.storage.verifyUpload(k, size, exp, sig)) throw new NotFoundException();
    const limit = Number(size);
    const chunks: Buffer[] = [];
    let total = 0;
    for await (const chunk of req as AsyncIterable<Buffer>) {
      total += chunk.length;
      if (total > limit) throw new PayloadTooLargeException();
      chunks.push(chunk);
    }
    if (total !== limit) throw new BadRequestException({ title: 'The file did not arrive in full. Try again.' });
    await this.storage.writeLocal(k, Buffer.concat(chunks));
  }

  /**
   * Messages captured by the mock email, SMS and WhatsApp adapters. Never available in production.
   * Reads the message log as well as this process's memory, because the worker usually does the sending.
   */
  @Public()
  @Get('dev/outbox')
  async outbox(@Query('to') to?: string) {
    if (!isDevTools()) throw new NotFoundException();
    const rows = await this.prisma.outboundMessage.findMany({
      where: { status: { in: ['sent', 'queued', 'sending'] }, ...(to ? { toAddress: to } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: { channel: true, toAddress: true, subject: true, body: true, headers: true, createdAt: true },
    });
    const stored = rows.map((r) => ({ channel: r.channel, to: r.toAddress, subject: r.subject ?? undefined, body: r.body, ...(r.headers ? { headers: r.headers } : {}), at: r.createdAt.toISOString() }));
    const memory = devOutbox.filter((m) => !to || m.to === to);
    return [...memory, ...stored].slice(0, 50);
  }

  /** Clears rate-limit counters so automated end-to-end runs can repeat. Development tools only. */
  @Public()
  @Post('dev/rate-limits/reset')
  @HttpCode(204)
  async resetRateLimits() {
    if (!isDevTools()) throw new NotFoundException();
    await this.rl.reset();
  }
}
