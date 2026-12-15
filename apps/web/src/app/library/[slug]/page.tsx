import { t } from '@/i18n';
import { apiPage, getPillars } from '@/lib/server-api';
import { Badge, Card, PageHeader, PillarChips } from '@/components/ui';
import { date } from '@/lib/format';
import { OpenResource } from './open';
import type { ResourceCard } from '@/lib/types';

export default async function Resource({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [r, pillars] = await Promise.all([apiPage<ResourceCard>(`/resources/${slug}`), getPillars()]);
  const l = t.pub.library;
  return (
    <div className="mx-auto max-w-3xl pt-2">
      <Badge tone="teal">{t.labels.resourceType[r.type] ?? r.type}</Badge>
      <div className="mt-2">
        <PageHeader title={r.title} intro={r.summary} />
      </div>
      <PillarChips ids={r.pillarIds} pillars={pillars} />
      <dl className="mt-4 grid gap-1 text-sm text-slate-600">
        {r.authors.length > 0 && (
          <div>
            <dt className="sr-only">{l.authors}</dt>
            <dd>{r.authors.join(', ')}</dd>
          </div>
        )}
        {r.publishedOn && (
          <div>
            <dt className="sr-only">{l.published}</dt>
            <dd>{date(r.publishedOn)}</dd>
          </div>
        )}
        {r.licence && (
          <div className="flex gap-1">
            <dt>{l.licence}:</dt>
            <dd>{r.licence}</dd>
          </div>
        )}
      </dl>
      <Card className="mt-8 border-l-[6px] border-l-gold-500">
        <OpenResource id={r.id} slug={r.slug} access={r.access} hasAudio={r.hasAudio} />
      </Card>
    </div>
  );
}
