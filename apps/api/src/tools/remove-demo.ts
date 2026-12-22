import 'reflect-metadata';
import { PrismaClient } from '@prisma/client';

/**
 * Removes the demo data the seed's demo() step created, for the move from the public demo to the real service
 * (docs/LAUNCH-PLAN.md, A-28). It touches only what the demo made, so it is safe to run again and again:
 *
 * - the demo accounts (emails ending in @demo.agi.example) and everything that belongs to them;
 * - demo content: opportunities, events, resources, Circles and news whose slug starts with "demo-", the demo
 *   organisation and the demo institution domain;
 * - every payment made through the mock provider (simulated: no money moved), with its receipts and refunds, and the
 *   memberships those payments started. A real member who "bought" a plan on the demo goes back to the free plan.
 *
 * Real members also lose saved items, certificates, CPD minutes and points that point at demo content.
 * Reference data (plans, pillars, pages, team, FAQ, the pilot course) and real accounts stay. The audit log keeps a
 * row of what was removed. It refuses to run while DEMO_MODE=true, because the demo would then lose its own data.
 */

export const DEMO_EMAIL_SUFFIX = '@demo.agi.example';
const DEMO_SLUG = 'demo-';
const DEMO_ORG_SLUG = 'example-bank-demo';
const DEMO_DOMAIN = 'students.example.ac.rw';

export async function removeDemoData(prisma: PrismaClient) {
  if (process.env.DEMO_MODE === 'true') throw new Error('DEMO_MODE is true: demo data stays while the site is a demo');

  const users = await prisma.user.findMany({ where: { email: { endsWith: DEMO_EMAIL_SUFFIX } }, select: { id: true } });
  const userIds = users.map((u) => u.id);
  const events = await prisma.event.findMany({ where: { slug: { startsWith: DEMO_SLUG } }, select: { id: true } });
  const eventIds = events.map((e) => e.id);
  const org = await prisma.organisation.findUnique({ where: { slug: DEMO_ORG_SLUG }, select: { id: true } });

  const payments = await prisma.payment.findMany({
    where: { OR: [{ provider: 'mock' }, { userId: { in: userIds } }, { eventId: { in: eventIds } }, ...(org ? [{ organisationId: org.id }] : [])] },
    select: { id: true },
  });
  const paymentIds = payments.map((p) => p.id);

  const counts = await prisma.$transaction(async (tx) => {
    // Receipts, CPD entries and points are append-only (NFR-16): the database refuses deletes unless the transaction
    // sets agi.retention, as the retention job does. Set for this transaction only, and only demo rows go: receipts
    // of simulated payments, and the CPD and points of demo accounts or for demo content.
    await tx.$executeRawUnsafe(`set local agi.retention = 'on'`);
    const c: Record<string, number> = {};
    const demo = { slug: { startsWith: DEMO_SLUG } };
    const circleIds = (await tx.circle.findMany({ where: demo, select: { id: true } })).map((x) => x.id);
    const itemIds = [
      ...eventIds,
      ...circleIds,
      ...(await tx.opportunity.findMany({ where: demo, select: { id: true } })).map((x) => x.id),
      ...(await tx.resource.findMany({ where: demo, select: { id: true } })).map((x) => x.id),
    ];
    // These point at demo content by id without a foreign key; real members keep everything else they earned.
    await tx.savedItem.deleteMany({ where: { itemId: { in: itemIds } } });
    await tx.certificate.deleteMany({ where: { OR: [{ eventId: { in: eventIds } }, { circleId: { in: circleIds } }] } });
    await tx.cpdEntry.deleteMany({ where: { OR: [{ userId: { in: userIds } }, { sourceId: { in: itemIds } }] } });
    await tx.pointsLedger.deleteMany({ where: { OR: [{ userId: { in: userIds } }, { refId: { in: itemIds } }] } });
    c.memberships = (await tx.membership.deleteMany({ where: { paymentId: { in: paymentIds } } })).count;
    c.registrations = (await tx.eventRegistration.deleteMany({ where: { OR: [{ eventId: { in: eventIds } }, { userId: { in: userIds } }] } })).count;
    await tx.receipt.deleteMany({ where: { paymentId: { in: paymentIds } } });
    await tx.refund.deleteMany({ where: { paymentId: { in: paymentIds } } });
    await tx.paymentEvent.deleteMany({ where: { paymentId: { in: paymentIds } } });
    c.payments = (await tx.payment.deleteMany({ where: { id: { in: paymentIds } } })).count;
    await tx.organisationSeat.deleteMany({ where: { OR: [{ userId: { in: userIds } }, ...(org ? [{ organisationId: org.id }] : [])] } });
    if (org) await tx.organisationContact.deleteMany({ where: { organisationId: org.id } });

    c.opportunities = (await tx.opportunity.deleteMany({ where: demo })).count;
    c.events = (await tx.event.deleteMany({ where: { id: { in: eventIds } } })).count;
    c.resources = (await tx.resource.deleteMany({ where: demo })).count;
    c.circles = (await tx.circle.deleteMany({ where: demo })).count;
    c.news = (await tx.newsArticle.deleteMany({ where: demo })).count;
    c.organisations = org ? (await tx.organisation.deleteMany({ where: { id: org.id } })).count : 0;
    await tx.institutionDomain.deleteMany({ where: { domain: DEMO_DOMAIN } });
    await tx.outboundMessage.deleteMany({ where: { toAddress: { endsWith: DEMO_EMAIL_SUFFIX } } });
    c.accounts = (await tx.user.deleteMany({ where: { id: { in: userIds } } })).count;

    if (Object.values(c).some((n) => n > 0)) {
      await tx.auditLog.create({ data: { actorId: null, action: 'system.demo_removed', entity: 'system', after: c } });
    }
    return c;
  });
  return counts;
}

async function main() {
  const prisma = new PrismaClient();
  try {
    const c = await removeDemoData(prisma);
    const total = Object.values(c).reduce((a, b) => a + b, 0);
    console.log(total ? `Demo data removed: ${Object.entries(c).map(([k, v]) => `${v} ${k}`).join(', ')}.` : 'No demo data left: nothing to remove.');
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((e) => {
    console.error((e as Error).message);
    process.exit(1);
  });
}
