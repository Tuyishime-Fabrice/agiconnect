import Link from 'next/link';
import { t } from '@/i18n';
import { dateTime, dayBlock, rwf } from '@/lib/format';
import { Badge, Card, btn, cx } from '@/components/ui';
import { Icon } from '@/components/icons';
import { LocalTime } from '@/components/local-time';
import type { EventCard, Speaker } from '@/lib/types';

/** A speaker's photo, or their initial on forest when there is no photo. Photos are small and lazy. */
export function SpeakerAvatar({ s, size = 44 }: { s: Speaker; size?: number }) {
  return s.photoUrl ? (
    <img src={s.photoUrl} alt="" width={size} height={size} loading="lazy" decoding="async" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span className="font-display inline-flex shrink-0 items-center justify-center rounded-full bg-forest-500 font-extrabold text-terracotta-300" style={{ width: size, height: size }} aria-hidden="true">
      {s.name.slice(0, 1).toUpperCase()}
    </span>
  );
}

function SpeakerLine({ s }: { s: Speaker }) {
  return (
    <li className="flex items-center gap-3">
      <SpeakerAvatar s={s} />
      <p className="min-w-0 text-sm">
        <span className="block font-bold text-forest-900">{s.name}</span>
        <span className="block text-sage-600">
          {[t.listings.roles[s.role] ?? null, s.title].filter(Boolean).join(', ')}
        </span>
      </p>
    </li>
  );
}

/** Kigali time first, then the visitor's own time when it differs. */
export function WebinarTime({ at, className }: { at: string; className?: string }) {
  return (
    <p className={cx('text-sm', className)}>
      <span className="flex items-center gap-1 font-semibold text-forest-500">
        <Icon name="calendar" size={16} className="shrink-0" />
        {t.listings.time.kigali(dateTime(at))}
      </span>
      <LocalTime at={at} className="mt-0.5 block pl-5 text-sage-600" />
    </p>
  );
}

/** An upcoming webinar: speakers with photo and role, language, price, both times and Register. */
export function WebinarItem({ e }: { e: EventCard }) {
  const w = t.listings.webinars;
  const d = dayBlock(e.startsAt);
  return (
    <Card as="li" className="lift relative flex flex-col gap-4">
      <div className="flex items-start gap-4">
        <span className="flex w-14 shrink-0 flex-col items-center rounded-2xl bg-terracotta-500 py-2 text-forest-900" aria-hidden="true">
          <span className="display text-xl leading-none">{d.day}</span>
          <span className="mt-1 text-xs font-bold uppercase">{d.month}</span>
        </span>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {e.language && <Badge tone="green" icon="globe">{e.language}</Badge>}
          {e.audience === 'members' && <Badge tone="forest">{t.pub.events.membersOnly}</Badge>}
          {e.myStatus && <Badge tone="green" icon="check">{t.labels.regStatus[e.myStatus] ?? e.myStatus}</Badge>}
        </div>
      </div>
      <h3 className="text-lg font-bold leading-snug">
        <Link href={`/events/${e.slug}`} className="text-forest-500 after:absolute after:inset-0 after:rounded-3xl after:content-['']">
          {e.title}
        </Link>
      </h3>
      <WebinarTime at={e.startsAt} />
      {!!e.speakers?.length && (
        <ul className="grid gap-3" aria-label={t.pub.events.speakers}>
          {e.speakers.slice(0, 3).map((s) => (
            <SpeakerLine key={s.id} s={s} />
          ))}
        </ul>
      )}
      <div className="relative z-10 mt-auto flex items-center justify-between gap-3 border-t border-forest-100/70 pt-3">
        <span className="tabular display text-lg text-forest-900">
          <span className="sr-only">{t.pub.events.price}: </span>
          {e.priceRwf > 0 ? rwf(e.priceRwf) : t.common.free}
        </span>
        <Link href={`/events/${e.slug}#register`} aria-label={w.registerLabel(e.title)} className={btn('primary', '!min-h-11')}>
          {w.register}
        </Link>
      </div>
    </Card>
  );
}

function Material({ label, has, open }: { label: string; has?: boolean; open?: boolean }) {
  const w = t.listings.webinars;
  if (!has) return null;
  return (
    <li className={cx('inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold', open ? 'border-green-100 bg-green-50 text-green-700' : 'border-forest-100 bg-paper text-sage-700')}>
      <Icon name={open ? 'check' : 'lock'} size={14} />
      {label}
      <span className="sr-only">: {open ? w.available : w.locked}</span>
    </li>
  );
}

/** A past webinar: what is available (recording, slides, summary), locked or open by the access rule. */
export function PastWebinarItem({ e }: { e: EventCard }) {
  const w = t.listings.webinars;
  const any = e.hasRecording || e.hasSlides || e.hasRecap;
  return (
    <Card as="li" className="lift relative flex flex-col gap-3">
      <p className="text-sm font-semibold text-sage-600">{dateTime(e.startsAt)}</p>
      <h3 className="text-lg font-bold leading-snug">
        <Link href={`/events/${e.slug}`} aria-label={w.openLabel(e.title)} className="text-forest-500 after:absolute after:inset-0 after:rounded-3xl after:content-['']">
          {e.title}
        </Link>
      </h3>
      {!!e.speakers?.length && <p className="text-sm text-sage-700">{e.speakers.map((s) => s.name).join(', ')}</p>}
      {any ? (
        <ul className="mt-auto flex flex-wrap gap-2 border-t border-forest-100/70 pt-3">
          <Material label={w.recording} has={e.hasRecording} open={e.materialsOpen} />
          <Material label={w.slides} has={e.hasSlides} open={e.materialsOpen} />
          <Material label={w.summary} has={e.hasRecap} open={e.materialsOpen} />
        </ul>
      ) : (
        <p className="mt-auto border-t border-forest-100/70 pt-3 text-sm text-sage-600">{w.nothingYet}</p>
      )}
    </Card>
  );
}
