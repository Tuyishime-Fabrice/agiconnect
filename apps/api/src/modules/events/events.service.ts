import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import type { Event, EventSpeaker, Payment, Prisma } from '@prisma/client';
import QRCode from 'qrcode';
import { z } from 'zod';
import { eventSchema, detectNetwork, normaliseRwPhone, slugify } from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { NotificationService } from '../../infra/notifications.service';
import { AnalyticsService } from '../../infra/analytics.service';
import { StorageService } from '../../infra/storage.service';
import { PaymentsService } from '../payments/payments.service';
import { RecognitionService } from '../recognition/recognition.service';
import { randomToken } from '../../common/crypto';
import type { AuthContext } from '../../common/auth.types';
import { config } from '../../config';
import { M } from '../../i18n/messages';

const HOUR = 3600_000;
export const fmtWhen = (d: Date) =>
  d.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Kigali' }) + ' (Kigali)';

export const speakerInputSchema = z
  .object({
    id: z.string().uuid().optional(),
    contactId: z.string().uuid().optional().nullable(),
    userId: z.string().uuid().optional().nullable(),
    name: z.string().max(120).optional().nullable(),
    title: z.string().max(160).optional().nullable(),
    bio: z.string().max(1000).optional().nullable(),
    role: z.string().max(30).optional(),
  })
  .refine((s) => !!(s.contactId || s.userId || s.name?.trim()), { message: 'Give the speaker a name, or link a contact or member.', path: ['name'] });
export type SpeakerInput = z.infer<typeof speakerInputSchema>;

export const payForEventSchema = z.object({ method: z.enum(['mtn_momo', 'airtel_money', 'card']).optional(), phone: z.string().max(20).optional() });

