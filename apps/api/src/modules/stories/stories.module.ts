import { BadRequestException, Body, Controller, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseUUIDPipe, Post, Put, Query, UploadedFile, UseInterceptors } from '@nestjs/common';
import type { Prisma, Story } from '@prisma/client';
import { z } from 'zod';
import { slugify, STORY_OUTCOMES, storyStaffCreateSchema, storyStaffSchema, storySubmitSchema } from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { RateLimitService } from '../../common/rate-limit.service';
import { SettingsService } from '../../common/settings.service';
import { NotificationService } from '../../infra/notifications.service';
import { StorageService } from '../../infra/storage.service';
import { Auth, ClientIp, Perm, Public } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';
import { randomToken } from '../../common/crypto';
import { upload } from '../profiles/profiles.controller';
import { M } from '../../i18n/messages';

const listSchema = z.object({
  outcome: z.enum(STORY_OUTCOMES).optional(),
  pillar: z.string().uuid().optional(),
  featured: z.enum(['true']).optional(),
  limit: z.coerce.number().int().min(1).max(24).default(24),
});
const adminListSchema = z.object({ status: z.string().max(20).optional() });

/** Only these are ever shown publicly: published, with consent on record and not withdrawn. */
const PUBLIC: Prisma.StoryWhereInput = { status: 'published', consentWithdrawnAt: null };

/**
 * Success stories (Phase 3). Real members only, with consent: a member sends their own story (the consent
 * wording is stored with it), or staff record the written consent they hold. Staff review before anything
 * is published, and a member can take their story down at any time.
 */
