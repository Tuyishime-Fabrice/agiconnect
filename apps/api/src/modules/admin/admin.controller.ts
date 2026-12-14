import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query, UploadedFile, UseInterceptors } from '@nestjs/common';
import { z } from 'zod';
import { announcementSchema, pillarSchema, ROLES } from '@agi/shared';
import { Auth, ClientIp, Perm } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';
import { PrismaService } from '../../common/prisma.service';
import { AdminService } from './admin.service';
import { upload } from '../profiles/profiles.controller';

const membersQuery = z.object({ q: z.string().max(120).optional(), tier: z.string().max(40).optional(), status: z.enum(['active', 'suspended', 'pending_deletion']).optional(), mentor: z.enum(['applied', 'approved']).optional(), page: z.coerce.number().int().min(1).default(1) });
const statusSchema = z.object({ action: z.enum(['suspend', 'reactivate', 'warn']), reason: z.string().trim().min(3).max(500) });
const roleSchema = z.object({ role: z.enum(ROLES), scopeId: z.string().uuid().optional().nullable(), reason: z.string().trim().min(3).max(300) });
const decideSchema = z.object({ approve: z.boolean(), reason: z.string().trim().max(500).optional() });
const actSchema = z.object({ action: z.enum(['dismiss', 'remove', 'warn', 'suspend']), reason: z.string().trim().min(3).max(500) });
const settingSchema = z.object({ value: z.unknown() });
const auditQuery = z.object({ entity: z.string().max(40).optional(), entityId: z.string().max(80).optional(), actorId: z.string().uuid().optional(), action: z.string().max(60).optional(), page: z.coerce.number().int().min(1).default(1) });
const importSchema = z.object({ kind: z.enum(['members', 'opportunities']), dryRun: z.enum(['true', 'false']).default('true') });
const domainSchema = z.object({ domain: z.string().trim().toLowerCase().regex(/^[a-z0-9.-]+\.[a-z]{2,}$/), institutionName: z.string().trim().min(2).max(160) });
const pathwaySchema = z.object({ items: z.array(z.object({ level: z.enum(['foundation', 'practitioner', 'leader']), resourceId: z.string().uuid().optional().nullable(), eventId: z.string().uuid().optional().nullable(), title: z.string().max(160).optional().nullable() })).max(60) });

