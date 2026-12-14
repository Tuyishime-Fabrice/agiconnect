import { BadRequestException, Body, Controller, Get, Headers, HttpCode, NotFoundException, Param, ParseUUIDPipe, Post, Put, Query, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { checkoutSchema, tierSchema, waiverCodeSchema } from '@agi/shared';
import { Auth, ClientIp, Perm, Public, SkipCsrf } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';
import { PrismaService } from '../../common/prisma.service';
import { SettingsService } from '../../common/settings.service';
import { PaymentsService } from './payments.service';
import { MembershipService } from './membership.service';
import { ReceiptsService } from './receipts.service';

const quoteSchema = z.object({ tierKey: z.string().max(40), waiverCode: z.string().trim().toUpperCase().max(40).optional() });
const refundSchema = z.object({ amountRwf: z.number().int().min(1), reason: z.string().trim().min(3).max(500) });
const grantSchema = z.object({ tierKey: z.string().max(40), months: z.number().int().min(1).max(60), reason: z.string().trim().min(3).max(500) });
const revokeSchema = z.object({ reason: z.string().trim().min(3).max(500) });
const offlineSchema = z.object({
  userId: z.string().uuid().optional().nullable(),
  organisationId: z.string().uuid().optional().nullable(),
  tierKey: z.string().max(40).optional().nullable(),
  amountRwf: z.number().int().min(0),
  reference: z.string().trim().min(2).max(120),
  note: z.string().max(500).optional(),
});
const listSchema = z.object({
  status: z.string().optional(),
  method: z.string().optional(),
  q: z.string().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
});

function sendPdf(res: Response, name: string, pdf: Buffer) {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${name}.pdf"`);
  res.send(pdf);
}

@Controller()
export class PaymentsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly payments: PaymentsService,
    private readonly membership: MembershipService,
    private readonly receipts: ReceiptsService,
  ) {}

  @Public()
  @Get('tiers')
  tiers() {
    return this.membership.tiers();
  }

  @Get('me/membership')
  overview(@Auth() auth: AuthContext) {
    return this.membership.overview(auth);
  }

  @Post('membership/quote')
  @HttpCode(200)
  quote(@Auth() auth: AuthContext, @Body(new ZodPipe(quoteSchema)) body: z.infer<typeof quoteSchema>) {
    return this.membership.quote(auth, body.tierKey, body.waiverCode);
  }

  @Post('membership/checkout')
  checkout(@Auth() auth: AuthContext, @Body(new ZodPipe(checkoutSchema)) body: z.infer<typeof checkoutSchema>, @Headers('idempotency-key') key?: string) {
    if (key && !/^[A-Za-z0-9_-]{8,80}$/.test(key)) throw new BadRequestException({ title: 'Bad idempotency key' });
    return this.membership.checkout(auth, body, key);
  }

  @Get('payments/:id')
  status(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.payments.getForUser(auth, id);
  }

  @Public()
  @SkipCsrf()
  @Post('payments/webhook/:provider')
  @HttpCode(200)
  webhook(@Param('provider') provider: string, @Req() req: Request) {
    return this.payments.handleWebhook(provider, req);
  }

  @Get('me/receipts')
  myReceipts(@Auth() auth: AuthContext) {
    return this.receipts.list(auth);
  }

  @Get('receipts/:number')
  async receipt(@Auth() auth: AuthContext, @Param('number') number: string, @Res() res: Response) {
    const staff = auth.permissions.has('payments.read') && auth.mfaVerified;
    const r = await this.receipts.pdfFor(auth, number.replace(/\.pdf$/, ''), staff);
    sendPdf(res, r.number, r.pdf);
  }

  // Admin

  @Perm('payments.read')
  @Get('admin/payments')
  async list(@Query(new ZodPipe(listSchema)) q: z.infer<typeof listSchema>) {
    const where = {
      ...(q.status ? { status: q.status as 'pending' } : {}),
      ...(q.method ? { method: q.method } : {}),
      ...(q.q ? { OR: [{ providerRef: { contains: q.q } }, { user: { email: { contains: q.q.toLowerCase() } } }, { receipt: { number: { contains: q.q.toUpperCase() } } }] } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.payment.findMany({ where, orderBy: { createdAt: 'desc' }, take: 50, skip: (q.page - 1) * 50, include: { user: { select: { email: true } }, receipt: { select: { number: true } } } }),
      this.prisma.payment.count({ where }),
    ]);
    return { items, total, page: q.page, pageSize: 50 };
  }

  @Perm('payments.read')
  @Get('admin/payments/:id')
  async detail(@Param('id', ParseUUIDPipe) id: string) {
    const p = await this.prisma.payment.findUnique({ where: { id }, include: { events: { orderBy: { createdAt: 'asc' } }, refunds: true, receipt: true, user: { select: { email: true } } } });
    if (!p) throw new NotFoundException();
    return p;
  }

  /** Asks the provider for the payment's real status (lost webhooks, "I paid but nothing happened"). Audited. */
  @Perm('payments.read')
  @Post('admin/payments/:id/check')
  @HttpCode(200)
  check(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    return this.payments.checkWithProvider(auth, id, ip);
  }

  @Perm('payments.refund')
  @Post('admin/payments/:id/refund')
  @HttpCode(200)
  refund(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(refundSchema)) body: z.infer<typeof refundSchema>, @ClientIp() ip?: string) {
    return this.payments.refund(auth, id, body.amountRwf, body.reason, ip);
  }

  @Perm('payments.offline')
  @Post('admin/payments/offline')
  async offline(@Auth() auth: AuthContext, @Body(new ZodPipe(offlineSchema)) body: z.infer<typeof offlineSchema>) {
    if (!body.userId && !body.organisationId) throw new BadRequestException({ title: 'Choose a member or an organisation.' });
    if (body.userId && !body.organisationId && !(await this.settings.get('payments.offlineForIndividuals'))) {
      throw new BadRequestException({ title: 'Offline payments for individuals are switched off in Settings.' });
    }
    const tier = body.tierKey ? await this.prisma.membershipTier.findUnique({ where: { key: body.tierKey } }) : null;
    if (body.userId && !tier) throw new BadRequestException({ title: 'Choose the membership tier this payment is for.' });
    return this.payments.create(
      {
        userId: body.userId ?? null,
        organisationId: body.organisationId ?? null,
        purpose: body.userId ? 'membership' : 'organisation',
        tierId: tier?.id ?? null,
        listPriceRwf: body.amountRwf,
        method: 'offline',
        note: `${body.reference}${body.note ? `: ${body.note}` : ''}`,
        createdBy: auth.userId,
      },
      { email: '', name: '' },
    );
  }

  @Perm('payments.read')
  @Get('admin/reconciliation')
  runs() {
    return this.prisma.reconciliationRun.findMany({ orderBy: { createdAt: 'desc' }, take: 30 });
  }

  @Perm('payments.read')
  @Post('admin/reconciliation/run')
  run(@Body(new ZodPipe(z.object({ date: z.string().date().optional() }))) body: { date?: string }) {
    const d = body.date ? new Date(body.date) : new Date(Date.now() - 86400_000);
    return this.payments.reconcile(d);
  }

  @Perm('members.manage')
  @Post('admin/members/:id/grant')
  grant(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(grantSchema)) body: z.infer<typeof grantSchema>, @ClientIp() ip?: string) {
    return this.membership.grant(auth, id, body.tierKey, body.months, body.reason, ip);
  }

  @Perm('members.manage')
  @Post('admin/memberships/:id/revoke')
  @HttpCode(200)
  revoke(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(revokeSchema)) body: { reason: string }, @ClientIp() ip?: string) {
    return this.membership.revoke(auth, id, body.reason, ip);
  }

  @Perm('admin.access')
  @Get('admin/tiers')
  allTiers() {
    return this.prisma.membershipTier.findMany({ orderBy: { order: 'asc' } });
  }

  @Perm('tiers.manage')
  @Post('admin/tiers')
  createTier(@Auth() auth: AuthContext, @Body(new ZodPipe(tierSchema)) body: z.infer<typeof tierSchema>, @ClientIp() ip?: string) {
    return this.membership.upsertTier(auth, null, body, ip);
  }

  @Perm('tiers.manage')
  @Put('admin/tiers/:id')
  updateTier(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(tierSchema)) body: z.infer<typeof tierSchema>, @ClientIp() ip?: string) {
    return this.membership.upsertTier(auth, id, body, ip);
  }

  @Perm('members.manage')
  @Get('admin/waiver-codes')
  waivers() {
    return this.membership.waiverCodes();
  }

  @Perm('members.manage')
  @Post('admin/waiver-codes')
  createWaiver(@Auth() auth: AuthContext, @Body(new ZodPipe(waiverCodeSchema)) body: z.infer<typeof waiverCodeSchema>, @ClientIp() ip?: string) {
    return this.membership.upsertWaiver(auth, null, body, ip);
  }

  @Perm('members.manage')
  @Put('admin/waiver-codes/:id')
  updateWaiver(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(waiverCodeSchema)) body: z.infer<typeof waiverCodeSchema>, @ClientIp() ip?: string) {
    return this.membership.upsertWaiver(auth, id, body, ip);
  }
}
