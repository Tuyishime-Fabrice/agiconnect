import Link from 'next/link';
import { t } from '@/i18n';
import { api, apiOrNull, requireMember } from '@/lib/server-api';
import { SessionsCard, type SessionsData } from '@/components/sessions-card';
import { Alert, Badge, Card, Deadline, Empty, LinkButton, Section } from '@/components/ui';
import { PanelHero } from '@/components/page-hero';
import { Reason } from '@/components/cards';
import { Icon } from '@/components/icons';
import { ProgressBar } from '@/components/courses';
import type { CourseCard } from '@/lib/types';
import { dateTime, dayBlock, rwf } from '@/lib/format';
import { learnUrl } from '@/lib/learn-urls';

export const metadata = { title: 'Home' };

interface HomeData {
  firstName: string;
  tierKey: string;
  isPaid: boolean;
  completeness: number;
  renewal: { daysLeft: number; endAt: string } | null;
  counts: { introsWaiting: number; unread: number; deadlinesThisWeek: number };
  opportunities: { id: string; slug: string; title: string; organisationName: string; type: string; deadline: string | null; rolling: boolean; remote: boolean; reason: string }[];
  events: { id: string; slug: string; title: string; startsAt: string; type: string; venue: string | null; priceRwf: number; reason: string }[];
  resources: { slug: string; title: string; type: string; access: string }[];
  circles: { slug: string; title: string; startsOn: string | null; reason?: string }[];
  personalisation: boolean;
  steps?: { key: string; done: boolean; link: string }[];
}