@Injectable()
export class StoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly rl: RateLimitService,
    private readonly settings: SettingsService,
    private readonly notify: NotificationService,
    private readonly storage: StorageService,
  ) {}

  private async photoUrl(s: Story) {
    if (s.photoKey) return this.storage.signedUrl(s.photoKey, 86400);
    if (s.useProfilePhoto && s.userId) {
      const p = await this.prisma.memberProfile.findUnique({ where: { userId: s.userId }, select: { photoKey: true } });
      return p?.photoKey ? this.storage.signedUrl(p.photoKey, 86400) : null;
    }
    return null;
  }

  private async view(s: Story) {
    return { id: s.id, slug: s.slug, name: s.name, role: s.role, outcome: s.outcome, quote: s.quote, body: s.body, pillarIds: s.pillarIds, publishedAt: s.publishedAt, photoUrl: await this.photoUrl(s) };
  }

  private async uniqueSlug(name: string) {
    let slug = slugify(`${name}-story`).slice(0, 60);
    if (await this.prisma.story.findUnique({ where: { slug } })) slug += '-' + randomToken(3).toLowerCase();
    return slug;
  }

  async list(q: z.infer<typeof listSchema>) {
    const rows = await this.prisma.story.findMany({
      where: { ...PUBLIC, ...(q.outcome ? { outcome: q.outcome } : {}), ...(q.pillar ? { pillarIds: { has: q.pillar } } : {}), ...(q.featured ? { featured: true } : {}) },
      orderBy: [{ featured: 'desc' }, { publishedAt: 'desc' }],
      take: q.limit,
    });
    return Promise.all(rows.map((s) => this.view(s)));
  }

  async one(slug: string) {
    const s = await this.prisma.story.findFirst({ where: { slug, ...PUBLIC } });
    if (!s) throw new NotFoundException({ title: M.stories.notFound });
    return this.view(s);
  }

  // Member

  async mine(auth: AuthContext) {
    const rows = await this.prisma.story.findMany({ where: { userId: auth.userId }, orderBy: { createdAt: 'desc' } });
    return {
      consentText: M.stories.consentText,
      items: await Promise.all(rows.map(async (s) => ({ ...(await this.view(s)), status: s.status, createdAt: s.createdAt, reviewNote: s.status === 'rejected' ? s.reviewNote : null }))),
    };
  }

  async submit(auth: AuthContext, input: z.infer<typeof storySubmitSchema>) {
    await this.rl.enforce(`story:${auth.userId}`, 5, 86400);
    const waiting = await this.prisma.story.count({ where: { userId: auth.userId, status: 'submitted' } });
    if (waiting >= 3) throw new BadRequestException({ title: M.stories.tooMany });
    const now = new Date();
    const s = await this.prisma.story.create({
      data: {
        slug: await this.uniqueSlug(input.name),
        userId: auth.userId,
        name: input.name.trim(),
        role: input.role?.trim() || null,
        outcome: input.outcome,
        quote: input.quote.trim(),
        body: input.body.trim(),
        pillarIds: input.pillarIds,
        useProfilePhoto: input.useProfilePhoto,
        consentSource: 'member_form',
        consentAt: now,
        consentNote: M.stories.consentText,
      },
    });
    await this.prisma.consentRecord.create({ data: { userId: auth.userId, purpose: 'success_story', version: await this.settings.get('privacy.wordingVersion'), granted: true } });
    return { id: s.id, status: s.status };
  }

  /** The member takes their story down. It stops showing at once and cannot be republished by staff. */
  async withdraw(auth: AuthContext, id: string) {
    const s = await this.prisma.story.findUnique({ where: { id } });
    if (!s || s.userId !== auth.userId) throw new NotFoundException({ title: M.stories.notFound });
    if (s.consentWithdrawnAt) return { ok: true, message: M.stories.withdrawn };
    await this.prisma.story.update({ where: { id }, data: { consentWithdrawnAt: new Date(), status: 'withdrawn', featured: false } });
    await this.prisma.consentRecord.create({ data: { userId: auth.userId, purpose: 'success_story', version: await this.settings.get('privacy.wordingVersion'), granted: false } });
    await this.audit.log({ actorId: auth.userId, action: 'story.withdraw', entity: 'story', entityId: id });
    return { ok: true, message: M.stories.withdrawn };
  }

  // Staff

  async adminList(q: z.infer<typeof adminListSchema>) {
    const rows = await this.prisma.story.findMany({ where: q.status ? { status: q.status } : {}, orderBy: [{ status: 'asc' }, { createdAt: 'desc' }], take: 200 });
    return Promise.all(rows.map(async (s) => ({ ...s, photoUrl: await this.photoUrl(s) })));
  }

  async adminOne(id: string) {
    const s = await this.prisma.story.findUnique({ where: { id } });
    if (!s) throw new NotFoundException({ title: M.stories.notFound });
    return { ...s, photoUrl: await this.photoUrl(s) };
  }

  async create(actor: AuthContext, input: z.infer<typeof storyStaffCreateSchema>, ip?: string) {
    const { consentConfirmed: _c, consentNote, ...rest } = input;
    const s = await this.prisma.story.create({
      data: {
        ...rest,
        role: rest.role?.trim() || null,
        reviewNote: rest.reviewNote?.trim() || null,
        slug: await this.uniqueSlug(rest.name),
        consentSource: 'staff_recorded',
        consentAt: new Date(),
        consentNote: consentNote.trim(),
        reviewedBy: actor.userId,
        publishedAt: rest.status === 'published' ? new Date() : null,
      },
    });
    await this.audit.log({ actorId: actor.userId, action: 'story.create', entity: 'story', entityId: s.id, after: s, ip });
    return s;
  }

  async update(actor: AuthContext, id: string, input: z.infer<typeof storyStaffSchema>, ip?: string) {
    const before = await this.prisma.story.findUnique({ where: { id } });
    if (!before) throw new NotFoundException({ title: M.stories.notFound });
    // A withdrawn story stays down: consent is gone and only the member can send a new one.
    if (before.consentWithdrawnAt) throw new BadRequestException({ title: M.stories.noConsent });
    const publishing = input.status === 'published' && before.status !== 'published';
    const s = await this.prisma.story.update({
      where: { id },
      data: {
        ...input,
        role: input.role?.trim() || null,
        reviewNote: input.reviewNote?.trim() || null,
        featured: input.status === 'published' ? input.featured : false,
        reviewedBy: actor.userId,
        publishedAt: publishing ? new Date() : input.status === 'published' ? before.publishedAt : null,
      },
    });
    await this.audit.log({ actorId: actor.userId, action: 'story.update', entity: 'story', entityId: id, before, after: s, ip });
    if (s.userId && before.status !== s.status) {
      if (s.status === 'published') await this.notify.notify(s.userId, { category: 'account', type: 'story_published', title: M.stories.publishedTitle, body: M.stories.publishedBody, link: `/stories/${s.slug}` });
      if (s.status === 'rejected') await this.notify.notify(s.userId, { category: 'account', type: 'story_rejected', title: M.stories.rejectedTitle, body: M.stories.rejectedBody(s.reviewNote), link: '/me/stories' });
    }
    return s;
  }

  async photo(actor: AuthContext, id: string, file: Express.Multer.File | undefined, ip?: string) {
    if (!file) throw new BadRequestException({ title: 'Choose a file to upload.' });
    const err = this.storage.validate('photo', file.mimetype, file.buffer);
    if (err) throw new BadRequestException({ title: err });
    const before = await this.prisma.story.findUnique({ where: { id } });
    if (!before) throw new NotFoundException({ title: M.stories.notFound });
    const key = await this.storage.put('photo', null, file.mimetype, file.buffer, file.mimetype.split('/')[1]);
    if (before.photoKey) await this.storage.remove(before.photoKey);
    await this.prisma.story.update({ where: { id }, data: { photoKey: key, useProfilePhoto: false } });
    await this.audit.log({ actorId: actor.userId, action: 'story.photo', entity: 'story', entityId: id, after: { photoKey: key }, ip });
    return { ok: true };
  }
}