@Injectable()
export class EventsService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notify: NotificationService,
    private readonly analytics: AnalyticsService,
    private readonly storage: StorageService,
    private readonly payments: PaymentsService,
    private readonly rec: RecognitionService,
  ) {}

  onModuleInit() {
    this.payments.registerFulfilment(
      'event',
      async (p: Payment, tx: Prisma.TransactionClient) => {
        const reg = await tx.eventRegistration.findUniqueOrThrow({ where: { id: p.registrationId! } });
        const ev = await tx.event.findUniqueOrThrow({ where: { id: reg.eventId } });
        const taken = await tx.eventRegistration.count({ where: { eventId: ev.id, status: { in: ['registered', 'attended'] } } });
        const status = ev.capacity && taken >= ev.capacity ? 'waitlisted' : 'registered';
        await tx.eventRegistration.update({ where: { id: reg.id }, data: { status, waitlistedAt: status === 'waitlisted' ? new Date() : null, paymentId: p.id } });
        return {
          label: `Event: ${ev.title}`,
          link: `/events/${ev.slug}`,
          after: status === 'registered' ? () => this.sendConfirmation(reg.userId, ev, reg.id) : undefined,
        };
      },
      async (p: Payment) => {
        if (p.registrationId) await this.prisma.eventRegistration.updateMany({ where: { id: p.registrationId }, data: { status: 'cancelled' } });
      },
    );
  }

  private visibleTo(ev: Event, auth?: AuthContext): { canRegister: boolean; reason?: string } {
    if (ev.audience === 'invitation') return { canRegister: false, reason: M.events.invitationOnly };
    if (ev.audience === 'members' && !auth?.entitlements.has('events.member')) return { canRegister: false, reason: M.events.membersOnly };
    if (ev.audience === 'tiers' && !(auth && ev.audienceTierKeys.includes(auth.tierKey))) return { canRegister: false, reason: M.events.tierOnly };
    if (ev.priceRwf > 0 && !this.payments.onlinePaymentsOpen) return { canRegister: false, reason: M.events.paidClosed };
    return { canRegister: true };
  }

  async list(auth: AuthContext | undefined, q: { when?: string; pillar?: string; type?: string; page?: number }) {
    const now = new Date();
    const past = q.when === 'past';
    const where: Prisma.EventWhereInput = {
      status: past ? { in: ['published', 'completed'] } : 'published',
      audience: { not: 'invitation' },
      ...(past ? { endsAt: { lt: now } } : { endsAt: { gte: now } }),
      ...(q.pillar ? { pillarIds: { has: q.pillar } } : {}),
      ...(q.type ? { type: q.type } : {}),
    };
    const page = q.page ?? 1;
    const items = await this.prisma.event.findMany({ where, orderBy: { startsAt: past ? 'desc' : 'asc' }, take: 20, skip: (page - 1) * 20, include: { speakers: { orderBy: { order: 'asc' } } } });
    const speakerMap = await this.resolveSpeakers(items.flatMap((i) => i.speakers));
    const mine = auth ? await this.prisma.eventRegistration.findMany({ where: { userId: auth.userId, eventId: { in: items.map((i) => i.id) } } }) : [];
    const counts = await this.prisma.eventRegistration.groupBy({ by: ['eventId'], where: { eventId: { in: items.map((i) => i.id) }, status: { in: ['registered', 'attended'] } }, _count: true });
    const countMap = new Map(counts.map((c) => [c.eventId, c._count]));
    const canSeeAll = !!auth?.entitlements.has('library.full');
    return {
      items: items.map((e) => ({
        id: e.id,
        slug: e.slug,
        title: e.title,
        summary: e.summary,
        type: e.type,
        pillarIds: e.pillarIds,
        startsAt: e.startsAt,
        endsAt: e.endsAt,
        venue: e.venue,
        audience: e.audience,
        priceRwf: e.priceRwf,
        cpdMinutes: e.cpdMinutes,
        language: e.language,
        speakers: e.speakers.map((sp) => speakerMap.get(sp.id)).filter(Boolean),
        seatsLeft: e.capacity ? Math.max(0, e.capacity - (countMap.get(e.id) ?? 0)) : null,
        myStatus: mine.find((m) => m.eventId === e.id)?.status ?? null,
        hasRecording: !!e.recordingUrl,
        hasSlides: !!e.slidesUrl,
        hasRecap: !!e.recap,
        materialsOpen: canSeeAll || ['registered', 'attended'].includes(mine.find((m) => m.eventId === e.id)?.status ?? ''),
        hackathon: e.type === 'hackathon' ? { hasPrizes: !!e.prizes, teamSizeMax: e.teamSizeMax, submissionClosesAt: e.submissionClosesAt, hasResults: !!e.results } : null,
      })),
      page,
    };
  }

  async detail(auth: AuthContext | undefined, slug: string) {
    const e = await this.prisma.event.findUnique({ where: { slug }, include: { speakers: { orderBy: { order: 'asc' } } } });
    if (!e || e.status === 'draft') throw new NotFoundException({ title: M.events.notFound });
    const reg = auth ? await this.prisma.eventRegistration.findUnique({ where: { eventId_userId: { eventId: e.id, userId: auth.userId } } }) : null;
    if (e.audience === 'invitation' && !reg) throw new NotFoundException({ title: M.events.notFound });
    const taken = await this.prisma.eventRegistration.count({ where: { eventId: e.id, status: { in: ['registered', 'attended'] } } });
    const now = Date.now();
    const going = reg && ['registered', 'attended'].includes(reg.status);
    const revealAt = e.startsAt.getTime() - e.linkRevealMinutes * 60_000;
    const speakerMap = await this.resolveSpeakers(e.speakers);
    const canSeeMaterials = !!auth?.entitlements.has('library.full') || !!going;
    const access = this.visibleTo(e, auth);
    return {
      id: e.id,
      slug: e.slug,
      title: e.title,
      summary: e.summary,
      description: e.description,
      type: e.type,
      pillarIds: e.pillarIds,
      startsAt: e.startsAt,
      endsAt: e.endsAt,
      timeZone: e.timeZone,
      venue: e.venue,
      audience: e.audience,
      priceRwf: e.priceRwf,
      cpdMinutes: e.cpdMinutes,
      language: e.language,
      status: e.status,
      coverUrl: e.coverKey ? await this.storage.signedUrl(e.coverKey, 3600) : null,
      capacity: e.capacity,
      seatsLeft: e.capacity ? Math.max(0, e.capacity - taken) : null,
      canRegister: access.canRegister && e.status === 'published' && e.endsAt.getTime() > now,
      registerBlockedReason: access.reason ?? null,
      myRegistration: reg ? { id: reg.id, status: reg.status, checkedInAt: reg.checkedInAt, feedbackAt: reg.feedbackAt } : null,
      joinUrl: going && e.videoUrl && now >= revealAt && now <= e.endsAt.getTime() + HOUR ? e.videoUrl : null,
      joinLinkFrom: going && e.videoUrl ? new Date(revealAt) : null,
      recordingUrl: canSeeMaterials ? e.recordingUrl : null,
      slidesUrl: canSeeMaterials ? e.slidesUrl : null,
      recap: canSeeMaterials ? e.recap : null,
      materialsLocked: !!(e.recordingUrl || e.slidesUrl || e.recap) && !canSeeMaterials,
      speakers: e.speakers.map((sp) => speakerMap.get(sp.id)).filter(Boolean),
      hackathon: e.type === 'hackathon' ? this.hackathonView(e, reg) : null,
    };
  }

  /** When project submissions close: the set deadline, or the end of the hackathon. */
  private submissionDeadline(e: Event) {
    return e.submissionClosesAt ?? e.endsAt;
  }

  private hackathonView(e: Event, reg: { status: string; teamName: string | null; projectUrl: string | null; projectNote: string | null; submittedAt: Date | null } | null) {
    const going = !!reg && ['registered', 'attended'].includes(reg.status);
    const now = Date.now();
    return {
      prizes: e.prizes,
      rules: e.rules,
      teamSizeMax: e.teamSizeMax,
      submissionClosesAt: this.submissionDeadline(e),
      results: e.results,
      submissionOpen: going && e.status === 'published' && now >= e.startsAt.getTime() && now <= this.submissionDeadline(e).getTime(),
      mySubmission: going && reg?.submittedAt ? { teamName: reg.teamName, projectUrl: reg.projectUrl, projectNote: reg.projectNote, submittedAt: reg.submittedAt } : null,
    };
  }

  /** A registered participant sends or updates their project link while submissions are open. */
  async submitProject(auth: AuthContext, eventId: string, input: { teamName?: string | null; projectUrl: string; projectNote?: string | null }) {
    const e = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!e || e.type !== 'hackathon' || e.status !== 'published') throw new NotFoundException({ title: M.events.notFound });
    const reg = await this.prisma.eventRegistration.findUnique({ where: { eventId_userId: { eventId, userId: auth.userId } } });
    if (!reg || !['registered', 'attended'].includes(reg.status)) throw new ForbiddenException({ title: M.events.submitNeedsRegistration });
    const now = Date.now();
    if (now < e.startsAt.getTime()) throw new BadRequestException({ title: M.events.submitNotYet });
    if (now > this.submissionDeadline(e).getTime()) throw new BadRequestException({ title: M.events.submitClosed });
    const upd = await this.prisma.eventRegistration.update({
      where: { id: reg.id },
      data: { teamName: input.teamName?.trim() || null, projectUrl: input.projectUrl.trim(), projectNote: input.projectNote?.trim() || null, submittedAt: new Date() },
    });
    await this.analytics.track('hackathon_submitted', auth.userId, { eventId });
    return { teamName: upd.teamName, projectUrl: upd.projectUrl, projectNote: upd.projectNote, submittedAt: upd.submittedAt };
  }

  /**
   * Speakers in display order. A speaker is entered directly (name, title, photo), or linked to an
   * organisation contact who consented to be published, or to a member profile.
   */
  private async resolveSpeakers(rows: EventSpeaker[]) {
    const contactIds = rows.map((r) => r.contactId).filter(Boolean) as string[];
    const userIds = rows.map((r) => r.userId).filter(Boolean) as string[];
    const [contacts, profiles] = await Promise.all([
      contactIds.length ? this.prisma.organisationContact.findMany({ where: { id: { in: contactIds }, consentToPublish: true } }) : [],
      userIds.length ? this.prisma.memberProfile.findMany({ where: { userId: { in: userIds } } }) : [],
    ]);
    const out = new Map<string, { id: string; name: string; title: string | null; bio: string | null; role: string; photoUrl: string | null }>();
    for (const r of rows) {
      let base: { name: string; title: string | null; bio: string | null; photoKey: string | null } | null = null;
      if (r.name) base = { name: r.name, title: r.title, bio: r.bio, photoKey: r.photoKey };
      else if (r.contactId) {
        const c = contacts.find((x) => x.id === r.contactId);
        if (c) base = { name: c.name, title: r.title ?? c.title, bio: r.bio ?? c.bio, photoKey: r.photoKey };
      } else if (r.userId) {
        const pr = profiles.find((x) => x.userId === r.userId);
        if (pr) base = { name: `${pr.firstName} ${pr.lastName}`, title: r.title ?? pr.headline, bio: r.bio, photoKey: r.photoKey ?? pr.photoKey };
      }
      if (!base) continue;
      out.set(r.id, { id: r.id, name: base.name, title: base.title, bio: base.bio, role: r.role, photoUrl: base.photoKey ? await this.storage.signedUrl(base.photoKey, 3600) : null });
    }
    return out;
  }

  /** Google Calendar "add event" link for an event. */
  static googleCalendarUrl(e: Pick<Event, 'title' | 'summary' | 'slug' | 'startsAt' | 'endsAt' | 'venue'>) {
    const f = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const q = new URLSearchParams({
      action: 'TEMPLATE',
      text: e.title,
      dates: `${f(e.startsAt)}/${f(e.endsAt)}`,
      details: `${e.summary ?? ''}\n${config().APP_URL}/events/${e.slug}`.trim(),
      ...(e.venue ? { location: e.venue } : {}),
    });
    return `https://calendar.google.com/calendar/render?${q.toString()}`;
  }

  /** Confirmation for a registered place (free now, paid after the payment clears): Kigali time and calendar links. */
  async sendConfirmation(userId: string, e: Event, registrationId: string) {
    const app = config().APP_URL;
    const where = e.videoUrl ? M.events.confirmOnline : e.venue ? M.events.confirmVenue(e.venue) : '';
    const text = M.events.confirmEmail({
      title: e.title,
      when: fmtWhen(e.startsAt),
      where,
      page: `${app}/events/${e.slug}`,
      ics: `${config().API_PUBLIC_URL.replace(/\/$/, '')}/api/events/${e.slug}/calendar.ics`,
      google: EventsService.googleCalendarUrl(e),
    });
    await this.notify.notify(userId, {
      category: 'events',
      type: 'event_registered',
      title: M.events.registeredTitle(e.title),
      body: M.events.registeredBody(fmtWhen(e.startsAt)),
      link: `/events/${e.slug}`,
      email: { subject: M.events.registeredTitle(e.title), text },
      dedupeKey: `evconf:${registrationId}`,
    });
  }

  async register(auth: AuthContext, eventId: string, pay: z.infer<typeof payForEventSchema>) {
    const e = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!e || e.status !== 'published') throw new NotFoundException({ title: M.events.notFound });
    if (e.endsAt < new Date()) throw new BadRequestException({ title: M.events.closed });
    const access = this.visibleTo(e, auth);
    if (!access.canRegister) throw new ForbiddenException({ title: access.reason, code: 'not_eligible' });
    const existing = await this.prisma.eventRegistration.findUnique({ where: { eventId_userId: { eventId, userId: auth.userId } } });
    if (existing && ['registered', 'waitlisted', 'attended'].includes(existing.status)) throw new ConflictException({ title: M.events.already });

    if (e.priceRwf > 0) {
      if (!pay.method) throw new BadRequestException({ title: M.events.paymentNeeded, code: 'payment_required' });
      let msisdn: string | null = null;
      if (pay.method !== 'card') {
        msisdn = pay.phone ? normaliseRwPhone(pay.phone) : null;
        if (!msisdn) throw new BadRequestException({ title: M.payments.phoneNeeded, errors: [{ field: 'phone', message: M.payments.phoneNeeded }] });
        const net = detectNetwork(msisdn);
        if (net && net !== pay.method) throw new BadRequestException({ title: M.payments.phoneWrongNetwork });
      }
      const reg = existing
        ? await this.prisma.eventRegistration.update({ where: { id: existing.id }, data: { status: 'payment_pending' } })
        : await this.prisma.eventRegistration.create({ data: { eventId, userId: auth.userId, status: 'payment_pending', qrToken: randomToken(18) } });
      const user = await this.prisma.user.findUniqueOrThrow({ where: { id: auth.userId }, include: { profile: true } });
      const payment = await this.payments.create(
        { userId: auth.userId, purpose: 'event', eventId, registrationId: reg.id, listPriceRwf: e.priceRwf, method: pay.method, msisdn },
        { email: user.email, name: `${user.profile?.firstName ?? ''} ${user.profile?.lastName ?? ''}` },
      );
      return { registration: { id: reg.id, status: 'payment_pending' }, payment };
    }

    const reg = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`select pg_advisory_xact_lock(hashtext(${'event:' + eventId}))`;
      const taken = await tx.eventRegistration.count({ where: { eventId, status: { in: ['registered', 'attended'] } } });
      const status = e.capacity && taken >= e.capacity ? 'waitlisted' : 'registered';
      const data = { status, waitlistedAt: status === 'waitlisted' ? new Date() : null };
      return existing
        ? tx.eventRegistration.update({ where: { id: existing.id }, data })
        : tx.eventRegistration.create({ data: { eventId, userId: auth.userId, qrToken: randomToken(18), ...data } });
    });
    const going = reg.status === 'registered';
    if (going) await this.sendConfirmation(auth.userId, e, reg.id);
    else
      await this.notify.notify(auth.userId, {
        category: 'events',
        type: 'event_waitlisted',
        title: M.events.waitlistedTitle(e.title),
        body: M.events.waitlistedBody,
        link: `/events/${e.slug}`,
      });
    await this.analytics.track('event_registered', auth.userId, { eventId, status: reg.status });
    return { registration: { id: reg.id, status: reg.status } };
  }

  async cancel(auth: AuthContext, eventId: string) {
    const reg = await this.prisma.eventRegistration.findUnique({ where: { eventId_userId: { eventId, userId: auth.userId } } });
    if (!reg || reg.status === 'cancelled') return { ok: true };
    await this.prisma.eventRegistration.update({ where: { id: reg.id }, data: { status: 'cancelled' } });
    if (reg.status === 'registered') await this.promote(eventId);
    return { ok: true };
  }

  /** First person on the waiting list takes a freed place (EVT-S03). */
  async promote(eventId: string) {
    const e = await this.prisma.event.findUniqueOrThrow({ where: { id: eventId } });
    if (e.startsAt < new Date()) return;
    const taken = await this.prisma.eventRegistration.count({ where: { eventId, status: { in: ['registered', 'attended'] } } });
    if (e.capacity && taken >= e.capacity) return;
    const next = await this.prisma.eventRegistration.findFirst({ where: { eventId, status: 'waitlisted' }, orderBy: { waitlistedAt: 'asc' } });
    if (!next) return;
    await this.prisma.eventRegistration.update({ where: { id: next.id }, data: { status: 'registered' } });
    await this.notify.notify(next.userId, { category: 'events', type: 'event_promoted', title: M.events.promotedTitle(e.title), body: M.events.promotedBody, link: `/events/${e.slug}`, urgent: true, sms: M.events.promotedTitle(e.title) });
  }

  async myEvents(auth: AuthContext) {
    const regs = await this.prisma.eventRegistration.findMany({ where: { userId: auth.userId, status: { not: 'cancelled' } }, include: { event: true }, orderBy: { event: { startsAt: 'desc' } }, take: 100 });
    return regs.map((r) => ({ id: r.id, status: r.status, checkedInAt: r.checkedInAt, feedbackAt: r.feedbackAt, event: { id: r.event.id, slug: r.event.slug, title: r.event.title, startsAt: r.event.startsAt, endsAt: r.event.endsAt, type: r.event.type, venue: r.event.venue } }));
  }

  async ticket(auth: AuthContext, eventId: string) {
    const reg = await this.prisma.eventRegistration.findUnique({ where: { eventId_userId: { eventId, userId: auth.userId } }, include: { event: true } });
    if (!reg || !['registered', 'attended'].includes(reg.status)) throw new NotFoundException();
    return { token: reg.qrToken, qr: await QRCode.toDataURL(`AGI:${reg.qrToken}`, { margin: 1, width: 240 }), event: { title: reg.event.title, startsAt: reg.event.startsAt, venue: reg.event.venue } };
  }

  async ics(slug: string) {
    const e = await this.prisma.event.findUnique({ where: { slug } });
    if (!e || e.status === 'draft') throw new NotFoundException();
    const f = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const escIcs = (s: string) => s.replace(/[\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//AGI Community//AGI Connect//EN',
      'BEGIN:VEVENT',
      `UID:${e.id}@agi-connect`,
      `DTSTAMP:${f(new Date())}`,
      `DTSTART:${f(e.startsAt)}`,
      `DTEND:${f(e.endsAt)}`,
      `SUMMARY:${escIcs(e.title)}`,
      `DESCRIPTION:${escIcs((e.summary ?? '') + `\n${config().APP_URL}/events/${e.slug}`)}`,
      e.venue ? `LOCATION:${escIcs(e.venue)}` : '',
      'END:VEVENT',
      'END:VCALENDAR',
    ]
      .filter(Boolean)
      .join('\r\n');
  }

  async feedback(auth: AuthContext, eventId: string, rating: number, text?: string) {
    const reg = await this.prisma.eventRegistration.findUnique({ where: { eventId_userId: { eventId, userId: auth.userId } }, include: { event: true } });
    if (!reg || !['registered', 'attended'].includes(reg.status) || reg.event.startsAt > new Date()) throw new BadRequestException({ title: M.events.feedbackNotAllowed });
    await this.prisma.eventRegistration.update({ where: { id: reg.id }, data: { feedbackRating: rating, feedbackText: text ?? null, feedbackAt: new Date() } });
    await this.rec.awardPoints(auth.userId, 'feedback_given', 'event', eventId);
    return { ok: true };
  }

  // Staff

  async upsert(actor: AuthContext, id: string | null, input: z.infer<typeof eventSchema>, ip?: string) {
    if (new Date(input.endsAt) <= new Date(input.startsAt)) throw new BadRequestException({ title: M.events.endBeforeStart, errors: [{ field: 'endsAt', message: M.events.endBeforeStart }] });
    const hack = input.type === 'hackathon';
    const data = {
      ...input,
      startsAt: new Date(input.startsAt),
      endsAt: new Date(input.endsAt),
      videoUrl: input.videoUrl || null,
      // Hackathon fields are kept only on hackathons, and blank text is stored as nothing.
      prizes: hack ? input.prizes?.trim() || null : null,
      rules: hack ? input.rules?.trim() || null : null,
      teamSizeMax: hack ? input.teamSizeMax ?? null : null,
      submissionClosesAt: hack && input.submissionClosesAt ? new Date(input.submissionClosesAt) : null,
      results: hack ? input.results?.trim() || null : null,
    };
    if (data.submissionClosesAt && data.submissionClosesAt <= data.startsAt) throw new BadRequestException({ title: M.events.submitBeforeStart, errors: [{ field: 'submissionClosesAt', message: M.events.submitBeforeStart }] });
    const before = id ? await this.prisma.event.findUnique({ where: { id } }) : null;
    let e: Event;
    if (id) e = await this.prisma.event.update({ where: { id }, data });
    else {
      let slug = slugify(`${input.title}-${input.startsAt.slice(0, 10)}`);
      if (await this.prisma.event.findUnique({ where: { slug } })) slug += '-' + randomToken(3).toLowerCase();
      e = await this.prisma.event.create({ data: { ...data, slug, createdBy: actor.userId } });
    }
    await this.audit.log({ actorId: actor.userId, action: id ? 'event.update' : 'event.create', entity: 'event', entityId: e.id, before, after: e, ip });
    if (before && before.capacity !== e.capacity) for (let i = 0; i < 50; i++) await this.promote(e.id);
    return e;
  }

  /** Replaces the speaker list. A speaker sent with its id keeps its uploaded photo. */
  async setSpeakers(actor: AuthContext, eventId: string, speakers: SpeakerInput[], ip?: string) {
    const before = await this.prisma.eventSpeaker.findMany({ where: { eventId } });
    const keep = new Map(before.map((b) => [b.id, b.photoKey]));
    await this.prisma.$transaction([
      this.prisma.eventSpeaker.deleteMany({ where: { eventId } }),
      this.prisma.eventSpeaker.createMany({
        data: speakers.map((s, i) => ({
          ...(s.id && keep.has(s.id) ? { id: s.id, photoKey: keep.get(s.id) ?? null } : {}),
          eventId,
          contactId: s.contactId ?? null,
          userId: s.userId ?? null,
          name: s.name?.trim() || null,
          title: s.title?.trim() || null,
          bio: s.bio?.trim() || null,
          role: s.role ?? 'speaker',
          order: i,
        })),
      }),
    ]);
    await this.audit.log({ actorId: actor.userId, action: 'event.speakers', entity: 'event', entityId: eventId, after: { count: speakers.length }, ip });
    return this.prisma.eventSpeaker.findMany({ where: { eventId }, orderBy: { order: 'asc' } });
  }

  async cancelEvent(actor: AuthContext, eventId: string, ip?: string) {
    const e = await this.prisma.event.update({ where: { id: eventId }, data: { status: 'cancelled' } });
    const regs = await this.prisma.eventRegistration.findMany({ where: { eventId, status: { in: ['registered', 'waitlisted', 'payment_pending'] } } });
    for (const r of regs) {
      await this.notify.notify(r.userId, { category: 'events', type: 'event_cancelled', title: M.events.cancelledTitle(e.title), body: M.events.cancelledBody, link: `/events/${e.slug}`, urgent: true, sms: M.events.cancelledTitle(e.title) });
    }
    await this.audit.log({ actorId: actor.userId, action: 'event.cancel', entity: 'event', entityId: eventId, after: { notified: regs.length }, ip });
    return { notified: regs.length, paidRegistrations: regs.filter((r) => r.paymentId).length };
  }

  registrations(eventId: string) {
    return this.prisma.eventRegistration.findMany({
      where: { eventId },
      orderBy: [{ status: 'asc' }, { createdAt: 'asc' }],
      include: { user: { select: { email: true, profile: { select: { firstName: true, lastName: true, organisation: true } } } } },
    });
  }

  /** Check-in by QR token, or by member id from the searchable list (EVT-S05). */
  async checkIn(actor: AuthContext, eventId: string, by: { token?: string; userId?: string }) {
    const token = by.token?.replace(/^AGI:/, '');
    const reg = token
      ? await this.prisma.eventRegistration.findUnique({ where: { qrToken: token } })
      : by.userId
        ? await this.prisma.eventRegistration.findUnique({ where: { eventId_userId: { eventId, userId: by.userId } } })
        : null;
    if (!reg || reg.eventId !== eventId || !['registered', 'attended', 'waitlisted'].includes(reg.status)) throw new NotFoundException({ title: M.events.checkinUnknown });
    const p = await this.prisma.memberProfile.findUnique({ where: { userId: reg.userId } });
    if (reg.checkedInAt) return { status: 'already', message: M.events.checkinAlready, name: `${p?.firstName} ${p?.lastName}` };
    await this.prisma.eventRegistration.update({ where: { id: reg.id }, data: { status: 'attended', checkedInAt: new Date(), checkedInBy: actor.userId, attendanceSource: token ? 'qr' : 'manual' } });
    return { status: 'ok', message: M.events.checkinDone, name: `${p?.firstName} ${p?.lastName}` };
  }

  /** Online attendance from the meeting platform export: a list of emails (EVT-S06). */
  async importAttendance(actor: AuthContext, eventId: string, emails: string[]) {
    const users = await this.prisma.user.findMany({ where: { email: { in: emails.map((e) => e.trim().toLowerCase()) } } });
    let marked = 0;
    for (const u of users) {
      const r = await this.prisma.eventRegistration.updateMany({ where: { eventId, userId: u.id, status: { in: ['registered', 'waitlisted'] } }, data: { status: 'attended', checkedInAt: new Date(), checkedInBy: actor.userId, attendanceSource: 'import' } });
      marked += r.count;
    }
    return { matched: users.length, marked, unmatched: emails.length - users.length };
  }

  /** Close attendance: CPD, points and certificates for everyone who attended (EVT-S07, REC-S01). */
  async finalise(actor: AuthContext, eventId: string, ip?: string) {
    const e = await this.prisma.event.findUniqueOrThrow({ where: { id: eventId } });
    const attended = await this.prisma.eventRegistration.findMany({ where: { eventId, status: 'attended' } });
    for (const r of attended) {
      await this.rec.awardCpd(r.userId, e.cpdMinutes, 'event', e.id, e.title, e.startsAt);
      await this.rec.awardPoints(r.userId, 'event_attended', 'event', e.id);
      const u = await this.prisma.user.findUnique({ where: { id: r.userId } });
      if (e.cpdMinutes > 0 && u) await this.rec.issueCertificate(r.userId, 'event', e.title, { eventId: e.id }, e.cpdMinutes);
    }
    await this.prisma.eventRegistration.updateMany({ where: { eventId, status: 'registered' }, data: { status: 'no_show' } });
    await this.prisma.event.update({ where: { id: eventId }, data: { attendanceFinalisedAt: new Date(), status: 'completed' } });
    await this.audit.log({ actorId: actor.userId, action: 'event.finalise', entity: 'event', entityId: eventId, after: { attended: attended.length }, ip });
    return { attended: attended.length };
  }

  /** Worker: reminders 24 hours and 1 hour before (EVT-S04), feedback request after the end (EVT-S08). */
  async sendReminders() {
    const now = Date.now();
    let n = 0;
    for (const [label, h] of [['tomorrow', 24], ['in one hour', 1]] as const) {
      const events = await this.prisma.event.findMany({ where: { status: 'published', startsAt: { gt: new Date(now + (h - 0.25) * HOUR), lte: new Date(now + h * HOUR) } } });
      for (const e of events) {
        const regs = await this.prisma.eventRegistration.findMany({ where: { eventId: e.id, status: 'registered' } });
        for (const r of regs) {
          const where = e.videoUrl ? 'Open the event page to join.' : e.venue ? `Venue: ${e.venue}.` : '';
          await this.notify.notify(r.userId, {
            category: 'event_reminders',
            type: `event_reminder_${h}h`,
            title: M.events.reminderTitle(e.title, label),
            body: M.events.reminderBody(fmtWhen(e.startsAt), where),
            link: `/events/${e.slug}`,
            sms: h === 1 ? M.events.reminderSms(e.title, label) : undefined,
            whatsapp: { template: 'event_reminder', params: [e.title, fmtWhen(e.startsAt)], pricing: 'utility' },
            dedupeKey: `evrem:${r.id}:${h}`,
          });
          n++;
        }
      }
    }
    const ended = await this.prisma.event.findMany({ where: { feedbackSentAt: null, endsAt: { lt: new Date(now), gt: new Date(now - 48 * HOUR) }, status: { in: ['published', 'completed'] } } });
    for (const e of ended) {
      const regs = await this.prisma.eventRegistration.findMany({ where: { eventId: e.id, status: { in: ['registered', 'attended'] } } });
      for (const r of regs) {
        await this.notify.notify(r.userId, { category: 'events', type: 'event_feedback', title: M.events.feedbackTitle(e.title), body: M.events.feedbackBody, link: `/events/${e.slug}#feedback`, dedupeKey: `evfb:${r.id}` });
      }
      await this.prisma.event.update({ where: { id: e.id }, data: { feedbackSentAt: new Date() } });
    }
    return n;
  }
}
