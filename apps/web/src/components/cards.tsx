import Link from 'next/link';
import { Badge, Card, Deadline, PillarChips, TrustBadge } from './ui';
import { Icon } from './icons';
import { t } from '@/i18n';
import { dateTime, dayBlock, hours, rwf } from '@/lib/format';
import type { EventCard, OpportunityCard, Pillar } from '@/lib/types';

export function OpportunityItem({ o, pillars }: { o: OpportunityCard; pillars: Pillar[] }) {
  return (
    <Card as="li" className="lift relative flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className="font-display inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-forest-500 text-sm font-extrabold text-terracotta-300" aria-hidden="true">
          {o.organisationName.slice(0, 1).toUpperCase()}
        </span>
        <p className="min-w-0 text-sm">
          <span className="block truncate font-bold text-forest-500">{o.organisationName}</span>
          {o.locationText && <span className="block truncate text-sage-600">{o.locationText}</span>}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="green">{t.labels.opportunityType[o.type] ?? o.type}</Badge>
        {o.remote && <Badge tone="green">{t.common.remote}</Badge>}
        {o.hybrid && <Badge tone="green">{t.listings.card.hybrid}</Badge>}
        {o.pay === 'paid' && <Badge tone="terracotta" icon="check">{t.listings.card.paid}</Badge>}
        {o.saved && <Badge tone="green" icon="bookmark">{t.common.saved}</Badge>}
      </div>
      <h3 className="text-lg font-bold leading-snug">
        <Link href={`/opportunities/${o.slug}`} className="text-forest-500 after:absolute after:inset-0 after:rounded-3xl after:content-['']">
          {o.title}
        </Link>
      </h3>
      <div className="mt-auto flex flex-col gap-2 border-t border-forest-100/70 pt-3">
        <Deadline deadline={o.deadline} rolling={o.rolling} />
        <TrustBadge level={o.sourceTrustLevel} verifiedAt={o.verifiedAt} />
        <PillarChips ids={o.pillarIds} pillars={pillars} />
        {o.reason && <Reason text={o.reason} />}
      </div>
    </Card>
  );
}

export function EventItem({ e, pillars }: { e: EventCard; pillars: Pillar[] }) {
  const d = dayBlock(e.startsAt);
  return (
    <Card as="li" className="lift relative flex flex-col gap-3">
      <div className="flex items-start gap-4">
        <span className="flex w-14 shrink-0 flex-col items-center rounded-2xl bg-terracotta-500 py-2 text-forest-900" aria-hidden="true">
          <span className="display text-xl leading-none">{d.day}</span>
          <span className="mt-1 text-xs font-bold uppercase">{d.month}</span>
        </span>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Badge tone="green">{t.labels.eventType[e.type] ?? e.type}</Badge>
          {e.audience === 'members' && <Badge tone="forest">{t.pub.events.membersOnly}</Badge>}
          {e.myStatus && <Badge tone="green" icon="check">{t.labels.regStatus[e.myStatus] ?? e.myStatus}</Badge>}
        </div>
      </div>
      <h3 className="text-lg font-bold leading-snug">
        <Link href={`/events/${e.slug}`} className="text-forest-500 after:absolute after:inset-0 after:rounded-3xl after:content-['']">
          {e.title}
        </Link>
      </h3>
      <p className="flex items-center gap-1 text-sm font-semibold text-forest-500">
        <Icon name="calendar" size={16} />
        {dateTime(e.startsAt)}
      </p>
      {e.venue && (
        <p className="flex items-center gap-1 text-sm text-sage-600">
          <Icon name="pin" size={16} />
          {e.venue}
        </p>
      )}
      <p className="mt-auto flex flex-wrap gap-x-3 border-t border-forest-100/70 pt-3 text-sm text-sage-600">
        <span className="tabular font-bold text-forest-500">{e.priceRwf > 0 ? rwf(e.priceRwf) : t.common.free}</span>
        {!!e.cpdMinutes && <span>{t.pub.events.cpd(hours(e.cpdMinutes))}</span>}
        {e.seatsLeft != null && e.seatsLeft <= 20 && <span className="font-semibold text-red-700">{t.pub.events.seatsLeft(e.seatsLeft)}</span>}
      </p>
      <PillarChips ids={e.pillarIds} pillars={pillars} />
      {e.reason && <Reason text={e.reason} />}
    </Card>
  );
}

/** "Why am I seeing this" line on every recommended card (build prompt 2.6). */
export function Reason({ text }: { text: string }) {
  return (
    <p className="flex items-start gap-1 text-xs text-sage-500">
      <Icon name="info" size={14} className="mt-0.5 shrink-0" />
      <span>
        <span className="sr-only">{t.common.whyThis} </span>
        {text}
      </span>
    </p>
  );
}

export function Grid({ children }: { children: React.ReactNode }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-stagger>
      {children}
    </ul>
  );
}
