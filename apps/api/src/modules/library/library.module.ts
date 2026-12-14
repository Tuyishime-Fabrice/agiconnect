import { BadRequestException, Body, Controller, ForbiddenException, Get, Injectable, Module, NotFoundException, Param, ParseUUIDPipe, Post, Put, Query, UploadedFile, UseInterceptors, UnauthorizedException } from '@nestjs/common';
import type { Prisma, Resource } from '@prisma/client';
import { z } from 'zod';
import { resourceSchema, slugify } from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { StorageService } from '../../infra/storage.service';
import { AnalyticsService } from '../../infra/analytics.service';
import { Auth, ClientIp, MaybeAuth, OptionalAuth, Perm } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';
import { randomToken } from '../../common/crypto';
import { upload } from '../profiles/profiles.controller';
import { M } from '../../i18n/messages';

const listSchema = z.object({ q: z.string().trim().max(120).optional(), type: z.string().max(30).optional(), pillar: z.string().uuid().optional(), page: z.coerce.number().int().min(1).default(1) });

export function canOpen(r: Pick<Resource, 'accessLevel'>, auth?: AuthContext): 'ok' | 'sign_in' | 'upgrade' {
  if (r.accessLevel === 'public') return 'ok';
  if (!auth) return 'sign_in';
  if (r.accessLevel === 'explorer') return 'ok';
  return auth.entitlements.has('library.full') ? 'ok' : 'upgrade';
}

/** Library with tier access and previews (LIB-S01 to LIB-S04). */
@Injectable()
export class LibraryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly storage: StorageService,
    private readonly analytics: AnalyticsService,
  ) {}

  async list(auth: AuthContext | undefined, q: z.infer<typeof listSchema>) {
    const where: Prisma.ResourceWhereInput = { status: 'published', ...(q.type ? { type: q.type } : {}), ...(q.pillar ? { pillarIds: { has: q.pillar } } : {}) };
    if (q.q) {
      const ids = await this.prisma.$queryRaw<{ id: string }[]>`
        select id from resource where to_tsvector('english', coalesce("title",'') || ' ' || coalesce("summary",'') || ' ' || agi_text_join("tags")) @@ websearch_to_tsquery('english', ${q.q}) limit 500`;
      where.id = { in: ids.map((i) => i.id) };
    }
    const [items, total] = await Promise.all([
      this.prisma.resource.findMany({ where, orderBy: [{ publishedOn: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }], take: 20, skip: (q.page - 1) * 20 }),
      this.prisma.resource.count({ where }),
    ]);
    return { items: items.map((r) => ({ ...this.card(r), access: canOpen(r, auth) })), total, page: q.page, pageSize: 20 };
  }

  card(r: Resource) {
    return { id: r.id, slug: r.slug, title: r.title, type: r.type, summary: r.summary, authors: r.authors, pillarIds: r.pillarIds, tags: r.tags, accessLevel: r.accessLevel, licence: r.licence, publishedOn: r.publishedOn, hasFile: !!r.fileKey, hasAudio: !!r.audioKey, isLink: !!r.url };
  }

  async detail(auth: AuthContext | undefined, slug: string) {
    const r = await this.prisma.resource.findUnique({ where: { slug } });
    if (!r || (r.status !== 'published' && !auth?.permissions.has('library.manage'))) throw new NotFoundException({ title: M.library.notFound });
    return { ...this.card(r), access: canOpen(r, auth) };
  }

  async open(auth: AuthContext | undefined, id: string) {
    const r = await this.prisma.resource.findUnique({ where: { id } });
    if (!r || r.status !== 'published') throw new NotFoundException({ title: M.library.notFound });
    const access = canOpen(r, auth);
    if (access === 'sign_in') throw new UnauthorizedException({ title: M.library.signInNeeded, code: 'unauthenticated' });
    if (access === 'upgrade') throw new ForbiddenException({ title: M.library.locked, code: 'upgrade_required' });
    await this.analytics.track('resource_open', auth?.userId ?? null, { id, type: r.type });
    return {
      fileUrl: r.fileKey ? await this.storage.signedUrl(r.fileKey, 600, true) : null,
      audioUrl: r.audioKey ? await this.storage.signedUrl(r.audioKey, 3600) : null,
      url: r.url,
    };
  }

  async upsert(actor: AuthContext, id: string | null, input: z.infer<typeof resourceSchema>, ip?: string) {
    const data = { ...input, url: input.url || null, publishedOn: input.publishedOn ? new Date(input.publishedOn) : null };
    const r = id
      ? await this.prisma.resource.update({ where: { id }, data })
      : await this.prisma.resource.create({ data: { ...data, slug: `${slugify(input.title).slice(0, 60)}-${randomToken(3).toLowerCase().replace(/[^a-z0-9]/g, 'x')}`, createdBy: actor.userId } });
    await this.audit.log({ actorId: actor.userId, action: id ? 'resource.update' : 'resource.create', entity: 'resource', entityId: r.id, after: r, ip });
    return r;
  }

  async attach(id: string, kind: 'file' | 'audio', file?: Express.Multer.File) {
    if (!file) throw new BadRequestException({ title: 'Choose a file to upload.' });
    const err = this.storage.validate('resource', file.mimetype, file.buffer);
    if (err) throw new BadRequestException({ title: err });
    const ext = file.originalname.split('.').pop() ?? 'bin';
    const key = await this.storage.put('resource', null, file.mimetype, file.buffer, ext);
    return this.prisma.resource.update({ where: { id }, data: kind === 'file' ? { fileKey: key } : { audioKey: key } });
  }
}

@Controller()
export class LibraryController {
  constructor(
    private readonly lib: LibraryService,
    private readonly prisma: PrismaService,
  ) {}

  @OptionalAuth()
  @Get('resources')
  list(@MaybeAuth() auth: AuthContext | undefined, @Query(new ZodPipe(listSchema)) q: z.infer<typeof listSchema>) {
    return this.lib.list(auth, q);
  }

  @OptionalAuth()
  @Get('resources/:slug')
  detail(@MaybeAuth() auth: AuthContext | undefined, @Param('slug') slug: string) {
    return this.lib.detail(auth, slug);
  }

  @OptionalAuth()
  @Post('resources/:id/open')
  open(@MaybeAuth() auth: AuthContext | undefined, @Param('id', ParseUUIDPipe) id: string) {
    return this.lib.open(auth, id);
  }

  @Perm('library.manage')
  @Get('admin/resources')
  all() {
    return this.prisma.resource.findMany({ orderBy: { createdAt: 'desc' }, take: 300 });
  }

  @Perm('library.manage')
  @Post('admin/resources')
  create(@Auth() auth: AuthContext, @Body(new ZodPipe(resourceSchema)) b: z.infer<typeof resourceSchema>, @ClientIp() ip?: string) {
    return this.lib.upsert(auth, null, b, ip);
  }

  @Perm('library.manage')
  @Put('admin/resources/:id')
  update(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(resourceSchema)) b: z.infer<typeof resourceSchema>, @ClientIp() ip?: string) {
    return this.lib.upsert(auth, id, b, ip);
  }

  @Perm('library.manage')
  @Post('admin/resources/:id/file')
  @UseInterceptors(upload(50))
  file(@Param('id', ParseUUIDPipe) id: string, @Query('kind') kind: string, @UploadedFile() file?: Express.Multer.File) {
    return this.lib.attach(id, kind === 'audio' ? 'audio' : 'file', file);
  }
}

@Module({ controllers: [LibraryController], providers: [LibraryService], exports: [LibraryService] })
export class LibraryModule {}
