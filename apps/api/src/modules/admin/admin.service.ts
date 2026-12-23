import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { z } from 'zod';
import { announcementSchema, normaliseRwPhone, opportunitySubmitSchema, pillarSchema, ROLES, SCOPED_ROLES, slugify, type Role } from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { SettingsService, DEFAULT_SETTINGS, SUPER_ADMIN_SETTINGS, type SettingKey } from '../../common/settings.service';
import { SessionService } from '../../common/session.service';
import { NotificationService } from '../../infra/notifications.service';
import { StorageService } from '../../infra/storage.service';
import { randomToken } from '../../common/crypto';
import type { AuthContext } from '../../common/auth.types';

const DAY = 86400_000;

/** Parses simple CSV (quoted fields, commas, new lines). */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let cur: string[] = [];
  let field = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') {
      cur.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      cur.push(field);
      if (cur.some((x) => x.trim() !== '')) rows.push(cur);
      cur = [];
      field = '';
    } else field += c;
  }
  cur.push(field);
  if (cur.some((x) => x.trim() !== '')) rows.push(cur);
  const [head, ...body] = rows;
  if (!head) return [];
  const keys = head.map((h) => h.trim().replace(/^﻿/, ''));
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? '').trim()])));
}

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly settings: SettingsService,
    private readonly sessions: SessionService,
    private readonly notify: NotificationService,
    private readonly storage: StorageService,
  ) {}

  /** One screen with everything that needs a person today (ADM-S01). */
  async today(auth: AuthContext) {
    const now = new Date();
    const dayAgo = new Date(now.getTime() - DAY);
    const can = (p: string) => auth.permissions.has(p as never);
    const [oppQueue, oppOverdue, verifications, reports, failedPayments, pendingPayments, mismatches, failedMessages, jobFailures, dsrDue, contacts, events, mentors] = await Promise.all([
      can('opportunities.review') ? this.prisma.opportunity.count({ where: { status: { in: ['submitted', 'in_review', 'under_review'] } } }) : null,
      can('opportunities.review')
        ? this.prisma.$queryRaw<{ n: bigint }[]>`select count(*) as n from opportunity where status in ('submitted','in_review','under_review') and "createdAt" + make_interval(hours => case "sourceTrustLevel" when 1 then 24 when 2 then 48 else 72 end) < now()`.then((r) => Number(r[0]?.n ?? 0))
        : null,
      can('verification.review') ? this.prisma.verificationRequest.count({ where: { status: 'pending' } }) : null,
      can('moderation.act') ? this.prisma.moderationReport.count({ where: { status: 'open' } }) : null,
      can('payments.read') ? this.prisma.payment.count({ where: { status: 'failed', updatedAt: { gte: dayAgo } } }) : null,
      can('payments.read') ? this.prisma.payment.count({ where: { status: 'pending' } }) : null,
      can('payments.read') ? this.prisma.reconciliationRun.findFirst({ where: { status: 'mismatches' }, orderBy: { createdAt: 'desc' } }) : null,
      can('settings.manage') ? this.prisma.outboundMessage.count({ where: { status: 'failed', createdAt: { gte: new Date(now.getTime() - 7 * DAY) } } }) : null,
      can('settings.manage') ? this.prisma.jobFailure.count({ where: { resolvedAt: null } }) : null,
      can('privacy.requests') ? this.prisma.dataSubjectRequest.count({ where: { status: 'open', dueAt: { lte: new Date(now.getTime() + 7 * DAY) } } }) : null,
      this.prisma.contactMessage.count({ where: { status: 'new' } }),
      can('events.manage') || can('events.checkin')
        ? this.prisma.event.findMany({ where: { status: 'published', startsAt: { gte: now, lte: new Date(now.getTime() + 7 * DAY) } }, orderBy: { startsAt: 'asc' }, select: { id: true, title: true, startsAt: true, capacity: true, _count: { select: { registrations: true } } } })
        : [],
      can('members.manage') ? this.prisma.memberProfile.count({ where: { mentorStatus: 'applied' } }) : null,
    ]);
    // AGI Learn: assignments waiting for review, in every course for library staff, in their own courses for instructors.
    // Assignments waiting for review and quiz attempts whose written answers wait for marking.
    const taught = { lesson: { course: { instructors: { some: { userId: auth.userId } } } } };
    const toGrade = can('library.manage')
      ? (await this.prisma.assignmentSubmission.count({ where: { status: 'submitted' } })) + (await this.prisma.quizAttempt.count({ where: { needsMarking: true } }))
      : can('courses.teach')
        ? (await this.prisma.assignmentSubmission.count({ where: { status: 'submitted', ...taught } })) + (await this.prisma.quizAttempt.count({ where: { needsMarking: true, ...taught } }))
        : null;
    return {
      tasks: [
        oppQueue != null && { key: 'opportunities', count: oppQueue, overdue: oppOverdue ?? 0, link: '/admin/opportunities' },
        verifications != null && { key: 'verifications', count: verifications, link: '/admin/verifications' },
        reports != null && { key: 'reports', count: reports, link: '/admin/moderation' },
        failedPayments != null && { key: 'failed_payments', count: failedPayments, link: '/admin/payments?status=failed' },
        pendingPayments != null && { key: 'pending_payments', count: pendingPayments, link: '/admin/payments?status=pending' },
        mismatches && { key: 'reconciliation', count: (mismatches.mismatches as unknown[]).length, link: '/admin/payments/reconciliation' },
        failedMessages != null && { key: 'failed_messages', count: failedMessages, link: '/admin/messages' },
        jobFailures != null && { key: 'job_failures', count: jobFailures, link: '/admin/system' },
        dsrDue != null && { key: 'privacy_requests', count: dsrDue, link: '/admin/privacy' },
        toGrade != null && { key: 'assignments_to_review', count: toGrade, link: '/admin/grading' },
        { key: 'contact_messages', count: contacts, link: '/admin/inbox' },
        mentors != null && { key: 'mentor_applications', count: mentors, link: '/admin/members?mentor=applied' },
      ].filter(Boolean),
      events,
    };
  }

  async members(q: { q?: string; tier?: string; status?: string; mentor?: string; page: number }) {
    const where: Prisma.UserWhereInput = {
      status: q.status ? (q.status as 'active') : { not: 'deleted' },
      ...(q.q ? { OR: [{ email: { contains: q.q.toLowerCase() } }, { profile: { firstName: { contains: q.q, mode: 'insensitive' } } }, { profile: { lastName: { contains: q.q, mode: 'insensitive' } } }] } : {}),
      ...(q.mentor ? { profile: { mentorStatus: q.mentor as 'applied' } } : {}),
      ...(q.tier ? { memberships: { some: { status: 'active', endAt: { gt: new Date() }, tierId: (await this.prisma.membershipTier.findUnique({ where: { key: q.tier } }))?.id ?? '00000000-0000-0000-0000-000000000000' } } } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({ where, orderBy: { createdAt: 'desc' }, take: 50, skip: (q.page - 1) * 50, select: { id: true, email: true, status: true, createdAt: true, lastLoginAt: true, emailVerifiedAt: true, roles: { select: { role: true, scopeId: true } }, profile: { select: { firstName: true, lastName: true, completeness: true, country: true, mentorStatus: true } } } }),
      this.prisma.user.count({ where }),
    ]);
    return { items, total, page: q.page, pageSize: 50 };
  }

  async member(id: string) {
    const u = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true, email: true, phone: true, phoneVerifiedAt: true, status: true, createdAt: true, lastLoginAt: true, emailVerifiedAt: true, totpEnabledAt: true,
        profile: true, roles: true,
        memberships: { orderBy: { startAt: 'desc' } },
        payments: { orderBy: { createdAt: 'desc' }, take: 20, include: { receipt: { select: { number: true } } } },
        registrations: { orderBy: { createdAt: 'desc' }, take: 20, include: { event: { select: { title: true, startsAt: true } } } },
        certificates: true,
        verifications: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!u) throw new NotFoundException();
    const [audit, enforcement] = await Promise.all([
      this.prisma.auditLog.findMany({ where: { OR: [{ entityId: id }, { actorId: id }] }, orderBy: { createdAt: 'desc' }, take: 30 }),
      this.prisma.enforcementAction.findMany({ where: { userId: id }, orderBy: { createdAt: 'desc' } }),
    ]);
    return { ...u, audit, enforcement };
  }

  async setStatus(actor: AuthContext, id: string, action: 'suspend' | 'reactivate' | 'warn', reason: string, ip?: string) {
    if (id === actor.userId) throw new BadRequestException({ title: 'You cannot change your own status.' });
    const target = await this.prisma.user.findUniqueOrThrow({ where: { id }, include: { roles: true } });
    if (target.roles.some((r) => r.role === 'super_admin') && !actor.permissions.has('roles.manage')) throw new ForbiddenException();
    if (action !== 'warn') await this.prisma.user.update({ where: { id }, data: { status: action === 'suspend' ? 'suspended' : 'active' } });
    if (action === 'suspend') await this.sessions.revokeAll(id);
    await this.prisma.enforcementAction.create({ data: { userId: id, action, reason, actedBy: actor.userId } });
    await this.audit.log({ actorId: actor.userId, action: `member.${action}`, entity: 'user', entityId: id, before: { status: target.status }, after: { reason }, ip });
    if (action === 'warn') await this.notify.notify(id, { category: 'account', type: 'warning', title: 'A message from the AGI Community team', body: reason });
    return { ok: true };
  }

  async grantRole(actor: AuthContext, userId: string, role: Role, scopeId: string | null, reason: string, ip?: string) {
    if (!ROLES.includes(role)) throw new BadRequestException();
    const scopeType = SCOPED_ROLES[role] ?? (role === 'organisation_admin' ? 'organisation' : null);
    if (scopeType && !scopeId) throw new BadRequestException({ title: 'This role needs a scope.' });
    const r = await this.prisma.userRole.create({ data: { userId, role, scopeType, scopeId: scopeType ? scopeId : null, reason, grantedBy: actor.userId } });
    await this.sessions.revokeAll(userId); // new permissions take effect on next sign-in, with two-factor if staff
    await this.audit.log({ actorId: actor.userId, action: 'role.grant', entity: 'user', entityId: userId, after: { role, scopeId, reason }, ip });
    return r;
  }

  async revokeRole(actor: AuthContext, roleId: string, ip?: string) {
    const r = await this.prisma.userRole.findUniqueOrThrow({ where: { id: roleId } });
    if (r.role === 'super_admin') {
      const supers = await this.prisma.userRole.count({ where: { role: 'super_admin' } });
      if (supers <= 1) throw new BadRequestException({ title: 'There must always be at least one Super Administrator.' });
    }
    await this.prisma.userRole.delete({ where: { id: roleId } });
    await this.sessions.revokeAll(r.userId);
    await this.audit.log({ actorId: actor.userId, action: 'role.revoke', entity: 'user', entityId: r.userId, before: { role: r.role, scopeId: r.scopeId }, ip });
    return { ok: true };
  }

  async verifications(status = 'pending') {
    const rows = await this.prisma.verificationRequest.findMany({ where: { status: status as 'pending' }, orderBy: { createdAt: 'asc' }, include: { user: { select: { email: true, profile: { select: { firstName: true, lastName: true, graduationYear: true, careerStage: true } } } } } });
    return Promise.all(rows.map(async (r) => ({ ...r, fileUrl: r.fileKey && !r.fileDeletedAt ? await this.storage.signedUrl(r.fileKey, 300) : null })));
  }

  async decideVerification(actor: AuthContext, id: string, approve: boolean, reason: string | undefined, ip?: string) {
    const v = await this.prisma.verificationRequest.update({ where: { id }, data: { status: approve ? 'approved' : 'rejected', reviewerId: actor.userId, decidedAt: new Date(), reason: reason ?? null } });
    if (approve && v.kind === 'student_proof') {
      const until = new Date();
      until.setUTCFullYear(until.getUTCFullYear() + 1);
      await this.prisma.memberProfile.update({ where: { userId: v.userId }, data: { studentVerifiedUntil: until } });
    }
    await this.audit.log({ actorId: actor.userId, action: approve ? 'verification.approve' : 'verification.reject', entity: 'verification_request', entityId: id, after: { reason }, ip });
    await this.notify.notify(v.userId, {
      category: 'account',
      type: approve ? 'verification_approved' : 'verification_rejected',
      title: approve ? 'Your verification was approved' : 'We could not verify your document',
      body: approve ? 'Your status is verified. You can now choose the tiers that need it.' : `Reason: ${reason ?? 'not given'}. You can upload a clearer document.`,
      link: '/me/membership',
    });
    return v;
  }

  async decideMentor(actor: AuthContext, userId: string, approve: boolean, ip?: string) {
    await this.prisma.memberProfile.update({ where: { userId }, data: { mentorStatus: approve ? 'approved' : 'rejected' } });
    if (approve && !(await this.prisma.userRole.findFirst({ where: { userId, role: 'mentor' } }))) await this.prisma.userRole.create({ data: { userId, role: 'mentor', grantedBy: actor.userId } });
    await this.audit.log({ actorId: actor.userId, action: approve ? 'mentor.approve' : 'mentor.reject', entity: 'user', entityId: userId, ip });
    await this.notify.notify(userId, { category: 'account', type: 'mentor_decision', title: approve ? 'You are now an AGI mentor' : 'Mentor application update', body: approve ? 'Members can now see your mentor topics.' : 'We cannot add you as a mentor this round. Thank you for offering.' });
    return { ok: true };
  }

  async reports(status = 'open') {
    const rows = await this.prisma.moderationReport.findMany({ where: { status }, orderBy: { createdAt: 'asc' }, take: 200 });
    return rows;
  }

  async actOnReport(actor: AuthContext, id: string, action: 'dismiss' | 'remove' | 'warn' | 'suspend', reason: string, ip?: string) {
    const r = await this.prisma.moderationReport.findUniqueOrThrow({ where: { id } });
    if (action === 'remove' && r.targetType === 'opportunity') await this.prisma.opportunity.update({ where: { id: r.targetId }, data: { status: 'rejected', rejectionReason: reason } });
    if (action === 'dismiss' && r.targetType === 'opportunity') {
      const o = await this.prisma.opportunity.findUnique({ where: { id: r.targetId } });
      if (o?.status === 'under_review' && o.verifiedAt) await this.prisma.opportunity.update({ where: { id: o.id }, data: { status: 'published' } });
    }
    if ((action === 'warn' || action === 'suspend') && r.targetType === 'member') await this.setStatus(actor, r.targetId, action, reason, ip);
    await this.prisma.moderationReport.updateMany({ where: { targetType: r.targetType, targetId: r.targetId, status: 'open' }, data: { status: action === 'dismiss' ? 'dismissed' : 'actioned', action, actedBy: actor.userId, actedAt: new Date() } });
    await this.audit.log({ actorId: actor.userId, action: `moderation.${action}`, entity: r.targetType, entityId: r.targetId, after: { reason }, ip });
    return { ok: true };
  }

  async settingsList() {
    const all = await this.settings.all();
    return Object.keys(DEFAULT_SETTINGS).map((k) => ({ key: k, value: all[k], superAdminOnly: SUPER_ADMIN_SETTINGS.includes(k as SettingKey) }));
  }

  async setSetting(actor: AuthContext, key: string, value: unknown, ip?: string) {
    if (!(key in DEFAULT_SETTINGS)) throw new NotFoundException();
    if (SUPER_ADMIN_SETTINGS.includes(key as SettingKey) && !actor.permissions.has('settings.payments')) throw new ForbiddenException({ title: 'Only the Super Administrator can change this setting.' });
    const def = DEFAULT_SETTINGS[key as SettingKey];
    if (typeof def !== typeof value || Array.isArray(def) !== Array.isArray(value)) throw new BadRequestException({ title: 'This value has the wrong type.' });
    const before = await this.settings.get(key as SettingKey);
    await this.settings.set(key as SettingKey, value, actor.userId);
    await this.audit.log({ actorId: actor.userId, action: 'setting.update', entity: 'setting', entityId: key, before, after: value, ip });
    return { key, value };
  }

  async auditLog(q: { entity?: string; entityId?: string; actorId?: string; action?: string; page: number }) {
    const where: Prisma.AuditLogWhereInput = { ...(q.entity ? { entity: q.entity } : {}), ...(q.entityId ? { entityId: q.entityId } : {}), ...(q.actorId ? { actorId: q.actorId } : {}), ...(q.action ? { action: { startsWith: q.action } } : {}) };
    const [items, total] = await Promise.all([this.prisma.auditLog.findMany({ where, orderBy: { createdAt: 'desc' }, take: 100, skip: (q.page - 1) * 100 }), this.prisma.auditLog.count({ where })]);
    return { items, total, page: q.page, pageSize: 100 };
  }

  private async segmentUsers(seg: z.infer<typeof announcementSchema>['segment']) {
    const now = new Date();
    let tierUserIds: string[] | null = null;
    if (seg.tierKeys.length) {
      const tiers = await this.prisma.membershipTier.findMany({ where: { key: { in: seg.tierKeys } } });
      const ms = await this.prisma.membership.findMany({ where: { tierId: { in: tiers.map((t) => t.id) }, status: 'active', startAt: { lte: now }, OR: [{ endAt: null }, { endAt: { gt: now } }] }, select: { userId: true } });
      tierUserIds = [...new Set(ms.map((m) => m.userId))];
    }
    let eventUserIds: string[] | null = null;
    if (seg.eventId) eventUserIds = (await this.prisma.eventRegistration.findMany({ where: { eventId: seg.eventId, status: { in: ['registered', 'attended', 'waitlisted'] } }, select: { userId: true } })).map((r) => r.userId);
    const users = await this.prisma.user.findMany({
      where: {
        status: 'active',
        emailVerifiedAt: { not: null },
        ...(tierUserIds ? { id: { in: tierUserIds } } : {}),
        ...(eventUserIds ? { AND: [{ id: { in: eventUserIds } }] } : {}),
        ...(seg.pillarIds.length || seg.countries.length ? { profile: { ...(seg.pillarIds.length ? { pillarIds: { hasSome: seg.pillarIds } } : {}), ...(seg.countries.length ? { country: { in: seg.countries } } : {}) } } : {}),
      },
      select: { id: true },
    });
    return users.map((u) => u.id);
  }

  async previewAnnouncement(input: z.infer<typeof announcementSchema>) {
    const ids = await this.segmentUsers(input.segment);
    let whatsappReach = 0;
    if (input.channels.includes('whatsapp')) {
      const consents = await this.prisma.channelConsent.findMany({ where: { userId: { in: ids }, channel: 'whatsapp' }, orderBy: { createdAt: 'desc' }, distinct: ['userId'] });
      whatsappReach = consents.filter((c) => c.granted).length;
    }
    const rates = await this.settings.get('whatsapp.rates');
    const cap = await this.settings.get('whatsapp.monthlyCapUsd');
    const spent = await this.notify.whatsappSpendThisMonthUsd('marketing');
    const estimate = whatsappReach * (rates as { marketing: number }).marketing;
    return { recipients: ids.length, whatsappReach, whatsappEstimateUsd: Math.round(estimate * 100) / 100, whatsappCapUsd: cap, whatsappSpentUsd: spent, whatsappOverCap: spent + estimate > cap };
  }

  async createAnnouncement(actor: AuthContext, input: z.infer<typeof announcementSchema>) {
    return this.prisma.announcement.create({ data: { title: input.title, body: input.body, channels: input.channels, segment: input.segment, scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null, status: input.scheduledAt ? 'scheduled' : 'draft', createdBy: actor.userId } });
  }

  async sendAnnouncement(actor: AuthContext | null, id: string, ip?: string) {
    const a = await this.prisma.announcement.findUniqueOrThrow({ where: { id } });
    if (a.status === 'sent' || a.status === 'sending') return a;
    await this.prisma.announcement.update({ where: { id }, data: { status: 'sending' } });
    const seg = a.segment as z.infer<typeof announcementSchema>['segment'];
    const ids = await this.segmentUsers({ tierKeys: seg.tierKeys ?? [], pillarIds: seg.pillarIds ?? [], countries: seg.countries ?? [], eventId: seg.eventId });
    for (const userId of ids) {
      await this.notify.notify(userId, {
        category: 'announcements',
        type: 'announcement',
        title: a.title,
        body: a.body,
        link: '/notifications',
        email: a.channels.includes('email') ? undefined : false,
        whatsapp: a.channels.includes('whatsapp') ? { template: 'announcement', params: [a.title], pricing: 'marketing' } : undefined,
        dedupeKey: `ann:${a.id}:${userId}`,
      });
    }
    const done = await this.prisma.announcement.update({ where: { id }, data: { status: 'sent', sentAt: new Date(), recipientCount: ids.length } });
    await this.audit.log({ actorId: actor?.userId ?? null, action: 'announcement.send', entity: 'announcement', entityId: id, after: { recipients: ids.length }, ip });
    return done;
  }

  async sendScheduledAnnouncements() {
    const due = await this.prisma.announcement.findMany({ where: { status: 'scheduled', scheduledAt: { lte: new Date() } } });
    for (const a of due) await this.sendAnnouncement(null, a.id);
    return due.length;
  }

  /** CSV import with dry run (ADM-S06). Members get accounts without passwords; they set one with "forgot password". */
  async runImport(actor: AuthContext, kind: 'members' | 'opportunities', dryRun: boolean, fileName: string, text: string) {
    const rows = parseCsv(text);
    const report: { row: number; status: 'created' | 'updated' | 'rejected'; message?: string }[] = [];
    let created = 0;
    let updated = 0;
    let rejected = 0;
    for (const [i, r] of rows.entries()) {
      const rowNo = i + 2;
      try {
        if (kind === 'members') {
          const email = (r.email ?? '').toLowerCase();
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !r.firstName || !r.lastName) throw new Error('email, firstName and lastName are required');
          const exists = await this.prisma.user.findUnique({ where: { email } });
          const phone = r.phone ? normaliseRwPhone(r.phone) : null;
          if (r.phone && !phone) throw new Error('phone is not a Rwandan mobile number');
          if (!dryRun) {
            if (exists) await this.prisma.memberProfile.update({ where: { userId: exists.id }, data: { firstName: r.firstName, lastName: r.lastName, organisation: r.organisation || undefined, country: r.country || undefined } });
            else {
              const explorer = await this.prisma.membershipTier.findUnique({ where: { key: 'explorer' } });
              await this.prisma.user.create({ data: { email, phone, profile: { create: { firstName: r.firstName, lastName: r.lastName, organisation: r.organisation || null, country: r.country || null } }, memberships: explorer ? { create: { tierId: explorer.id, source: 'import', startAt: new Date() } } : undefined } });
            }
          }
          if (exists) updated++;
          else created++;
          report.push({ row: rowNo, status: exists ? 'updated' : 'created' });
        } else {
          const parsed = opportunitySubmitSchema.safeParse({ ...r, remote: r.remote === 'true', rolling: r.rolling === 'true', pillarIds: [], deadline: r.deadline || null });
          if (!parsed.success) throw new Error(parsed.error.issues.map((x) => `${x.path.join('.')}: ${x.message}`).join('; '));
          if (!dryRun) await this.prisma.opportunity.create({ data: { ...parsed.data, deadline: parsed.data.deadline ? new Date(parsed.data.deadline) : null, slug: `${slugify(parsed.data.title).slice(0, 60)}-${randomToken(4).toLowerCase().replace(/[^a-z0-9]/g, 'x')}`, status: 'submitted', submittedBy: actor.userId, submittedVia: 'import', sourceTrustLevel: 2 } });
          created++;
          report.push({ row: rowNo, status: 'created' });
        }
      } catch (e) {
        rejected++;
        report.push({ row: rowNo, status: 'rejected', message: (e as Error).message.slice(0, 300) });
      }
    }
    const job = await this.prisma.importJob.create({ data: { kind, dryRun, fileName, status: 'done', created, updated, rejected, report, createdBy: actor.userId } });
    await this.audit.log({ actorId: actor.userId, action: dryRun ? 'import.dry_run' : 'import.run', entity: 'import_job', entityId: job.id, after: { kind, created, updated, rejected } });
    return job;
  }

  async upsertPillar(actor: AuthContext, id: string | null, input: z.infer<typeof pillarSchema>, ip?: string) {
    const p = id ? await this.prisma.pillar.update({ where: { id }, data: input }) : await this.prisma.pillar.create({ data: input });
    await this.audit.log({ actorId: actor.userId, action: id ? 'pillar.update' : 'pillar.create', entity: 'pillar', entityId: p.id, after: p, ip });
    return p;
  }

  async setPathway(actor: AuthContext, pillarId: string, items: { level: string; resourceId?: string | null; eventId?: string | null; title?: string | null }[]) {
    await this.prisma.$transaction([
      this.prisma.pathwayItem.deleteMany({ where: { pillarId } }),
      this.prisma.pathwayItem.createMany({ data: items.map((x, i) => ({ pillarId, level: x.level, resourceId: x.resourceId ?? null, eventId: x.eventId ?? null, title: x.title ?? null, order: i })) }),
    ]);
    await this.audit.log({ actorId: actor.userId, action: 'pillar.pathway', entity: 'pillar', entityId: pillarId });
    return this.prisma.pathwayItem.findMany({ where: { pillarId }, orderBy: { order: 'asc' } });
  }
}
