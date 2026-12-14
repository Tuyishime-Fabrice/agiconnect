import Link from 'next/link';
import { t } from '@/i18n';
import { apiPage } from '@/lib/server-api';
import { Card, Deadline, Empty, PageHeader, Section } from '@/components/ui';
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
  const d = await apiPage<PillarPage>(`/pillars/${slug}/page`);
  const p = t.pub.pillars;
  return (
    <>
      <div className="mb-6 flex items-start gap-4">
        <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: `${d.pillar.colour}1A`, color: d.pillar.colour }}>
          <Icon name={d.pillar.icon} size={30} />
        </span>
        <PageHeader title={d.pillar.name} intro={d.pillar.description} />
      </div>
      {d.pillar.pathway?.length > 0 && (
        <Section title={p.pathway}>
          <ol className="space-y-2">
            {d.pillar.pathway.map((s, i) => (
              <Card as="li" key={s.id} className="flex gap-3">
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-navy-500 font-bold text-gold-500">{i + 1}</span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">{s.level}</p>
                  <p className="font-semibold">{s.title}</p>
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
                <p className="text-sm text-slate-600">{o.organisationName}</p>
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
  if (!items.length) return <p className="text-sm text-slate-500">{t.common.none}</p>;
  return (
    <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100 bg-white">
      {items.map((i) => (
        <li key={i.href} className="p-3">
          <Link href={i.href} className="font-semibold">
            {i.title}
          </Link>
          {i.meta && <p className="text-sm text-slate-500">{i.meta}</p>}
        </li>
      ))}
    </ul>
  );
}
