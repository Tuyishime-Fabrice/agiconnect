import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { NotificationService } from '../infra/notifications.service';
import { config } from '../config';

const DAY = 86400_000;

/** Weekly email digest: new opportunities in the member's chosen fields (or pillars) and the next events (NTF-S06). */
@Injectable()
export class DigestService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notify: NotificationService,
  ) {}

  async sendWeekly() {
    const since = new Date(Date.now() - 7 * DAY);
    const week = `${new Date().getUTCFullYear()}-${Math.ceil((Date.now() - Date.UTC(new Date().getUTCFullYear(), 0, 1)) / (7 * DAY))}`;
    const opps = await this.prisma.opportunity.findMany({ where: { status: 'published', publishedAt: { gte: since } }, orderBy: { publishedAt: 'desc' }, take: 50 });
    const events = await this.prisma.event.findMany({ where: { status: 'published', startsAt: { gte: new Date(), lte: new Date(Date.now() + 14 * DAY) }, audience: { not: 'invitation' } }, orderBy: { startsAt: 'asc' }, take: 5 });
    if (!opps.length && !events.length) return 0;
    const users = await this.prisma.memberProfile.findMany({ where: { onboardingCompletedAt: { not: null }, user: { status: 'active', emailVerifiedAt: { not: null } } }, select: { userId: true, firstName: true, pillarIds: true, alertsEnabled: true, alertPillarIds: true, alertTypes: true } });
    let sent = 0;
    for (const u of users) {
      // Fields chosen in alert settings win over the profile's pillars; this is the free weekly alert for everyone.
      const fields = u.alertsEnabled && u.alertPillarIds.length ? u.alertPillarIds : u.pillarIds;
      const types = u.alertsEnabled ? u.alertTypes : [];
      const mine = opps
        .filter((o) => !fields.length || o.pillarIds.some((p) => fields.includes(p)))
        .filter((o) => !types.length || types.includes(o.type))
        .slice(0, 5);
      if (!mine.length && !events.length) continue;
      const lines = [
        `Hello ${u.firstName},`,
        '',
        mine.length ? 'New verified opportunities for you:' : '',
        ...mine.map((o) => `- ${o.title} (${o.organisationName})${o.deadline ? `, closes ${o.deadline.toISOString().slice(0, 10)}` : ''}\n  ${config().APP_URL}/opportunities/${o.slug}`),
        '',
        events.length ? 'Coming up:' : '',
        ...events.slice(0, 3).map((e) => `- ${e.title}, ${e.startsAt.toISOString().slice(0, 10)}\n  ${config().APP_URL}/events/${e.slug}`),
        '',
        `Change how often you hear from us: ${config().APP_URL}/me/settings`,
        '',
        'AGI Community',
      ].filter((l, i, a) => !(l === '' && a[i - 1] === ''));
      await this.notify.notify(u.userId, {
        category: 'digest',
        type: 'weekly_digest',
        title: 'Your week at AGI Community',
        body: `${mine.length} new opportunities and ${events.length} events coming up.`,
        link: '/home',
        email: { subject: 'Your week at AGI Community', text: lines.join('\n') },
        dedupeKey: `digest:${week}:${u.userId}`,
      });
      sent++;
    }
    return sent;
  }
}
