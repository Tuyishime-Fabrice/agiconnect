import { Body, Controller, ForbiddenException, Get, HttpCode, Logger, Module, Post, Query, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { normaliseRwPhone } from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { SettingsService } from '../../common/settings.service';
import { WhatsAppAdapter } from '../../infra/channels';
import { Auth, Public, SkipCsrf } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';
import { config } from '../../config';

const readSchema = z.object({ ids: z.array(z.string().uuid()).max(200).optional(), all: z.boolean().optional() });

@Controller()
export class NotificationsController {
  private log = new Logger('WhatsAppInbound');
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly wa: WhatsAppAdapter,
  ) {}

  @Get('me/notifications')
  async list(@Auth() auth: AuthContext, @Query('page') page?: string) {
    const p = Math.max(1, Number(page) || 1);
    const [items, unread] = await Promise.all([
      this.prisma.notification.findMany({ where: { userId: auth.userId }, orderBy: { createdAt: 'desc' }, take: 30, skip: (p - 1) * 30 }),
      this.prisma.notification.count({ where: { userId: auth.userId, readAt: null } }),
    ]);
    return { items, unread, page: p };
  }

  @Get('me/notifications/unread')
  async unread(@Auth() auth: AuthContext) {
    return { unread: await this.prisma.notification.count({ where: { userId: auth.userId, readAt: null } }) };
  }

  @Post('me/notifications/read')
  @HttpCode(200)
  async read(@Auth() auth: AuthContext, @Body(new ZodPipe(readSchema)) b: z.infer<typeof readSchema>) {
    await this.prisma.notification.updateMany({ where: { userId: auth.userId, readAt: null, ...(b.all ? {} : { id: { in: b.ids ?? [] } }) }, data: { readAt: new Date() } });
    return { ok: true };
  }

  /** Meta webhook verification handshake. */
  @Public()
  @Get('whatsapp/webhook')
  verify(@Query('hub.mode') mode: string, @Query('hub.verify_token') token: string, @Query('hub.challenge') challenge: string, @Res() res: Response) {
    const expected = config().WHATSAPP_VERIFY_TOKEN;
    if (mode === 'subscribe' && expected && token === expected) return res.status(200).send(challenge);
    return res.status(403).send('forbidden');
  }

  /** Inbound messages: only STOP is processed in the MVP (D-22). Everything else is logged without content. */
  @Public()
  @SkipCsrf()
  @Post('whatsapp/webhook')
  @HttpCode(200)
  async inbound(@Req() req: Request) {
    if (!this.wa.verifySignature(req.rawBody, req.headers['x-hub-signature-256'] as string | undefined)) throw new ForbiddenException();
    const body = req.body as { entry?: { changes?: { value?: { messages?: { from: string; type: string; text?: { body?: string } }[] } }[] }[] };
    const messages = body.entry?.flatMap((e) => e.changes?.flatMap((c) => c.value?.messages ?? []) ?? []) ?? [];
    for (const m of messages) {
      const text = (m.text?.body ?? '').trim().toUpperCase();
      if (['STOP', 'UNSUBSCRIBE', 'HAGARIKA', 'ARRET', 'ARRÊT'].includes(text)) {
        const phone = normaliseRwPhone(m.from) ?? m.from;
        const holders = await this.prisma.channelConsent.findMany({ where: { channel: 'whatsapp', address: phone, granted: true }, distinct: ['userId'] });
        const version = await this.settings.get('privacy.wordingVersion');
        for (const h of holders) {
          await this.prisma.channelConsent.create({ data: { userId: h.userId, channel: 'whatsapp', granted: false, address: null, wordingVersion: version, source: 'whatsapp_stop' } });
        }
        this.log.log(`STOP processed for ${holders.length} account(s)`);
      }
    }
    return { ok: true };
  }
}

@Module({ controllers: [NotificationsController] })
export class NotificationsModule {}
