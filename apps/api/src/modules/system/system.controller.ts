import { Controller, Get, NotFoundException, Param, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Public } from '../../common/decorators';
import { PrismaService } from '../../common/prisma.service';
import { StorageService } from '../../infra/storage.service';
import { devOutbox } from '../../infra/channels';
import { isDevTools } from '../../config';

@Controller()
export class SystemController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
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
    if (dl || !f.contentType.startsWith('image/')) res.setHeader('Content-Disposition', `${dl ? 'attachment' : 'inline'}; filename="${k.split('/').pop()}"`);
    res.send(f.body);
  }

  /** Messages captured by the mock email, SMS and WhatsApp adapters. Never available in production. */
  @Public()
  @Get('dev/outbox')
  outbox(@Query('to') to?: string) {
    if (!isDevTools()) throw new NotFoundException();
    return devOutbox.filter((m) => !to || m.to === to).slice(0, 50);
  }
}