export default async function Home() {
  const me = await requireMember('/home');
  const [d, sessions, myCourses] = await Promise.all([api<HomeData>('/home'), apiOrNull<SessionsData>('/me/sessions'), apiOrNull<CourseCard[]>('/me/courses')]);
  // Courses started and not yet passed; the section stays hidden when there are none.
  const learning = (myCourses ?? []).filter((c) => c.progress && !c.progress.passedAt).slice(0, 3);
  const h = t.member.home;
  const steps = [
    { key: 'profile', done: d.completeness >= 70, link: '/me/profile' },
    { key: 'event', done: false, link: '/events' },
    { key: 'save', done: d.counts.deadlinesThisWeek > 0, link: '/opportunities' },
  ];
  return (
    <>
      <PanelHero
        eyebrow={t.common.tagline}
        title={h.greeting(d.firstName)}
        highlight={d.firstName}
        actions={
          !d.isPaid ? (
            <LinkButton href="/membership" variant="accent">{h.upgrade}</LinkButton>
          ) : (
            <LinkButton href="/opportunities" variant="accent">{t.nav.member.opportunities}</LinkButton>
          )
        }
      />
      <div className="space-y-3">
        {!d.isPaid && (
          <Alert tone="info">
            {h.explorer} <Link href="/membership">{h.upgrade}</Link>
          </Alert>
        )}
        {d.renewal && (
          <Alert tone="warn">
            {h.renewal(d.renewal.daysLeft)} <Link href={`/checkout?tier=${me.tierKey}`}>{h.renew}</Link>
          </Alert>
        )}
        {d.counts.introsWaiting > 0 && (
          <Alert tone="info">
            <Link href="/me/introductions">{h.introsWaiting(d.counts.introsWaiting)}</Link>
          </Alert>
        )}
        {d.counts.deadlinesThisWeek > 0 && (
          <Alert tone="warn">
            <Link href="/me/saved">{h.deadlines(d.counts.deadlinesThisWeek)}</Link>
          </Alert>
        )}
        {!d.personalisation && <Alert tone="info">{h.personalisationOff}</Alert>}
      </div>

      {sessions?.eligible && sessions.limit > 0 && (
        <section id="sessions" className="mt-6 scroll-mt-28" aria-labelledby="sessions-title">
          <h2 id="sessions-title" className="display mb-3 text-lg sm:text-xl">
            {t.benefits.sessions.title}
          </h2>
          <SessionsCard data={sessions} />
        </section>
      )}

      {d.completeness < 70 && (
        <Section title={h.firstSteps} className="mt-6">
          <Card>
            <p id="completeness-label" className="mb-2 text-sm font-semibold">{h.completeness(d.completeness)}</p>
            <div className="mb-5 h-3 rounded-full bg-forest-50" role="progressbar" aria-labelledby="completeness-label" aria-valuenow={d.completeness} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-3 rounded-full bg-terracotta-500" style={{ width: `${d.completeness}%` }} />
            </div>
            <ol className="space-y-2">
              {steps.map((s, i) => (
                <li key={s.key}>
                  <Link href={s.link} className="flex min-h-12 items-center gap-3 rounded-2xl border border-forest-100 px-3 font-semibold text-forest-500 no-underline transition-colors hover:border-forest-300 hover:no-underline">
                    <span className="inline-flex size-8 items-center justify-center rounded-full bg-forest-500 text-sm font-bold text-terracotta-300">{s.done ? <Icon name="check" size={16} /> : i + 1}</span>
                    {h.steps[s.key]}
                    <Icon name="chevron" size={18} className="ml-auto text-sage-500" />
                  </Link>
                </li>
              ))}
            </ol>
          </Card>
        </Section>
      )}

      {learning.length > 0 && (
        <Section title={t.learn.dashboard.title} className="mt-6" action={<Link href={learnUrl('/')}>{t.learn.dashboard.browse}</Link>}>
          <ul className="grid gap-4 md:grid-cols-3">
            {learning.map((c) => (
              <Card as="li" key={c.id} className="flex flex-col gap-3">
                <p className="font-bold text-forest-900">{c.title}</p>
                <ProgressBar percent={c.progress!.percent} label={t.learn.courses.progress(c.progress!.done, c.progress!.total)} />
                <LinkButton href={learnUrl(c.progress!.lastLessonId || c.progress!.nextLessonId ? `/courses/${c.slug}/${c.progress!.lastLessonId ?? c.progress!.nextLessonId}` : c.progress!.quizOpen ? `/courses/${c.slug}/quiz` : `/courses/${c.slug}`)} className="mt-auto self-start">
                  {t.learn.dashboard.continue}
                  <span className="sr-only">: {c.title}</span>
                </LinkButton>
              </Card>
            ))}
          </ul>
        </Section>
      )}

      <Section title={h.oppsTitle} className="mt-6" action={<Link href="/opportunities">{t.common.seeAll}</Link>}>
        {d.opportunities.length ? (
          <ul className="grid gap-4 md:grid-cols-3" data-stagger>
            {d.opportunities.map((o) => (
              <Card as="li" key={o.id} className="lift relative flex flex-col gap-2">
                <Badge tone="green">{t.labels.opportunityType[o.type] ?? o.type}</Badge>
                <Link href={`/opportunities/${o.slug}`} className="font-bold text-forest-500 after:absolute after:inset-0 after:content-['']">
                  {o.title}
                </Link>
                <p className="text-sm text-sage-600">{o.organisationName}</p>
                <Deadline deadline={o.deadline} rolling={o.rolling} />
                <Reason text={o.reason} />
              </Card>
            ))}
          </ul>
        ) : (
          <Empty title={h.empty} action={<LinkButton href="/pillars" variant="secondary">{t.nav.public.pillars}</LinkButton>} />
        )}
      </Section>

      <Section title={h.eventsTitle} action={<Link href="/events">{t.common.seeAll}</Link>}>
        {d.events.length ? (
          <ul className="grid gap-4 md:grid-cols-3" data-stagger>
            {d.events.map((e) => (
              <Card as="li" key={e.id} className="lift relative flex flex-col gap-2">
                <span className="flex items-center gap-3">
                  <span className="flex w-12 shrink-0 flex-col items-center rounded-2xl bg-terracotta-500 py-1.5 text-forest-900" aria-hidden="true">
                    <span className="display text-lg leading-none">{dayBlock(e.startsAt).day}</span>
                    <span className="text-[11px] font-bold uppercase">{dayBlock(e.startsAt).month}</span>
                  </span>
                  <Badge tone="green">{t.labels.eventType[e.type] ?? e.type}</Badge>
                </span>
                <Link href={`/events/${e.slug}`} className="font-bold text-forest-500 after:absolute after:inset-0 after:content-['']">
                  {e.title}
                </Link>
                <p className="text-sm">
                  {dateTime(e.startsAt)} · <span className="tabular">{e.priceRwf ? rwf(e.priceRwf) : t.common.free}</span>
                </p>
                <Reason text={e.reason} />
              </Card>
            ))}
          </ul>
        ) : (
          <Empty icon="calendar" title={t.pub.events.empty} />
        )}
      </Section>

      {d.circles.length > 0 && (
        <Section title={h.circlesTitle} action={<Link href="/circles">{t.common.seeAll}</Link>}>
          <ul className="grid gap-4 md:grid-cols-3">
            {d.circles.map((c) => (
              <Card as="li" key={c.slug}>
                <Link href={`/circles/${c.slug}`} className="font-bold text-forest-500">
                  {c.title}
                </Link>
                {c.reason && <Reason text={c.reason} />}
              </Card>
            ))}
          </ul>
        </Section>
      )}

      {d.resources.length > 0 && (
        <Section title={h.resourcesTitle} action={<Link href="/library">{t.common.seeAll}</Link>}>
          <ul className="divide-y divide-forest-100/70 overflow-hidden rounded-3xl border border-forest-100/70 bg-white">
            {d.resources.map((r) => (
              <li key={r.slug} className="flex items-center gap-3 p-4">
                <Icon name="book" className="text-green-600" />
                <Link href={`/library/${r.slug}`} className="font-semibold">
                  {r.title}
                </Link>
                <span className="ml-auto text-xs text-sage-500">{t.labels.resourceType[r.type]}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
