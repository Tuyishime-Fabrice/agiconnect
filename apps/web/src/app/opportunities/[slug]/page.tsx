import { t } from '@/i18n';
import { apiPage, getMe, getPillars } from '@/lib/server-api';
import { Alert, Badge, Card, Deadline, PageHeader, PillarChips, TrustBadge } from '@/components/ui';
import { Icon } from '@/components/icons';
import { OppActions, OutcomeForm, ReportForm } from './actions';
import Link from 'next/link';
import type { OpportunityCard } from '@/lib/types';

interface Detail extends OpportunityCard {
  description: string;
  eligibility: string | null;
  officialUrl: string;
  contact: string | null;
  status: string;
  closed: boolean;
  verification: string[];
  saved: boolean;
  remind: boolean;
  myOutcome: string | null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const o = await apiPage<Detail>(`/opportunities/${slug}`);
  return { title: o.title };
}

export default async function OpportunityPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [o, pillars, me] = await Promise.all([apiPage<Detail>(`/opportunities/${slug}`), getPillars(), getMe()]);
  const s = t.pub.opps;
  const deadlinePassed = o.closed;
  return (
    <div className="grid gap-8 pt-2 lg:grid-cols-[1fr_360px]">
      <article>
        <Link href="/opportunities" className="mb-5 inline-flex items-center gap-1 text-sm font-bold no-underline">
          <Icon name="chevron" size={16} className="rotate-180" />
          {t.pub.heroes.opps.eyebrow}
        </Link>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="font-display mr-1 inline-flex size-11 items-center justify-center rounded-full bg-forest-500 text-sm font-extrabold text-terracotta-300" aria-hidden="true">
            {o.organisationName.slice(0, 1).toUpperCase()}
          </span>
          <Badge tone="green">{t.labels.opportunityType[o.type] ?? o.type}</Badge>
          <Badge>{t.labels.level[o.level] ?? o.level}</Badge>
          {o.remote && <Badge tone="green">{t.common.remote}</Badge>}
        </div>
        <PageHeader title={o.title} intro={`${o.organisationName}${o.locationText ? ` · ${o.locationText}` : ''}${o.country ? ` · ${o.country}` : ''}`} />
        {o.closed && (
          <div className="mb-4">
            <Alert tone="warn">{s.closedNote}</Alert>
          </div>
        )}
        <div className="mb-6 flex flex-col gap-2 rounded-3xl bg-white p-5">
          <Deadline deadline={o.deadline} rolling={o.rolling} />
          <TrustBadge level={o.sourceTrustLevel} verifiedAt={o.verifiedAt} />
          <PillarChips ids={o.pillarIds} pillars={pillars} />
        </div>
        <h2 className="display mb-3 mt-8 text-lg">{s.description}</h2>
        <div className="whitespace-pre-line text-[1.0625rem] leading-relaxed">{o.description}</div>
        {o.eligibility && (
          <>
            <h2 className="display mb-3 mt-8 text-lg">{s.eligibility}</h2>
            <div className="whitespace-pre-line leading-relaxed">{o.eligibility}</div>
          </>
        )}
        {o.contact && (
          <p className="mt-6">
            <span className="font-semibold">{s.contact}: </span>
            {o.contact}
          </p>
        )}
        {o.verification.length > 0 && (
          <section className="mt-10 rounded-[2rem] border border-green-100 bg-green-50 p-6">
            <h2 className="mb-2 flex items-center gap-2 font-bold">
              <Icon name="shield" className="text-green-700" />
              {s.checksTitle}
            </h2>
            <ul className="space-y-1 text-sm">
              {o.verification.map((v) => (
                <li key={v} className="flex gap-2">
                  <Icon name="check" size={18} className="shrink-0 text-green-700" />
                  {v}
                </li>
              ))}
            </ul>
          </section>
        )}
        {me && deadlinePassed && (
          <section id="outcome" className="mt-8">
            <OutcomeForm id={o.id} current={o.myOutcome} />
          </section>
        )}
        <div className="mt-8">{me && <ReportForm id={o.id} />}</div>
      </article>
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <Card className="border-t-[6px] border-t-terracotta-500">
          <OppActions o={{ id: o.id, slug: o.slug, saved: o.saved, officialUrl: o.officialUrl, closed: o.closed }} signedIn={!!me} />
        </Card>
      </aside>
    </div>
  );
}
