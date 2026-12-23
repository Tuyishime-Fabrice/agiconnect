import { Body, Controller, Get, HttpCode, Injectable, Module, NotFoundException, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import sanitizeHtml from 'sanitize-html';
import { z } from 'zod';
import { contactSchema, newsSchema, pageSchema } from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { SettingsService } from '../../common/settings.service';
import { RateLimitService } from '../../common/rate-limit.service';
import { NotificationService } from '../../infra/notifications.service';
import { Auth, ClientIp, Perm, Public } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';

/** Page bodies are HTML written in the admin editor; only a safe subset is kept. */
export function cleanHtml(html: string) {
  return sanitizeHtml(html, {
    allowedTags: ['h2', 'h3', 'h4', 'p', 'br', 'strong', 'em', 'ul', 'ol', 'li', 'a', 'blockquote', 'img', 'figure', 'figcaption', 'hr', 'pre', 'code', 'table', 'thead', 'tbody', 'tr', 'th', 'td'],
    allowedAttributes: { a: ['href', 'title', 'rel', 'target'], img: ['src', 'alt', 'width', 'height', 'loading'] },
    allowedSchemes: ['https', 'mailto', 'tel'],
    allowProtocolRelative: false,
    transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }), img: sanitizeHtml.simpleTransform('img', { loading: 'lazy' }) },
  });
}

const published = () => ({ status: 'published', OR: [{ publishAt: null }, { publishAt: { lte: new Date() } }] });

@Injectable()
export class ContentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly settings: SettingsService,
    private readonly rl: RateLimitService,
    private readonly notify: NotificationService,
  ) {}

  async page(slug: string, preview: boolean) {
    const p = await this.prisma.page.findFirst({ where: { slug, ...(preview ? {} : published()) } });
    if (!p) throw new NotFoundException();
    return p;
  }

  news(page: number) {
    return this.prisma.newsArticle.findMany({ where: published(), orderBy: { publishAt: { sort: 'desc', nulls: 'last' } }, take: 12, skip: (page - 1) * 12, select: { slug: true, title: true, summary: true, pillarIds: true, authorName: true, publishAt: true, createdAt: true } });
  }

  async article(slug: string) {
    const a = await this.prisma.newsArticle.findFirst({ where: { slug, ...published() } });
    if (!a) throw new NotFoundException();
    return a;
  }

  async contact(input: z.infer<typeof contactSchema>, ip?: string) {
    if (input.website) return { ok: true }; // honeypot filled: quietly drop
    await this.rl.enforce(`contact:${ip}`, 5, 3600);
    const m = await this.prisma.contactMessage.create({ data: { name: input.name, email: input.email, subject: input.subject, message: input.message } });
    const inbox = await this.settings.get('org.contactInbox');
    await this.notify.emailAddress(inbox, `Website contact: ${input.subject}`, `From: ${input.name} <${input.email}>\n\n${input.message}`, 'contact_form');
    return { ok: true, id: m.id };
  }

  async upsertPage(actor: AuthContext, id: string | null, input: z.infer<typeof pageSchema>, ip?: string) {
    const data = { ...input, body: cleanHtml(input.body), publishAt: input.publishAt ? new Date(input.publishAt) : null, updatedBy: actor.userId };
    const p = id ? await this.prisma.page.update({ where: { id }, data }) : await this.prisma.page.create({ data });
    await this.audit.log({ actorId: actor.userId, action: id ? 'page.update' : 'page.create', entity: 'page', entityId: p.id, ip });
    return p;
  }

  async upsertNews(actor: AuthContext, id: string | null, input: z.infer<typeof newsSchema>, ip?: string) {
    const data = { ...input, body: cleanHtml(input.body), publishAt: input.publishAt ? new Date(input.publishAt) : input.status === 'published' ? new Date() : null, updatedBy: actor.userId };
    const a = id ? await this.prisma.newsArticle.update({ where: { id }, data }) : await this.prisma.newsArticle.create({ data });
    await this.audit.log({ actorId: actor.userId, action: id ? 'news.update' : 'news.create', entity: 'news_article', entityId: a.id, ip });
    return a;
  }
}

@Controller()
export class ContentController {
  constructor(
    private readonly content: ContentService,
    private readonly prisma: PrismaService,
  ) {}

  @Public()
  @Get('pages/:slug')
  page(@Param('slug') slug: string) {
    return this.content.page(slug, false);
  }

  @Public()
  @Get('news')
  news(@Query('page') page?: string) {
    return this.content.news(Math.max(1, Number(page) || 1));
  }

  @Public()
  @Get('news/:slug')
  article(@Param('slug') slug: string) {
    return this.content.article(slug);
  }

  @Public()
  @Post('contact')
  @HttpCode(200)
  contact(@Body(new ZodPipe(contactSchema)) b: z.infer<typeof contactSchema>, @ClientIp() ip?: string) {
    return this.content.contact(b, ip);
  }

  @Perm('pages.manage')
  @Get('admin/pages')
  pages() {
    return this.prisma.page.findMany({ orderBy: { slug: 'asc' } });
  }

  @Perm('pages.manage')
  @Post('admin/pages')
  createPage(@Auth() auth: AuthContext, @Body(new ZodPipe(pageSchema)) b: z.infer<typeof pageSchema>, @ClientIp() ip?: string) {
    return this.content.upsertPage(auth, null, b, ip);
  }

  @Perm('pages.manage')
  @Put('admin/pages/:id')
  updatePage(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(pageSchema)) b: z.infer<typeof pageSchema>, @ClientIp() ip?: string) {
    return this.content.upsertPage(auth, id, b, ip);
  }

  @Perm('pages.manage')
  @Get('admin/news')
  allNews() {
    return this.prisma.newsArticle.findMany({ orderBy: { createdAt: 'desc' } });
  }

  @Perm('pages.manage')
  @Post('admin/news')
  createNews(@Auth() auth: AuthContext, @Body(new ZodPipe(newsSchema)) b: z.infer<typeof newsSchema>, @ClientIp() ip?: string) {
    return this.content.upsertNews(auth, null, b, ip);
  }

  @Perm('pages.manage')
  @Put('admin/news/:id')
  updateNews(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(newsSchema)) b: z.infer<typeof newsSchema>, @ClientIp() ip?: string) {
    return this.content.upsertNews(auth, id, b, ip);
  }

  @Perm('admin.access')
  @Get('admin/contact-messages')
  messages() {
    return this.prisma.contactMessage.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });
  }

  @Perm('admin.access')
  @Put('admin/contact-messages/:id')
  setStatus(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(z.object({ status: z.enum(['new', 'replied', 'closed']) }))) b: { status: string }) {
    return this.prisma.contactMessage.update({ where: { id }, data: { status: b.status } });
  }
}

@Module({ controllers: [ContentController], providers: [ContentService] })
export class ContentModule {}