@Controller('admin')
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly prisma: PrismaService,
  ) {}

  @Perm('admin.access')
  @Get('today')
  today(@Auth() auth: AuthContext) {
    return this.admin.today(auth);
  }

  @Perm('members.read')
  @Get('members')
  members(@Query(new ZodPipe(membersQuery)) q: z.infer<typeof membersQuery>) {
    return this.admin.members(q);
  }

  @Perm('members.read')
  @Get('members/:id')
  member(@Param('id', ParseUUIDPipe) id: string) {
    return this.admin.member(id);
  }

  @Perm('members.manage')
  @Post('members/:id/status')
  @HttpCode(200)
  status(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(statusSchema)) b: z.infer<typeof statusSchema>, @ClientIp() ip?: string) {
    return this.admin.setStatus(auth, id, b.action, b.reason, ip);
  }

  @Perm('roles.manage')
  @Post('members/:id/roles')
  grantRole(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(roleSchema)) b: z.infer<typeof roleSchema>, @ClientIp() ip?: string) {
    return this.admin.grantRole(auth, id, b.role, b.scopeId ?? null, b.reason, ip);
  }

  @Perm('roles.manage')
  @Delete('roles/:roleId')
  revokeRole(@Auth() auth: AuthContext, @Param('roleId', ParseUUIDPipe) roleId: string, @ClientIp() ip?: string) {
    return this.admin.revokeRole(auth, roleId, ip);
  }

  @Perm('members.manage')
  @Post('members/:id/mentor')
  @HttpCode(200)
  mentor(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(decideSchema)) b: z.infer<typeof decideSchema>, @ClientIp() ip?: string) {
    return this.admin.decideMentor(auth, id, b.approve, ip);
  }

  @Perm('verification.review')
  @Get('verifications')
  verifications(@Query('status') status?: string) {
    return this.admin.verifications(status);
  }

  @Perm('verification.review')
  @Post('verifications/:id/decide')
  @HttpCode(200)
  decide(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(decideSchema)) b: z.infer<typeof decideSchema>, @ClientIp() ip?: string) {
    if (!b.approve && !b.reason) throw new BadRequestException({ title: 'Give a reason so the member knows what to fix.' });
    return this.admin.decideVerification(auth, id, b.approve, b.reason, ip);
  }

  @Perm('verification.review')
  @Get('institution-domains')
  domains() {
    return this.prisma.institutionDomain.findMany({ orderBy: { domain: 'asc' } });
  }

  @Perm('verification.review')
  @Post('institution-domains')
  addDomain(@Body(new ZodPipe(domainSchema)) b: z.infer<typeof domainSchema>) {
    return this.prisma.institutionDomain.create({ data: b });
  }

  @Perm('moderation.act')
  @Get('moderation')
  reports(@Query('status') status?: string) {
    return this.admin.reports(status);
  }

  @Perm('moderation.act')
  @Post('moderation/:id/act')
  @HttpCode(200)
  act(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(actSchema)) b: z.infer<typeof actSchema>, @ClientIp() ip?: string) {
    return this.admin.actOnReport(auth, id, b.action, b.reason, ip);
  }

  @Perm('settings.manage')
  @Get('settings')
  settings() {
    return this.admin.settingsList();
  }

  @Perm('settings.manage')
  @Put('settings/:key')
  setSetting(@Auth() auth: AuthContext, @Param('key') key: string, @Body(new ZodPipe(settingSchema)) b: { value: unknown }, @ClientIp() ip?: string) {
    return this.admin.setSetting(auth, key, b.value, ip);
  }

  @Perm('audit.read')
  @Get('audit')
  audit(@Query(new ZodPipe(auditQuery)) q: z.infer<typeof auditQuery>) {
    return this.admin.auditLog(q);
  }

  @Perm('announcements.send')
  @Get('announcements')
  announcements() {
    return this.prisma.announcement.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
  }

  @Perm('announcements.send')
  @Post('announcements/preview')
  @HttpCode(200)
  preview(@Body(new ZodPipe(announcementSchema)) b: z.infer<typeof announcementSchema>) {
    return this.admin.previewAnnouncement(b);
  }

  @Perm('announcements.send')
  @Post('announcements')
  createAnnouncement(@Auth() auth: AuthContext, @Body(new ZodPipe(announcementSchema)) b: z.infer<typeof announcementSchema>) {
    return this.admin.createAnnouncement(auth, b);
  }

  @Perm('announcements.send')
  @Post('announcements/:id/send')
  @HttpCode(200)
  send(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    return this.admin.sendAnnouncement(auth, id, ip);
  }

  @Perm('imports.run')
  @Post('imports')
  @UseInterceptors(upload(5))
  async import(@Auth() auth: AuthContext, @Query(new ZodPipe(importSchema)) q: z.infer<typeof importSchema>, @UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException({ title: 'Choose a CSV file.' });
    if (!/\.csv$/i.test(file.originalname)) throw new BadRequestException({ title: 'Upload a .csv file.' });
    return this.admin.runImport(auth, q.kind, q.dryRun === 'true', file.originalname, file.buffer.toString('utf8'));
  }

  @Perm('imports.run')
  @Get('imports')
  imports() {
    return this.prisma.importJob.findMany({ orderBy: { createdAt: 'desc' }, take: 50 });
  }

  @Perm('admin.access')
  @Get('pillars')
  pillars() {
    return this.prisma.pillar.findMany({ orderBy: [{ kind: 'asc' }, { order: 'asc' }], include: { pathway: { orderBy: { order: 'asc' } } } });
  }

  @Perm('pillars.manage')
  @Post('pillars')
  createPillar(@Auth() auth: AuthContext, @Body(new ZodPipe(pillarSchema)) b: z.infer<typeof pillarSchema>, @ClientIp() ip?: string) {
    return this.admin.upsertPillar(auth, null, b, ip);
  }

  @Perm('pillars.manage')
  @Put('pillars/:id')
  updatePillar(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(pillarSchema)) b: z.infer<typeof pillarSchema>, @ClientIp() ip?: string) {
    return this.admin.upsertPillar(auth, id, b, ip);
  }

  @Perm('pillars.manage')
  @Post('pillars/:id/archive')
  @HttpCode(200)
  archivePillar(@Param('id', ParseUUIDPipe) id: string) {
    return this.prisma.pillar.update({ where: { id }, data: { archivedAt: new Date() } });
  }

  @Perm('pillars.manage')
  @Put('pillars/:id/pathway')
  pathway(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(pathwaySchema)) b: z.infer<typeof pathwaySchema>) {
    return this.admin.setPathway(auth, id, b.items);
  }

  @Perm('settings.manage')
  @Get('messages')
  messages(@Query('status') status?: string) {
    return this.prisma.outboundMessage.findMany({ where: status ? { status } : {}, orderBy: { createdAt: 'desc' }, take: 200, select: { id: true, channel: true, template: true, category: true, status: true, attempts: true, error: true, createdAt: true, sentAt: true, costRwf: true, scheduledFor: true } });
  }

  @Perm('settings.manage')
  @Post('messages/:id/retry')
  @HttpCode(200)
  retry(@Param('id', ParseUUIDPipe) id: string) {
    return this.prisma.outboundMessage.update({ where: { id }, data: { status: 'queued', scheduledFor: new Date(), attempts: 0 } });
  }

  @Perm('settings.manage')
  @Get('job-failures')
  failures() {
    return this.prisma.jobFailure.findMany({ where: { resolvedAt: null }, orderBy: { createdAt: 'desc' }, take: 100 });
  }

  @Perm('settings.manage')
  @Post('job-failures/:id/resolve')
  @HttpCode(200)
  resolve(@Param('id', ParseUUIDPipe) id: string) {
    return this.prisma.jobFailure.update({ where: { id }, data: { resolvedAt: new Date() } });
  }
}
