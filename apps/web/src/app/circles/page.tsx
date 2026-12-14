import Link from 'next/link';
import { t } from '@/i18n';
import { api, getPillars } from '@/lib/server-api';
import { Badge, Card, Empty, PageHeader } from '@/components/ui';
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
  return (
    <>
      <PageHeader title={c.title} intro={c.intro} />
      {list.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {list.map((x) => {
            const p = pillars.find((pp) => pp.id === x.pillarId);
            return (
              <Card as="li" key={x.id} className="flex flex-col gap-2">
                <div className="flex flex-wrap gap-2">
                  {p && <Badge tone="teal">{p.name}</Badge>}
                  {x.myStatus && <Badge tone="green">{t.labels.circleStatus[x.myStatus] ?? x.myStatus}</Badge>}
                </div>
                <Link href={`/circles/${x.slug}`} className="text-lg font-bold text-navy-500">
                  {x.title}
                </Link>
                <p className="text-sm text-slate-600">{x.topic}</p>
                {x.schedule && <p className="text-sm">{x.schedule}</p>}
                <p className="text-sm text-slate-600">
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
