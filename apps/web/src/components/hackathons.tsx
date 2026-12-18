import Link from 'next/link';
import { t } from '@/i18n';
import { dateTime, dayBlock, rwf } from '@/lib/format';
import { Badge, Card, btn } from '@/components/ui';
import { Icon } from '@/components/icons';
import { WebinarTime } from '@/components/webinars';
import type { EventCard } from '@/lib/types';

/**
 * A hackathon card: dates, team size, project deadline and whether prizes are announced.
 * Prize amounts are never shown here: only on the hackathon page, and only when staff enter them.
 */
export function HackathonItem({ e, past }: { e: EventCard; past?: boolean }) {
  const h = t.community.hackathons;
  const d = dayBlock(e.startsAt);
  const x = e.hackathon;
  return (
    <Card as="li" className="lift relative flex flex-col gap-4">
      <div className="flex items-start gap-4">
        <span className="flex w-14 shrink-0 flex-col items-center rounded-2xl bg-terracotta-500 py-2 text-forest-900" aria-hidden="true">
          <span className="display text-xl leading-none">{d.day}</span>
          <span className="mt-1 text-xs font-bold uppercase">{d.month}</span>
        </span>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Badge tone="terracotta" icon="rocket">{t.labels.eventType.hackathon}</Badge>
          {e.audience === 'members' && <Badge tone="forest">{t.pub.events.membersOnly}</Badge>}
          {e.myStatus && <Badge tone="green" icon="check">{t.labels.regStatus[e.myStatus] ?? e.myStatus}</Badge>}
        </div>
      </div>
      <h3 className="text-lg font-bold leading-snug">
        <Link href={`/events/${e.slug}`} aria-label={h.openLabel(e.title)} className="text-forest-500 after:absolute after:inset-0 after:rounded-3xl after:content-['']">
          {e.title}
        </Link>
      </h3>
      {e.summary && <p className="text-sm text-sage-700">{e.summary}</p>}
      {past ? (
        <p className="text-sm font-semibold text-sage-600">{dateTime(e.startsAt)}</p>
      ) : (
        <WebinarTime at={e.startsAt} />
      )}
      <ul className="grid gap-1.5 text-sm text-sage-700">
        {x?.teamSizeMax != null && (
          <li className="flex items-center gap-2">
            <Icon name="users" size={16} className="shrink-0 text-green-600" />
            {h.teamSize(x.teamSizeMax)}
          </li>
        )}
        {!past && x?.submissionClosesAt && (
          <li className="flex items-center gap-2">
            <Icon name="clock" size={16} className="shrink-0 text-green-600" />
            {h.submissionsClose(dateTime(x.submissionClosesAt))}
          </li>
        )}
        <li className="flex items-center gap-2">
          <Icon name="award" size={16} className="shrink-0 text-green-600" />
          {past ? (x?.hasResults ? h.resultsOut : h.resultsSoon) : x?.hasPrizes ? h.prizesSet : h.prizesLater}
        </li>
      </ul>
      {!past && (
        <div className="relative z-10 mt-auto flex items-center justify-between gap-3 border-t border-forest-100/70 pt-3">
          <span className="tabular display text-lg text-forest-900">
            <span className="sr-only">{t.pub.events.price}: </span>
            {e.priceRwf > 0 ? rwf(e.priceRwf) : t.common.free}
          </span>
          <Link href={`/events/${e.slug}#register`} aria-label={t.listings.webinars.registerLabel(e.title)} className={btn('primary', '!min-h-11')}>
            {t.listings.webinars.register}
          </Link>
        </div>
      )}
    </Card>
  );
}
