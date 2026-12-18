import Link from 'next/link';
import { t } from '@/i18n';
import { api, getPillars } from '@/lib/server-api';
import { Badge, Card, Empty } from '@/components/ui';
import { PageHero } from '@/components/page-hero';
import { date } from '@/lib/format';

export const metadata = { title: 'Circles' };

interface CircleCard {
  id: string;
  slug: string;
  title: string;
  topic: string;
  pillarId: string;
  status: string;
  joinMode: string;
  startsOn: string | null;
  endsOn: string | null;
  schedule: string | null;
  capacity: number;
  seatsLeft: number;
  myStatus: string | null;
}

export default async function Circles() {
  const [list, pillars] = await Promise.all([api<CircleCard[]>('/circles'), getPillars()]);
  const c = t.pub.circles;
  const h = t.pub.heroes.circles;
  return (
    <>
      <PageHero
        eyebrow={h.eyebrow}
        title={h.title}
        highlight={h.highlight}
        intro={c.intro}
        aside={
          <ul className="flex flex-wrap justify-center gap-3 lg:justify-end">
            {h.facts.map((f, n) => (
              <li key={f} className={`flex size-32 items-center justify-center rounded-full p-4 text-center text-sm font-bold sm:size-36 ${n === 1 ? 'bg-terracotta-500 text-forest-900' : 'glass text-white'}`}>
                {f}
              </li>
            ))}
          </ul>
        }
      />
      {list.length ? (
        <ul className="grid gap-5 sm:grid-cols-2" data-stagger>
          {list.map((x) => {
            const p = pillars.find((pp) => pp.id === x.pillarId);
            return (
              <Card as="li" key={x.id} className="lift relative flex flex-col gap-3 overflow-hidden">
                <span className="absolute -right-8 -top-8 size-28 rounded-full border-[14px] border-terracotta-500/25" aria-hidden="true" />
                <div className="flex flex-wrap gap-2">
                  {p && <Badge tone="green">{p.name}</Badge>}
                  {x.myStatus && <Badge tone="green">{t.labels.circleStatus[x.myStatus] ?? x.myStatus}</Badge>}
                </div>
                <Link href={`/circles/${x.slug}`} className="display text-lg text-forest-500 after:absolute after:inset-0 after:content-['']">
                  {x.title}
                </Link>
                <p className="text-sm text-sage-600">{x.topic}</p>
                {x.schedule && <p className="text-sm">{x.schedule}</p>}
                <p className="text-sm text-sage-600">
                  {x.startsOn && date(x.startsOn)} · <span className="font-semibold">{c.seatsLeft(x.seatsLeft)}</span>
                </p>
              </Card>
            );
          })}
        </ul>
      ) : (
        <Empty icon="circle" title={c.empty} />
      )}
    </>
  );
}
