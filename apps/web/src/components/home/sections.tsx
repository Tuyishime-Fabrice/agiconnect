import Link from 'next/link';
import type { CSSProperties } from 'react';
import { t } from '@/i18n';
import { Icon } from '@/components/icons';
import { Asterisk, DisplayHeading, Picture, Star, pillarAccent } from '@/components/brand';
import { RowArrows } from './row-arrows';
import { date, dateTime, daysUntil, hours, rwf } from '@/lib/format';
import type { Pillar } from '@/lib/types';
import { PillarChip } from '@/components/ui';

const h = t.pub.home;

/** Six pillars as a numbered list. The photo beside it follows the pillar under the pointer, focus or, on phones, the scroll. */
export function PillarsSection({ pillars, lowData }: { pillars: Pillar[]; lowData: boolean }) {
  return (
    <section className="curve relative mx-2 bg-paper px-5 py-16 text-navy-500 sm:mx-4 sm:px-8 lg:py-24" aria-labelledby="pillars-title">
      <div data-pillars data-active="0" className="mx-auto grid max-w-6xl items-start gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
        <div>
          <p className="eyebrow text-teal-700">{t.nav.public.pillars}</p>
          <DisplayHeading id="pillars-title" before={h.pillarsBefore} highlight={h.pillarsHighlight} className="mt-3 text-3xl text-navy-900 sm:text-4xl" />
          <p className="mt-4 max-w-md text-slate-700">{h.pillarsIntro}</p>
          <ol className="mt-8 space-y-3" data-stagger>
            {pillars.map((p, i) => (
              <li key={p.id}>
                <Link
                  href={`/pillars/${p.slug}`}
                  data-pillar-row={i}
                  className="pillar-row group flex min-h-16 items-center gap-4 rounded-full border-2 border-navy-500/15 bg-white px-3 py-2 pr-5 text-navy-900 no-underline transition-colors hover:no-underline"
                  style={{ '--accent': pillarAccent[p.slug] ?? 'var(--color-gold-500)' } as CSSProperties}
                >
                  <span className="pillar-num font-display inline-flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-extrabold">{String(i + 1).padStart(2, '0')}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold leading-snug">{p.name}</span>
                    <span className="pillar-desc block text-sm text-slate-600">{p.description}</span>
                  </span>
                  <Icon name="chevron" size={20} className="shrink-0 transition-transform group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ol>
        </div>
        {!lowData && (
          <div className="relative lg:sticky lg:top-28">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-navy-500" data-unmask>
              {pillars.map((p, i) => (
                <Picture
                  key={p.id}
                  src={`/img/pillars/${p.slug}`}
                  widths={[480, 800, 1200]}
                  sizes="(min-width: 1024px) 34rem, 92vw"
                  alt={h.pillarAlt(p.name)}
                  width={1600}
                  height={1200}
                  className="pillar-img absolute inset-0"
                  imgClassName="h-full w-full object-cover"
                />
              ))}
            </div>
            <div className="-mt-10 ml-auto mr-4 grid max-w-[18rem] grid-cols-[1fr_auto] items-stretch gap-3 sm:mr-8">
              <Link href="/pillars" className="btn-pill btn-gold relative z-10 !rounded-3xl !px-5 !py-4 font-display text-sm">
                {h.pillarsCta}
                <Icon name="chevron" size={18} />
              </Link>
            </div>
            <Asterisk className="absolute -right-3 -top-6 size-16 text-gold-500 sm:-right-6" />
          </div>
        )}
      </div>
    </section>
  );
}

/** Moving strip: the tagline, separated by gold stars. Duplicated once for a seamless loop; the copy is hidden from screen readers. */
export function Marquee() {
  const items = h.marquee;
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center gap-8 pr-8" aria-hidden={hidden || undefined}>
      {[...items, ...items].map((w, i) => (
        <li key={`${w}-${i}`} className="flex items-center gap-8">
          <span className="font-display whitespace-nowrap text-2xl font-extrabold text-white sm:text-4xl">{w}</span>
          <Star className="size-6 text-gold-500 sm:size-8" />
        </li>
      ))}
    </ul>
  );
  return (
    <section className="marquee overflow-hidden border-y border-white/10 py-8 sm:py-10" aria-label={t.common.tagline}>
      <div className="marquee-track">
        {row(false)}
        {row(true)}
      </div>
    </section>
  );
}

export interface UpcomingEvent {
  slug: string;
  title: string;
  startsAt: string;
  type: string;
  priceRwf: number;
  venue: string | null;
  cpdMinutes: number;
}

/** Coming up: event cards in the rounded "experts" card style, on a dark panel. */
export function EventsSection({ events }: { events: UpcomingEvent[] }) {
  if (!events.length) return null;
  return (
    <section className="mx-2 sm:mx-4" aria-labelledby="events-title">
      <div className="glow curve relative mx-auto max-w-6xl overflow-hidden bg-navy-500 px-5 py-14 sm:px-10 lg:py-16" style={{ '--glow-x': '100%', '--glow-y': '0%' } as CSSProperties}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <DisplayHeading id="events-title" before={h.eventsBefore} highlight={h.eventsHighlight} className="text-3xl sm:text-4xl" />
          <Link href="/events" className="btn-pill btn-outline-light">
            {h.eventsAll}
            <Icon name="chevron" size={18} />
          </Link>
        </div>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-stagger>
          {events.map((e) => (
            <li key={e.slug}>
              <Link href={`/events/${e.slug}`} className="lift flex h-full flex-col rounded-[1.5rem] bg-white p-5 text-navy-900 no-underline hover:no-underline">
                <span className="flex items-center gap-3">
                  <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-gold-500 text-navy-900 ring-4 ring-gold-100">
                    <Icon name="calendar" size={20} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-bold uppercase tracking-wide text-teal-700">{t.labels.eventType[e.type] ?? e.type}</span>
                    <span className="block text-sm font-semibold text-slate-700">{dateTime(e.startsAt)}</span>
                  </span>
                </span>
                <span className="font-display mt-4 block text-base font-bold leading-snug">{e.title}</span>
                <span className="mt-auto flex flex-wrap gap-x-3 gap-y-1 pt-4 text-sm text-slate-600">
                  <span className="tabular font-bold text-navy-900">{e.priceRwf > 0 ? rwf(e.priceRwf) : t.common.free}</span>
                  {!!e.cpdMinutes && <span>{t.pub.events.cpd(hours(e.cpdMinutes))}</span>}
                  {e.venue && <span className="truncate">{e.venue}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export interface OpenOpportunity {
  slug: string;
  title: string;
  organisationName: string;
  type: string;
  deadline: string | null;
  verifiedAt: string | null;
}

/** "Every opportunity is checked by a person", with a swipeable row of real open opportunities. */
export function TrustSection({ open }: { open: OpenOpportunity[] }) {
  return (
    <section className="px-5 py-20 sm:px-8 lg:py-24" aria-labelledby="trust-title">
      <div className="mx-auto max-w-6xl">
        <div className="grid items-end gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="eyebrow flex items-center gap-2 text-gold-300">
              <Icon name="shield" size={18} />
              {h.openNow}
            </p>
            <DisplayHeading id="trust-title" before={h.trustBefore} highlight={h.trustHighlight} className="mt-3 text-3xl sm:text-4xl" />
          </div>
          <div>
            <p className="text-white/80">{h.trustBody}</p>
            <Link href="/opportunities" className="btn-pill btn-gold mt-5">
              {h.trustCta}
              <Icon name="chevron" size={18} />
            </Link>
          </div>
        </div>
        {open.length > 0 && (
          <div className="mt-10">
            <ul id="open-row" className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-4 sm:-mx-8 sm:scroll-px-8 sm:px-8" data-stagger>
              {open.map((o) => {
                const n = o.deadline ? daysUntil(o.deadline) : null;
                return (
                  <li key={o.slug} className="w-[82%] shrink-0 snap-start sm:w-[22rem]">
                    <Link href={`/opportunities/${o.slug}`} className="lift glass flex h-full flex-col rounded-[1.5rem] p-5 text-white no-underline hover:no-underline">
                      <span className="flex items-center gap-3">
                        <span className="font-display inline-flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-gold-500 text-sm font-extrabold text-gold-300" aria-hidden="true">
                          {o.organisationName.slice(0, 1).toUpperCase()}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-bold">{o.organisationName}</span>
                          <span className="block text-sm text-white/70">{t.labels.opportunityType[o.type] ?? o.type}</span>
                        </span>
                      </span>
                      <span className="mt-4 block font-semibold leading-snug text-white">{o.title}</span>
                      <span className="mt-auto block pt-4 text-sm">
                        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          {o.verifiedAt && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-green-500 px-2 py-0.5 text-xs font-bold text-white">
                              <Icon name="check" size={14} />
                              {h.checked}
                            </span>
                          )}
                          <span className="text-white/75">{n == null ? t.common.rolling : `${t.common.daysLeft(n)} (${date(o.deadline)})`}</span>
                        </span>
                        {o.verifiedAt && <span className="mt-1.5 block text-xs text-white/75">{h.checkedBy(date(o.verifiedAt))}</span>}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <RowArrows target="open-row" prev={h.rowPrev} next={h.rowNext} />
          </div>
        )}
      </div>
    </section>
  );
}

export interface PartnerItem {
  name: string;
  slug: string;
  website: string | null;
  logoUrl: string | null;
}

export function PartnersSection({ partners }: { partners: PartnerItem[] }) {
  if (!partners.length) return null;
  return (
    <section className="px-5 pb-16 sm:px-8" aria-labelledby="partners-title">
      <div className="mx-auto max-w-6xl border-t border-white/10 pt-12">
        <h2 id="partners-title" className="eyebrow text-center text-white/75">
          {h.partnersTitle}
        </h2>
        <ul className="mt-6 flex flex-wrap items-center justify-center gap-3" data-stagger>
          {partners.map((p) => (
            <li key={p.slug} className="rounded-full bg-white px-5 py-3 text-sm font-bold text-navy-900">
              {p.logoUrl ? <img src={p.logoUrl} alt={p.name} className="keep h-7 w-auto" loading="lazy" /> : p.name}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Ready to start: a professional pointing at the Join free button. */
export function ClosingSection({ lowData }: { lowData: boolean }) {
  return (
    <section className="relative overflow-hidden px-5 pt-10 sm:px-8" aria-labelledby="closing-title">
      <div className="mx-auto grid max-w-6xl items-end gap-6 md:grid-cols-[1.1fr_1fr]">
        <div className="pb-2 md:self-center md:pb-24">
          <DisplayHeading id="closing-title" before={h.finalBefore} highlight={h.finalHighlight} className="text-4xl sm:text-5xl" />
          <p className="mt-4 max-w-md text-white/80">{h.finalBody}</p>
          <div className="mt-6 inline-flex flex-wrap items-center gap-3 rounded-full border border-white/15 bg-white/5 p-2 pl-4">
            {/* A label, not a field: the clock icon and bold text keep it from reading as an email box. */}
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-white">
              <Icon name="clock" size={18} className="text-gold-400" />
              {t.pub.home.how[0].title}
            </span>
            <Link href="/join" className="btn-pill btn-gold">
              {h.ctaJoin}
            </Link>
          </div>
        </div>
        {!lowData && (
          <div className="relative mx-auto -mb-2 w-full max-w-[19rem] sm:max-w-sm md:mr-0 md:max-w-[26rem]" data-unmask>
            <div className="arch absolute inset-x-[12%] bottom-0 top-[12%] bg-gold-500/90" aria-hidden="true" />
            <Picture src="/img/closing" widths={[360, 540, 720, 1080]} sizes="(min-width: 768px) 28rem, 80vw" alt={h.closingAlt} width={1320} height={1760} className="relative block" imgClassName="h-auto w-full" />
            <Star className="absolute left-2 top-[20%] size-8 text-gold-500" />
          </div>
        )}
      </div>
    </section>
  );
}

interface CommunityCard {
  name: string;
  role: string;
  quote: string;
  pillar: Pillar | undefined;
  photo?: string;
  placeholder: boolean;
}

/**
 * Meet the community: member cards in the arch photo style. Real stories come from h.communityStories (added only
 * with the member's consent). Until there are any, the demo site shows clearly marked placeholders and production
 * leaves the section out, so no invented person or quote ever reaches a real visitor.
 */
export function CommunitySection({ pillars, demo }: { pillars: Pillar[]; demo: boolean }) {
  const real: CommunityCard[] = h.communityStories.map((x) => ({ ...x, pillar: pillars.find((p) => p.slug === x.pillarSlug), placeholder: false }));
  const cards: CommunityCard[] = real.length
    ? real
    : demo
      ? pillars.slice(0, 4).map((p) => ({ name: h.communityPlaceholderName, role: h.communityPlaceholderRole, quote: h.communityPlaceholderQuote, pillar: p, placeholder: true }))
      : [];
  if (!cards.length) return null;
  const placeholders = cards.some((c) => c.placeholder);
  return (
    <section className="px-5 py-20 sm:px-8 lg:py-24" aria-labelledby="community-title">
      <div className="mx-auto max-w-6xl">
        <DisplayHeading id="community-title" before={h.communityBefore} highlight={h.communityHighlight} className="text-3xl sm:text-4xl" />
        <p className="mt-4 max-w-xl text-white/80">{h.communityIntro}</p>
        {placeholders && (
          <p className="mt-3 inline-flex max-w-xl items-start gap-2 rounded-2xl border border-gold-500/40 px-4 py-2 text-sm text-gold-200">
            <Icon name="info" size={18} className="mt-0.5 shrink-0" />
            {h.communityPlaceholderNote}
          </p>
        )}
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-stagger>
          {cards.map((c, i) => (
            <li key={`${c.name}-${i}`} className="flex h-full flex-col rounded-[1.5rem] bg-white p-5 text-navy-900">
              <div className="flex items-end gap-4">
                <div className="arch relative flex h-28 w-20 shrink-0 items-end justify-center overflow-hidden bg-gold-500" aria-hidden={c.placeholder || undefined}>
                  {c.photo ? (
                    <img src={c.photo} alt="" width={160} height={224} loading="lazy" decoding="async" className="h-full w-full object-cover object-top" />
                  ) : (
                    <Icon name="user" size={40} className="mb-4 text-navy-900/80" />
                  )}
                </div>
                <div className="min-w-0 pb-1">
                  {c.placeholder && <span className="mb-2 inline-flex rounded-full border border-gold-500 px-2 py-0.5 text-[11px] font-bold text-navy-900">{h.communityPlaceholderBadge}</span>}
                  <p className="font-display font-bold leading-snug">{c.name}</p>
                  <p className="text-sm text-slate-600">{c.role}</p>
                </div>
              </div>
              {c.pillar && (
                <span className="mt-4">
                  <PillarChip pillar={c.pillar} />
                </span>
              )}
              <blockquote className="mt-3 text-sm leading-relaxed text-slate-700">{c.quote}</blockquote>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export interface PlanTier {
  key: string;
  name: string;
  eligibility: string;
  priceRwf: number;
  benefits: string[];
  isFree: boolean;
  selfCheckout: boolean;
}

/** Free vs Member: the two plans most visitors choose between, read from the same tier data as /membership. */
export function PlansSection({ tiers }: { tiers: PlanTier[] }) {
  const free = tiers.find((x) => x.isFree);
  const member = tiers.find((x) => x.key === 'member');
  if (!free || !member) return null;
  const price = member.selfCheckout && member.priceRwf > 0 ? rwf(member.priceRwf) : null;
  const tick = (b: string, dark: boolean) => (
    <li key={b} className="flex gap-2">
      <span className={dark ? 'mt-0.5 text-gold-400' : 'mt-0.5 text-green-600'}>
        <Icon name="check" size={18} />
      </span>
      {b}
    </li>
  );
  return (
    <section className="px-5 pb-16 sm:px-8" aria-labelledby="plans-title">
      <div className="mx-auto max-w-4xl">
        <DisplayHeading id="plans-title" before={h.plansBefore} highlight={h.plansHighlight} className="text-center text-3xl sm:text-4xl" />
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          <li className="flex h-full flex-col rounded-[1.5rem] bg-white p-6 text-navy-900">
            <p className="text-xs font-bold uppercase tracking-wide text-teal-700">{h.plansPlan(free.name)}</p>
            <h3 className="font-display mt-1 text-2xl font-extrabold text-navy-900">{h.plansFreeTitle}</h3>
            {free.eligibility && (
              <p className="mt-1 text-sm text-slate-600">
                {h.plansFor}: {free.eligibility}
              </p>
            )}
            <ul className="mt-4 space-y-2 text-sm text-slate-700">{(free.benefits.length ? free.benefits : h.plansFreeFallback).map((b) => tick(b, false))}</ul>
            <div className="mt-auto pt-6">
              <Link href="/join" className="btn-pill btn-outline-navy">
                {t.common.joinFree}
              </Link>
            </div>
          </li>
          <li className="flex h-full flex-col rounded-[1.5rem] border border-white/10 bg-navy-500 p-6 text-white">
            <p className="text-xs font-bold uppercase tracking-wide text-gold-300">{h.plansPlan(member.name)}</p>
            <h3 className="font-display tabular mt-1 text-2xl font-extrabold text-white">{price ?? h.plansPriceSoon}</h3>
            {price && <p className="text-sm font-semibold text-white/75">{t.pub.membership.perYear}</p>}
            {member.eligibility && (
              <p className="mt-1 text-sm text-white/75">
                {h.plansFor}: {member.eligibility}
              </p>
            )}
            <ul className="mt-4 space-y-2 text-sm text-white/90">{member.benefits.map((b) => tick(b, true))}</ul>
            <div className="mt-auto pt-6">
              <Link href="/membership" className="btn-pill btn-gold">
                {h.plansSeeMembership}
                <Icon name="chevron" size={18} />
              </Link>
            </div>
          </li>
        </ul>
      </div>
    </section>
  );
}
