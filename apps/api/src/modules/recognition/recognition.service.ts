import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import QRCode from 'qrcode';
import { BRAND } from '@agi/shared';
import { PrismaService } from '../../common/prisma.service';
import { AuditService } from '../../common/audit.service';
import { NotificationService } from '../../infra/notifications.service';
import { PdfService, PDF_BASE_CSS, esc } from '../../infra/pdf.service';
import { shortCode } from '../../common/crypto';
import type { AuthContext } from '../../common/auth.types';
import { config } from '../../config';
import { M } from '../../i18n/messages';

const DEFAULT_POINTS: Record<string, { points: number; description: string }> = {
  event_attended: { points: 10, description: 'Attended an event' },
  circle_completed: { points: 30, description: 'Completed a Circle' },
  opportunity_submitted: { points: 5, description: 'Shared an opportunity that was published' },
  outcome_reported: { points: 3, description: 'Reported an application outcome' },
  profile_completed: { points: 5, description: 'Completed your profile' },
  feedback_given: { points: 2, description: 'Gave event feedback' },
};

/** Certificates with public verification, CPD records and points (REC-S01 to REC-S04). Ledgers are append-only. */
@Injectable()
export class RecognitionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notify: NotificationService,
    private readonly pdf: PdfService,
  ) {}

  async awardCpd(userId: string, minutes: number, source: string, sourceId: string | null, description: string, occurredAt: Date, createdBy?: string, reason?: string) {
    if (minutes <= 0) return null;
    if (sourceId) {
      const exists = await this.prisma.cpdEntry.findFirst({ where: { userId, source, sourceId } });
      if (exists) return exists;
    }
    return this.prisma.cpdEntry.create({ data: { userId, minutes, source, sourceId, description, occurredAt, createdBy, reason } });
  }

  async awardPoints(userId: string, action: string, refType?: string, refId?: string, createdBy?: string, reason?: string) {
    const rule = await this.prisma.pointsRule.findUnique({ where: { action } });
    const def = DEFAULT_POINTS[action];
    if ((rule && !rule.active) || (!rule && !def)) return null;
    const points = rule?.points ?? def!.points;
    if (refId) {
      const exists = await this.prisma.pointsLedger.findFirst({ where: { userId, action, refId } });
      if (exists) return exists;
    }
    return this.prisma.pointsLedger.create({ data: { userId, action, points, refType, refId, createdBy, reason } });
  }

  async issueCertificate(userId: string, kind: 'event' | 'circle' | 'course', title: string, ref: { eventId?: string; circleId?: string; courseId?: string }, cpdMinutes: number) {
    const key = ref.eventId ? { eventId: ref.eventId } : ref.circleId ? { circleId: ref.circleId } : { courseId: ref.courseId };
    const existing = await this.prisma.certificate.findFirst({ where: { userId, ...key } });
    if (existing) return existing;
    const p = await this.prisma.memberProfile.findUniqueOrThrow({ where: { userId } });
    let code = shortCode();
    while (await this.prisma.certificate.findUnique({ where: { code } })) code = shortCode();
    const c = await this.prisma.certificate.create({
      data: { code, userId, kind, title, recipientName: `${p.firstName} ${p.lastName}`.trim(), eventId: ref.eventId, circleId: ref.circleId, courseId: ref.courseId, cpdMinutes },
    });
    await this.notify.notify(userId, { category: 'account', type: 'certificate_ready', title: M.recognition.certificateTitle, body: M.recognition.certificateBody(title), link: '/me/certificates' });
    return c;
  }

  certificates(auth: AuthContext) {
    return this.prisma.certificate.findMany({ where: { userId: auth.userId }, orderBy: { issuedAt: 'desc' } });
  }

  async verify(code: string) {
    const c = await this.prisma.certificate.findUnique({ where: { code: code.toUpperCase() } });
    if (!c) throw new NotFoundException({ title: M.recognition.notFound });
    return { code: c.code, recipientName: c.recipientName, title: c.title, kind: c.kind, issuedAt: c.issuedAt, cpdMinutes: c.cpdMinutes, valid: !c.revokedAt, revokedAt: c.revokedAt, revokedReason: c.revokedAt ? c.revokedReason : null };
  }

  /**
   * The learner's own view of a certificate: the details, a QR code that opens Verify, and a LinkedIn "Add to profile"
   * link (LinkedIn's documented add-certification URL; nothing is sent to LinkedIn until the learner opens it).
   */
  async certificateView(auth: AuthContext, code: string) {
    const c = await this.prisma.certificate.findUnique({ where: { code: code.toUpperCase() } });
    if (!c || c.userId !== auth.userId) throw new NotFoundException({ title: M.recognition.notFound });
    const course = c.courseId ? await this.prisma.course.findUnique({ where: { id: c.courseId }, select: { slug: true } }) : null;
    const verifyUrl = `${config().APP_URL}/verify/${c.code}`;
    const li = new URLSearchParams({ startTask: 'CERTIFICATION_NAME', name: c.title, issueYear: String(c.issuedAt.getUTCFullYear()), issueMonth: String(c.issuedAt.getUTCMonth() + 1), certUrl: verifyUrl, certId: c.code });
    const org = config().LINKEDIN_ORGANIZATION_ID;
    if (org) li.set('organizationId', org);
    else li.set('organizationName', 'AGI Community');
    return {
      code: c.code,
      kind: c.kind,
      title: c.title,
      recipientName: c.recipientName,
      issuedAt: c.issuedAt,
      cpdMinutes: c.cpdMinutes,
      courseSlug: course?.slug ?? null,
      revoked: !!c.revokedAt,
      verifyUrl,
      qr: await QRCode.toString(verifyUrl, { type: 'svg', margin: 0, color: { dark: BRAND.forest, light: '#0000' } }),
      linkedinUrl: c.revokedAt ? null : `https://www.linkedin.com/profile/add?${li}`,
    };
  }

  async certificatePdf(auth: AuthContext | null, code: string) {
    const c = await this.prisma.certificate.findUnique({ where: { code } });
    if (!c || (auth && c.userId !== auth.userId && !auth.permissions.has('members.read'))) throw new NotFoundException({ title: M.recognition.notFound });
    const url = `${config().APP_URL}/verify/${c.code}`;
    const qr = await QRCode.toDataURL(url, { margin: 0, width: 140 });
    const hours = c.cpdMinutes ? `${(c.cpdMinutes / 60).toFixed(1).replace(/\.0$/, '')} CPD hours` : '';
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>${PDF_BASE_CSS}
      .cert { border: 6px solid ${BRAND.forest}; box-shadow: inset 0 0 0 4px ${BRAND.cream}, inset 0 0 0 6px ${BRAND.terracotta}; padding: 40px 56px; height: 170mm; position: relative; text-align: center; }
      .cert h1 { font-size: 30px; margin-top: 18px; } .name { font-size: 28px; font-weight: 700; margin: 18px 0; color: ${BRAND.forest}; }
      .qr { position: absolute; right: 40px; bottom: 36px; text-align: center; font-size: 10px; } .code { position: absolute; left: 40px; bottom: 40px; font-size: 11px; text-align: left; }
      ${c.revokedAt ? '.cert::after { content: "REVOKED"; position: absolute; top: 40%; left: 25%; font-size: 80px; color: rgba(185,28,28,.25); transform: rotate(-20deg); }' : ''}
    </style></head><body><div class="cert">
      <strong style="color:${BRAND.green};font-size:18px">AGI Community</strong>
      <h1>Certificate</h1><p>${esc(M.recognition.certIntro)}</p><div class="name">${esc(c.recipientName)}</div>
      <p>${esc(M.recognition.certCompleted(c.kind))}</p><h2 style="font-size:20px">${esc(c.title)}</h2>
      <p class="muted">${esc(c.issuedAt.toISOString().slice(0, 10))}${hours ? ` · ${esc(hours)}` : ''}</p>
      <div class="code">Certificate code<br><strong>${esc(c.code)}</strong></div>
      <div class="qr"><img src="${qr}" width="110"><br>${esc(M.recognition.certVerify(url))}</div>
    </div></body></html>`;
    return { code: c.code, pdf: await this.pdf.render(html, true) };
  }

  async revoke(actor: AuthContext, id: string, reason: string, ip?: string) {
    const c = await this.prisma.certificate.update({ where: { id }, data: { revokedAt: new Date(), revokedReason: reason } });
    await this.audit.log({ actorId: actor.userId, action: 'certificate.revoke', entity: 'certificate', entityId: id, after: { reason }, ip });
    return c;
  }

  async cpd(userId: string, year?: number) {
    const where = { userId, ...(year ? { occurredAt: { gte: new Date(Date.UTC(year, 0, 1)), lt: new Date(Date.UTC(year + 1, 0, 1)) } } : {}) };
    const entries = await this.prisma.cpdEntry.findMany({ where, orderBy: { occurredAt: 'desc' } });
    const totalMinutes = entries.reduce((a, e) => a + e.minutes, 0);
    return { entries, totalMinutes, totalHours: Math.round((totalMinutes / 60) * 10) / 10 };
  }

  async cpdPdf(auth: AuthContext, year?: number) {
    const { entries, totalHours } = await this.cpd(auth.userId, year);
    const p = await this.prisma.memberProfile.findUniqueOrThrow({ where: { userId: auth.userId } });
    const rows = entries.map((e) => `<tr><td>${esc(e.occurredAt.toISOString().slice(0, 10))}</td><td>${esc(e.description)}</td><td>${esc(e.source)}</td><td class="right">${(e.minutes / 60).toFixed(1)}</td></tr>`).join('');
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>${PDF_BASE_CSS}</style></head><body>
      <div class="brand"><strong>AGI Community</strong><span class="muted">${esc(new Date().toISOString().slice(0, 10))}</span></div>
      <h1>${esc(M.recognition.cpdTitle)}</h1><p>${esc(p.firstName)} ${esc(p.lastName)}${year ? `, ${year}` : ''}</p>
      <table><thead><tr><th>Date</th><th>Activity</th><th>Source</th><th class="right">Hours</th></tr></thead><tbody>${rows}
      <tr><th colspan="3">Total</th><th class="right">${totalHours}</th></tr></tbody></table></body></html>`;
    return this.pdf.render(html);
  }

  async addManualCpd(actor: AuthContext, userId: string, minutes: number, description: string, reason: string, occurredAt: Date, ip?: string) {
    if (!reason) throw new BadRequestException({ title: M.recognition.manualReasonNeeded });
    const e = await this.prisma.cpdEntry.create({ data: { userId, minutes, source: 'manual', description, occurredAt, createdBy: actor.userId, reason } });
    await this.audit.log({ actorId: actor.userId, action: 'cpd.manual', entity: 'cpd_entry', entityId: e.id, after: { userId, minutes, reason }, ip });
    return e;
  }

  async points(userId: string) {
    const [sum, recent] = await Promise.all([
      this.prisma.pointsLedger.aggregate({ _sum: { points: true }, where: { userId } }),
      this.prisma.pointsLedger.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 30 }),
    ]);
    return { total: sum._sum.points ?? 0, recent };
  }
}
