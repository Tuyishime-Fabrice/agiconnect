import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseUUIDPipe, Post, Put, Query, UploadedFile, UseInterceptors } from '@nestjs/common';
import { z } from 'zod';
import { FAQ_PLACEMENTS, faqItemSchema, newsletterSchema, newsletterTokenSchema, teamMemberSchema } from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { SettingsService } from '../../common/settings.service';
import { RateLimitService } from '../../common/rate-limit.service';
import { StorageService } from '../../infra/storage.service';
import { NotificationService } from '../../infra/notifications.service';
import { Auth, ClientIp, Perm, Public, SkipCsrf } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';
import { randomToken, sha256 } from '../../common/crypto';
import { config } from '../../config';
import { upload } from '../profiles/profiles.controller';
import { M } from '../../i18n/messages';

const CONFIRM_DAYS = 7;

/**
 * Site content managed in admin without code changes (Phase 1): the About page Team section, the FAQ,
 * the newsletter (double opt-in, one-click unsubscribe) and the home page numbers.
 */
@Injectable()
export class SiteService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly settings: SettingsService,
    private readonly rl: RateLimitService,
    private readonly storage: StorageService,
    private readonly notify: NotificationService,
  ) {}

  // ------------------------------------------------------------ team and FAQ

  async team() {
    const rows = await this.prisma.teamMember.findMany({ where: { published: true }, orderBy: [{ order: 'asc' }, { createdAt: 'asc' }] });
    return Promise.all(rows.map(async (m) => ({ id: m.id, name: m.name, role: m.role, bio: m.bio, photoUrl: m.photoKey ? await this.storage.signedUrl(m.photoKey, 86400) : null })));
  }

  faq(placement: string) {
    if (!(FAQ_PLACEMENTS as readonly string[]).includes(placement)) throw new NotFoundException();
    return this.prisma.faqItem.findMany({ where: { published: true, placements: { has: placement } }, orderBy: [{ order: 'asc' }, { createdAt: 'asc' }], select: { id: true, question: true, answer: true } });
  }

  async saveTeam(actor: AuthContext, id: string | null, input: z.infer<typeof teamMemberSchema>, ip?: string) {
    const before = id ? await this.prisma.teamMember.findUnique({ where: { id } }) : null;
    const row = id ? await this.prisma.teamMember.update({ where: { id }, data: input }) : await this.prisma.teamMember.create({ data: input });
    await this.audit.log({ actorId: actor.userId, action: id ? 'team.update' : 'team.create', entity: 'team_member', entityId: row.id, before, after: row, ip });
    return row;
  }

  async saveFaq(actor: AuthContext, id: string | null, input: z.infer<typeof faqItemSchema>, ip?: string) {
    const before = id ? await this.prisma.faqItem.findUnique({ where: { id } }) : null;
    const row = id ? await this.prisma.faqItem.update({ where: { id }, data: input }) : await this.prisma.faqItem.create({ data: input });
    await this.audit.log({ actorId: actor.userId, action: id ? 'faq.update' : 'faq.create', entity: 'faq_item', entityId: row.id, before, after: row, ip });
    return row;
  }

  // ------------------------------------------------------------ newsletter

  private links(confirmToken: string | null, unsubscribeToken: string) {
    const app = config().APP_URL.replace(/\/$/, '');
    const api = config().API_PUBLIC_URL.replace(/\/$/, '');
    return {
      confirm: confirmToken ? `${app}/newsletter/confirm?token=${encodeURIComponent(confirmToken)}` : '',
      unsubscribe: `${app}/newsletter/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`,
      // RFC 8058 one-click: mail apps POST "List-Unsubscribe=One-Click" to this address.
      oneClick: `${api}/api/newsletter/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`,
    };
  }

  /**
   * Starts a sign-up. The reply is the same whether or not the address is already subscribed, so the form
   * cannot be used to find out who is on the list. A confirmed subscriber is not emailed again.
   */
  async subscribe(input: z.infer<typeof newsletterSchema>, ip?: string) {
    if (input.website) return { ok: true }; // honeypot
    await this.rl.enforce(`newsletter:${ip}`, 5, 3600);
    await this.rl.enforce(`newsletter:${sha256(input.email)}`, 3, 86400);
    const existing = await this.prisma.newsletterSubscriber.findUnique({ where: { email: input.email } });
    if (existing?.status === 'confirmed') {
      const topics = [...new Set([...existing.topics, ...input.topics])];
      await this.prisma.newsletterSubscriber.update({ where: { id: existing.id }, data: { topics } });
      return { ok: true };
    }
    const confirmToken = randomToken(24);
    const unsubscribeToken = randomToken(24);
    const data = {
      topics: input.topics,
      status: 'pending',
      confirmTokenHash: sha256(confirmToken),
      unsubscribeTokenHash: sha256(unsubscribeToken),
      consentText: M.site.newsletter.consentText(input.topics),
      consentAt: new Date(),
      confirmedAt: null,
      unsubscribedAt: null,
      source: input.source,
    };
    if (existing) await this.prisma.newsletterSubscriber.update({ where: { id: existing.id }, data });
    else await this.prisma.newsletterSubscriber.create({ data: { email: input.email, ...data } });
    const l = this.links(confirmToken, unsubscribeToken);
    await this.notify.emailAddress(input.email, M.site.newsletter.confirmSubject, M.site.newsletter.confirmBody(l.confirm, l.unsubscribe, input.topics), 'newsletter_confirm', {
      'List-Unsubscribe': `<${l.oneClick}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    });
    return { ok: true };
  }

  async confirm(token: string) {
    const s = await this.prisma.newsletterSubscriber.findUnique({ where: { confirmTokenHash: sha256(token) } });
    if (!s || s.status !== 'pending' || s.consentAt.getTime() < Date.now() - CONFIRM_DAYS * 86400_000) throw new BadRequestException({ title: M.site.newsletter.badLink, code: 'bad_link' });
    await this.prisma.newsletterSubscriber.update({ where: { id: s.id }, data: { status: 'confirmed', confirmedAt: new Date(), confirmTokenHash: null } });
    return { ok: true, topics: s.topics };
  }

  /** Works for any status and can be repeated, so a second click still shows "unsubscribed". */
  async unsubscribe(token: string) {
    const s = await this.prisma.newsletterSubscriber.findUnique({ where: { unsubscribeTokenHash: sha256(token) } });
    if (!s) throw new BadRequestException({ title: M.site.newsletter.badLink, code: 'bad_link' });
    if (s.status !== 'unsubscribed') await this.prisma.newsletterSubscriber.update({ where: { id: s.id }, data: { status: 'unsubscribed', unsubscribedAt: new Date(), confirmTokenHash: null } });
    return { ok: true };
  }

  async newsletterAdmin() {
    const [rows, groups] = await Promise.all([
      this.prisma.newsletterSubscriber.findMany({ orderBy: { createdAt: 'desc' }, take: 500, select: { id: true, email: true, topics: true, status: true, source: true, createdAt: true, confirmedAt: true, unsubscribedAt: true } }),
      this.prisma.newsletterSubscriber.groupBy({ by: ['status'], _count: true }),
    ]);
    const confirmed = await this.prisma.newsletterSubscriber.findMany({ where: { status: 'confirmed' }, select: { topics: true } });
    const byTopic: Record<string, number> = {};
    for (const c of confirmed) for (const t of c.topics) byTopic[t] = (byTopic[t] ?? 0) + 1;
    return { counts: Object.fromEntries(groups.map((g) => [g.status, g._count])), byTopic, rows };
  }

  // ------------------------------------------------------------ numbers

  /**
   * Members, events and partners counted from the database without demo or test data: accounts on reserved
   * ".example" addresses, "demo-" events, events created by such accounts, "-demo" organisations and
   * organisations created by such accounts. Hidden unless the setting home.showNumbers is on.
   */
  async numbers(force = false) {
    const visible = (await this.settings.get('home.showNumbers')) === true;
    if (!visible && !force) return { visible: false };
    const [[m], [e], [p]] = await Promise.all([
      this.prisma.$queryRaw<{ n: bigint }[]>`SELECT count(*) AS n FROM "user" WHERE status = 'active' AND "emailVerifiedAt" IS NOT NULL AND "anonymisedAt" IS NULL AND email NOT LIKE '%.example'`,
      this.prisma.$queryRaw<{ n: bigint }[]>`SELECT count(*) AS n FROM "event" e LEFT JOIN "user" u ON u.id = e."createdBy" WHERE e.status = 'published' AND e.slug NOT LIKE 'demo-%' AND (u.email IS NULL OR u.email NOT LIKE '%.example')`,
      this.prisma.$queryRaw<{ n: bigint }[]>`SELECT count(*) AS n FROM "organisation" o WHERE o.status IN ('active', 'renewal') AND o.slug NOT LIKE '%-demo'
        AND NOT EXISTS (SELECT 1 FROM "audit_log" a JOIN "user" u ON u.id = a."actorId" WHERE a.entity = 'organisation' AND a.action = 'organisation.create' AND a."entityId" = o.id::text AND u.email LIKE '%.example')`,
    ]);
    return { visible, members: Number(m.n), events: Number(e.n), partners: Number(p.n) };
  }
}

@Controller()
export class SiteController {
  constructor(
    private readonly site: SiteService,
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly audit: AuditService,
  ) {}

  @Public()
  @Get('team')
  team() {
    return this.site.team();
  }

  @Public()
  @Get('faq')
  faq(@Query('placement') placement = 'home') {
    return this.site.faq(placement);
  }

  @Public()
  @Get('numbers')
  numbers() {
    return this.site.numbers();
  }

  @Public()
  @Post('newsletter')
  @HttpCode(202)
  subscribe(@Body(new ZodPipe(newsletterSchema)) b: z.infer<typeof newsletterSchema>, @ClientIp() ip?: string) {
    return this.site.subscribe(b, ip);
  }

  @Public()
  @Post('newsletter/confirm')
  @HttpCode(200)
  confirm(@Body(new ZodPipe(newsletterTokenSchema)) b: { token: string }) {
    return this.site.confirm(b.token);
  }

  /** Accepts the token in the body (the unsubscribe page) or the query (one-click from a mail app, RFC 8058). */
  // Mail apps POST here for one-click unsubscribe (RFC 8058) without a session, so the CSRF check is skipped:
  // the unguessable token is what authorises it, and unsubscribing can only remove mail.
  @Public()
  @SkipCsrf()
  @Post('newsletter/unsubscribe')
  @HttpCode(200)
  unsubscribe(@Body() body: unknown, @Query('token') q?: string) {
    const fromBody = typeof body === 'object' && body && 'token' in body ? String((body as { token: unknown }).token) : undefined;
    const parsed = newsletterTokenSchema.safeParse({ token: fromBody ?? q });
    if (!parsed.success) throw new BadRequestException({ title: M.site.newsletter.badLink, code: 'bad_link' });
    return this.site.unsubscribe(parsed.data.token);
  }

  // ---- admin: team

  @Perm('pages.manage')
  @Get('admin/team')
  async adminTeam() {
    const rows = await this.prisma.teamMember.findMany({ orderBy: [{ order: 'asc' }, { createdAt: 'asc' }] });
    return Promise.all(rows.map(async (m) => ({ ...m, photoUrl: m.photoKey ? await this.storage.signedUrl(m.photoKey, 3600) : null })));
  }

  @Perm('pages.manage')
  @Post('admin/team')
  createTeam(@Auth() a: AuthContext, @Body(new ZodPipe(teamMemberSchema)) b: z.infer<typeof teamMemberSchema>, @ClientIp() ip?: string) {
    return this.site.saveTeam(a, null, b, ip);
  }

  @Perm('pages.manage')
  @Put('admin/team/:id')
  updateTeam(@Auth() a: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(teamMemberSchema)) b: z.infer<typeof teamMemberSchema>, @ClientIp() ip?: string) {
    return this.site.saveTeam(a, id, b, ip);
  }

  @Perm('pages.manage')
  @Post('admin/team/:id/photo')
  @UseInterceptors(upload(2))
  async teamPhoto(@Auth() a: AuthContext, @Param('id', ParseUUIDPipe) id: string, @UploadedFile() file?: Express.Multer.File, @ClientIp() ip?: string) {
    if (!file) throw new BadRequestException({ title: 'Choose a file to upload.' });
    const err = this.storage.validate('photo', file.mimetype, file.buffer);
    if (err) throw new BadRequestException({ title: err });
    const key = await this.storage.put('photo', null, file.mimetype, file.buffer, file.mimetype.split('/')[1]);
    const row = await this.prisma.teamMember.update({ where: { id }, data: { photoKey: key } });
    await this.audit.log({ actorId: a.userId, action: 'team.photo', entity: 'team_member', entityId: id, after: { photoKey: key }, ip });
    return row;
  }

  @Perm('pages.manage')
  @Delete('admin/team/:id')
  async deleteTeam(@Auth() a: AuthContext, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    const before = await this.prisma.teamMember.delete({ where: { id } });
    await this.audit.log({ actorId: a.userId, action: 'team.delete', entity: 'team_member', entityId: id, before, ip });
    return { ok: true };
  }

  // ---- admin: FAQ

  @Perm('pages.manage')
  @Get('admin/faq')
  adminFaq() {
    return this.prisma.faqItem.findMany({ orderBy: [{ order: 'asc' }, { createdAt: 'asc' }] });
  }

  @Perm('pages.manage')
  @Post('admin/faq')
  createFaq(@Auth() a: AuthContext, @Body(new ZodPipe(faqItemSchema)) b: z.infer<typeof faqItemSchema>, @ClientIp() ip?: string) {
    return this.site.saveFaq(a, null, b, ip);
  }

  @Perm('pages.manage')
  @Put('admin/faq/:id')
  updateFaq(@Auth() a: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(faqItemSchema)) b: z.infer<typeof faqItemSchema>, @ClientIp() ip?: string) {
    return this.site.saveFaq(a, id, b, ip);
  }

  @Perm('pages.manage')
  @Delete('admin/faq/:id')
  async deleteFaq(@Auth() a: AuthContext, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    const before = await this.prisma.faqItem.delete({ where: { id } });
    await this.audit.log({ actorId: a.userId, action: 'faq.delete', entity: 'faq_item', entityId: id, before, ip });
    return { ok: true };
  }

  // ---- admin: newsletter and numbers preview

  @Perm('announcements.send')
  @Get('admin/newsletter')
  newsletter() {
    return this.site.newsletterAdmin();
  }

  @Perm('pages.manage')
  @Get('admin/numbers')
  numbersPreview() {
    return this.site.numbers(true);
  }
}

@Module({ controllers: [SiteController], providers: [SiteService] })
export class SiteModule {}