@Controller()
export class StoriesController {
  constructor(private readonly stories: StoriesService) {}

  @Public()
  @Get('stories')
  list(@Query(new ZodPipe(listSchema)) q: z.infer<typeof listSchema>) {
    return this.stories.list(q);
  }

  @Public()
  @Get('stories/:slug')
  one(@Param('slug') slug: string) {
    return this.stories.one(slug);
  }

  @Get('me/stories')
  mine(@Auth() auth: AuthContext) {
    return this.stories.mine(auth);
  }

  @Post('me/stories')
  submit(@Auth() auth: AuthContext, @Body(new ZodPipe(storySubmitSchema)) b: z.infer<typeof storySubmitSchema>) {
    return this.stories.submit(auth, b);
  }

  @Post('me/stories/:id/withdraw')
  @HttpCode(200)
  withdraw(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.stories.withdraw(auth, id);
  }

  @Perm('pages.manage')
  @Get('admin/stories')
  adminList(@Query(new ZodPipe(adminListSchema)) q: z.infer<typeof adminListSchema>) {
    return this.stories.adminList(q);
  }

  @Perm('pages.manage')
  @Get('admin/stories/:id')
  adminOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.stories.adminOne(id);
  }

  @Perm('pages.manage')
  @Post('admin/stories')
  create(@Auth() auth: AuthContext, @Body(new ZodPipe(storyStaffCreateSchema)) b: z.infer<typeof storyStaffCreateSchema>, @ClientIp() ip?: string) {
    return this.stories.create(auth, b, ip);
  }

  @Perm('pages.manage')
  @Put('admin/stories/:id')
  update(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(storyStaffSchema)) b: z.infer<typeof storyStaffSchema>, @ClientIp() ip?: string) {
    return this.stories.update(auth, id, b, ip);
  }

  @Perm('pages.manage')
  @Post('admin/stories/:id/photo')
  @UseInterceptors(upload(2))
  photo(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @UploadedFile() file?: Express.Multer.File, @ClientIp() ip?: string) {
    return this.stories.photo(auth, id, file, ip);
  }
}

@Module({ controllers: [StoriesController], providers: [StoriesService], exports: [StoriesService] })
export class StoriesModule {}
