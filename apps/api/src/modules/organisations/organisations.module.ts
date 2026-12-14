import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, Injectable, Module, NotFoundException, Param, ParseUUIDPipe, Post, Put, UploadedFile, UseInterceptors } from '@nestjs/common';
import { z } from 'zod';
import { organisationSchema, slugify } from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { StorageService } from '../../infra/storage.service';
import { NotificationService } from '../../infra/notifications.service';
import { Auth, ClientIp, Perm, Public } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';
import { randomToken } from '../../common/crypto';
import { upload } from '../profiles/profiles.controller';
import { M } from '../../i18n/messages';

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  title: z.string().trim().max(120).optional().nullable(),
  email: z.string().trim().toLowerCase().email().optional().nullable(),
  phone: z.string().max(20).optional().nullable(),
  bio: z.string().max(1000).optional().nullable(),
  tags: z.array(z.string().max(40)).default([]),
  consentToPublish: z.boolean().default(false),
  userId: z.string().uuid().optional().nullable(),
});
const seatSchema = z.object({ email: z.string().trim().toLowerCase().email() });

/** Partners, sponsors, employers and corporate members with contacts and seats (ORG-S01, ORG-S02). */
@Injectable()
export class OrganisationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly storage: StorageService,
    private readonly notify: NotificationService,
  ) {}

  async partners() {
    const orgs = await this.prisma.organisation.findMany({ where: { status: { in: ['active', 'renewal'] }, logoPermission: true }, orderBy: { name: 'asc' } });
    return Promise.all(orgs.map(async (o) => ({ name: o.name, slug: o.slug, types: o.types, website: o.website, logoUrl: o.logoKey ? await this.storage.signedUrl(o.logoKey, 86400) : null })));
  }

  async upsert(actor: AuthContext, id: string | null, input: z.infer<typeof organisationSchema>, ip?: string) {
    const data = {
      ...input,
      website: input.website || null,
      agreementStart: input.agreementStart ? new Date(input.agreementStart) : null,
      agreementEnd: input.agreementEnd ? new Date(input.agreementEnd) : null,
    };
    const before = id ? await this.prisma.organisation.findUnique({ where: { id } }) : null;
    const o = id ? await this.prisma.organisation.update({ where: { id }, data }) : await this.prisma.organisation.create({ data: { ...data, slug: `${slugify(input.name).slice(0, 50)}-${randomToken(2).toLowerCase().replace(/[^a-z0-9]/g, 'x')}` } });
    await this.audit.log({ actorId: actor.userId, action: id ? 'organisation.update' : 'organisation.create', entity: 'organisation', entityId: o.id, before, after: o, ip });
    return o;
  }

  canManageSeats(auth: AuthContext, orgId: string) {
    return (auth.permissions.has('organisations.manage') && auth.mfaVerified) || auth.roles.some((r) => r.role === 'organisation_admin' && r.scopeId === orgId);
  }

  async seats(auth: AuthContext, orgId: string) {
    if (!this.canManageSeats(auth, orgId)) throw new ForbiddenException();
    const o = await this.prisma.organisation.findUniqueOrThrow({ where: { id: orgId } });
    const seats = await this.prisma.organisationSeat.findMany({ where: { organisationId: orgId, removedAt: null }, include: { user: { select: { email: true, profile: { select: { firstName: true, lastName: true } } } } } });
    return { organisation: { id: o.id, name: o.name, seatLimit: o.seatLimit, seatTierKey: o.seatTierKey, agreementEnd: o.agreementEnd }, seats };
  }

  async assignSeat(auth: AuthContext, orgId: string, email: string) {
    if (!this.canManageSeats(auth, orgId)) throw new ForbiddenException();
    const o = await this.prisma.organisation.findUniqueOrThrow({ where: { id: orgId } });
    const used = await this.prisma.organisationSeat.count({ where: { organisationId: orgId, removedAt: null } });
    if (o.seatLimit != null && used >= o.seatLimit) throw new BadRequestException({ title: M.payments.seatsFull });
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new NotFoundException({ title: M.membership.userNotFound });
    const tier = await this.prisma.membershipTier.findUnique({ where: { key: o.seatTierKey ?? 'member' } });
    if (!tier) throw new BadRequestException({ title: M.payments.tierUnknown });
    const end = o.agreementEnd ?? new Date(Date.now() + 365 * 86400_000);
    const seat = await this.prisma.organisationSeat.create({ data: { organisationId: orgId, userId: user.id, assignedBy: auth.userId } });
    await this.prisma.membership.create({ data: { userId: user.id, tierId: tier.id, source: 'organisation', organisationId: orgId, startAt: new Date(), endAt: end } });
    await this.audit.log({ actorId: auth.userId, action: 'seat.assign', entity: 'organisation', entityId: orgId, after: { userId: user.id } });
    await this.notify.notify(user.id, { category: 'membership', type: 'seat_assigned', title: M.payments.seatTitle(o.name), body: M.payments.seatBody(tier.name), link: '/me/membership' });
    return seat;
  }

  async removeSeat(auth: AuthContext, orgId: string, seatId: string) {
    if (!this.canManageSeats(auth, orgId)) throw new ForbiddenException();
    const seat = await this.prisma.organisationSeat.update({ where: { id: seatId }, data: { removedAt: new Date() } });
    await this.prisma.membership.updateMany({ where: { userId: seat.userId, organisationId: orgId, status: 'active' }, data: { status: 'cancelled', endAt: new Date() } });
    await this.audit.log({ actorId: auth.userId, action: 'seat.remove', entity: 'organisation', entityId: orgId, after: { userId: seat.userId } });
    return { ok: true };
  }
}

