import Link from 'next/link';
import { t } from '@/i18n';
import { apiPage, getLowData } from '@/lib/server-api';
import { Card, Deadline, Empty, Section } from '@/components/ui';
import { PageHero } from '@/components/page-hero';
import { Picture, pillarPhotos } from '@/components/brand';
import { Icon } from '@/components/icons';
import { date, dateTime } from '@/lib/format';
import type { Pillar } from '@/lib/types';

interface PillarPage {
  pillar: Pillar & { pathway: { id: string; level: string; title: string | null }[] };
  events: { slug: string; title: string; startsAt: string; type: string }[];
  opportunities: { slug: string; title: string; organisationName: string; deadline: string | null; type: string }[];
  circles: { slug: string; title: string; status: string; startsOn: string | null }[];
  resources: { slug: string; title: string; type: string }[];
}

export default async function PillarDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [d, lite] = await Promise.all([apiPage<PillarPage>(`/pillars/${slug}/page`), getLowData()]);
  const p = t.pub.pillars;
  return (
    <>
      <PageHero
        eyebrow={
          <span className="inline-flex items-center gap-2">
            <Icon name={d.pillar.icon} size={18} />
            {t.pub.heroes.pillars.eyebrow}
          </span>
        }
        title={d.pillar.name}
        intro={d.pillar.description}
        size="sm"
        asideOnPhones={false}
        aside={
          !lite && pillarPhotos.has(d.pillar.slug) ? (
            <div className="relative mx-auto max-w-sm" data-unmask>
              <div className="arch absolute inset-x-6 bottom-0 top-8 bg-terracotta-500" aria-hidden="true" />
              <Picture src={`/img/pillars/${d.pillar.slug}`} widths={[480, 800]} sizes="24rem" alt="" width={1200} height={900} className="arch relative block overflow-hidden" imgClassName="aspect-[4/5] w-full object-cover" />
            </div>
          ) : undefined
        }
      />
      {d.pillar.pathway?.length > 0 && (
        <Section title={p.pathway}>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-stagger>
            {d.pillar.pathway.map((s, i) => (
              <Card as="li" key={s.id} className="relative flex flex-col gap-3">
                <span className="display inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-forest-500 text-terracotta-300">{i + 1}</span>
                <div>
                  <p className="eyebrow text-green-700">{s.level}</p>
                  <p className="mt-1 font-bold">{s.title}</p>
                </div>
              </Card>
            ))}
          </ol>
        </Section>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={p.events} action={<Link href={`/events?pillar=${d.pillar.id}`}>{t.common.seeAll}</Link>}>
          <List items={d.events.map((e) => ({ href: `/events/${e.slug}`, title: e.title, meta: dateTime(e.startsAt) }))} />
        </Section>
        <Section title={p.opportunities} action={<Link href={`/opportunities?pillar=${d.pillar.id}`}>{t.common.seeAll}</Link>}>
          <ul className="space-y-2">
            {d.opportunities.map((o) => (
              <Card as="li" key={o.slug}>
                <Link href={`/opportunities/${o.slug}`} className="font-semibold">
                  {o.title}
                </Link>
                <p className="text-sm text-sage-600">{o.organisationName}</p>
                <Deadline deadline={o.deadline} />
              </Card>
            ))}
          </ul>
        </Section>
        <Section title={p.circles}>
          {d.circles.length ? <List items={d.circles.map((c) => ({ href: `/circles/${c.slug}`, title: c.title, meta: c.startsOn ? date(c.startsOn) : '' }))} /> : <Empty title={p.emptyCircles} />}
        </Section>
        <Section title={p.resources} action={<Link href={`/library?pillar=${d.pillar.id}`}>{t.common.seeAll}</Link>}>
          <List items={d.resources.map((r) => ({ href: `/library/${r.slug}`, title: r.title, meta: t.labels.resourceType[r.type] ?? r.type }))} />
        </Section>
      </div>
    </>
  );
}

function List({ items }: { items: { href: string; title: string; meta: string }[] }) {
  if (!items.length) return <p className="text-sm text-sage-500">{t.common.none}</p>;
  return (
    <ul className="divide-y divide-forest-100/70 overflow-hidden rounded-3xl border border-forest-100/70 bg-white">
      {items.map((i) => (
        <li key={i.href} className="p-4">
          <Link href={i.href} className="font-semibold">
            {i.title}
          </Link>
          {i.meta && <p className="text-sm text-sage-500">{i.meta}</p>}
        </li>
      ))}
    </ul>
  );
}