@Controller()
export class OrganisationsController {
  constructor(
    private readonly orgs: OrganisationsService,
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  @Public()
  @Get('partners')
  partners() {
    return this.orgs.partners();
  }

  @Perm('organisations.manage')
  @Get('admin/organisations')
  list() {
    return this.prisma.organisation.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { contacts: true, seats: true } } } });
  }

  @Perm('organisations.manage')
  @Get('admin/organisations/:id')
  one(@Param('id', ParseUUIDPipe) id: string) {
    return this.prisma.organisation.findUniqueOrThrow({ where: { id }, include: { contacts: true } });
  }

  @Perm('organisations.manage')
  @Post('admin/organisations')
  create(@Auth() auth: AuthContext, @Body(new ZodPipe(organisationSchema)) b: z.infer<typeof organisationSchema>, @ClientIp() ip?: string) {
    return this.orgs.upsert(auth, null, b, ip);
  }

  @Perm('organisations.manage')
  @Put('admin/organisations/:id')
  update(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(organisationSchema)) b: z.infer<typeof organisationSchema>, @ClientIp() ip?: string) {
    return this.orgs.upsert(auth, id, b, ip);
  }

  @Perm('organisations.manage')
  @Post('admin/organisations/:id/logo')
  @UseInterceptors(upload(1))
  async logo(@Param('id', ParseUUIDPipe) id: string, @UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException({ title: 'Choose a file to upload.' });
    const err = this.storage.validate('logo', file.mimetype, file.buffer);
    if (err) throw new BadRequestException({ title: err });
    const key = await this.storage.put('logo', null, file.mimetype, file.buffer, file.mimetype.includes('svg') ? 'svg' : file.mimetype.split('/')[1]);
    return this.prisma.organisation.update({ where: { id }, data: { logoKey: key } });
  }

  @Perm('organisations.manage')
  @Post('admin/organisations/:id/contacts')
  addContact(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(contactSchema)) b: z.infer<typeof contactSchema>) {
    return this.prisma.organisationContact.create({ data: { ...b, organisationId: id, consentAt: b.consentToPublish ? new Date() : null } });
  }

  @Perm('organisations.manage')
  @Get('admin/contacts')
  contacts() {
    return this.prisma.organisationContact.findMany({ orderBy: { name: 'asc' }, include: { organisation: { select: { name: true } } } });
  }

  @Perm('organisations.manage')
  @Post('admin/contacts')
  addLooseContact(@Body(new ZodPipe(contactSchema)) b: z.infer<typeof contactSchema>) {
    return this.prisma.organisationContact.create({ data: { ...b, consentAt: b.consentToPublish ? new Date() : null } });
  }

  @Perm('organisations.manage')
  @Put('admin/contacts/:id')
  updateContact(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(contactSchema)) b: z.infer<typeof contactSchema>) {
    return this.prisma.organisationContact.update({ where: { id }, data: { ...b, consentAt: b.consentToPublish ? new Date() : null } });
  }

  @Get('org/:id/seats')
  seats(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.orgs.seats(auth, id);
  }

  @Post('org/:id/seats')
  assign(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(seatSchema)) b: { email: string }) {
    return this.orgs.assignSeat(auth, id, b.email);
  }

  @Delete('org/:id/seats/:seatId')
  remove(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Param('seatId', ParseUUIDPipe) seatId: string) {
    return this.orgs.removeSeat(auth, id, seatId);
  }
}

@Module({ controllers: [OrganisationsController], providers: [OrganisationsService] })
export class OrganisationsModule {}
