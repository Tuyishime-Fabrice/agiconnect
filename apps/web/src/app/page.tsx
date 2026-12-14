import Link from 'next/link';
import { redirect } from 'next/navigation';
import { t } from '@/i18n';
import { api, getMe, getPillars } from '@/lib/server-api';
import { Card, LinkButton, Section } from '@/components/ui';
import { Icon } from '@/components/icons';
import { dateTime, rwf } from '@/lib/format';

interface Landing {
  counts: { members: number; opportunities: number };
  upcoming: { slug: string; title: string; startsAt: string; type: string; priceRwf: number }[];
}

export default async function Landing() {
  const me = await getMe();
  if (me?.onboarded) redirect('/home');
  const [data, pillars, partners] = await Promise.all([
    api<Landing>('/landing'),
    getPillars(),
    api<{ name: string; slug: string; website: string | null; logoUrl: string | null }[]>('/partners'),
  ]);
  const h = t.pub.home;
  return (
    <>
      <section className="-mx-4 -mt-6 mb-10 overflow-hidden bg-navy-500 px-4 pb-12 pt-10 text-white sm:-mt-8 sm:rounded-b-3xl">
        <div className="mx-auto grid max-w-6xl items-center gap-8 md:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="mb-3 text-sm font-semibold italic text-green-200">{t.common.tagline}</p>
            <h1 className="text-3xl font-bold leading-tight text-white sm:text-4xl">{h.heroTitle}</h1>
            <p className="mt-4 max-w-xl text-lg text-white/85">{h.heroBody}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <LinkButton href="/join">{h.ctaJoin}</LinkButton>
              <Link href="/membership" className="inline-flex min-h-11 items-center rounded-lg border border-white/40 px-4 font-semibold text-white no-underline hover:bg-white/10 hover:no-underline">
                {h.ctaMembership}
              </Link>
            </div>
            <p className="tabular mt-6 text-sm text-white/75">{h.counts(data.counts.members, data.counts.opportunities)}</p>
          </div>
          {/* Rising bars motif from the logo, drawn in CSS so it costs no image download. */}
          <div aria-hidden="true" className="decorative relative hidden h-56 items-end justify-center gap-4 md:flex">
            {[
              ['h-20', 'bg-blue-500'],
              ['h-32', 'bg-teal-500'],
              ['h-44', 'bg-green-500'],
              ['h-52', 'bg-gold-500'],
            ].map(([hh, c]) => (
              <span key={c} className={`${hh} ${c} w-12 rounded-t-md`} />
            ))}
          </div>
        </div>
      </section>

      <Section title={h.pillarsTitle}>
        <p className="-mt-2 mb-4 text-slate-600">{h.pillarsIntro}</p>
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {pillars.map((p) => (
            <li key={p.id}>
              <Link href={`/pillars/${p.slug}`} className="flex h-full flex-col gap-2 rounded-xl border border-slate-100 bg-white p-4 text-navy-500 no-underline shadow-sm hover:border-blue-200 hover:no-underline">
                <span className="inline-flex size-10 items-center justify-center rounded-lg" style={{ backgroundColor: `${p.colour}1A`, color: p.colour }}>
                  <Icon name={p.icon} size={22} />
                </span>
                <span className="font-bold">{p.name}</span>
                <span className="hidden text-sm text-slate-600 sm:block">{p.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      {data.upcoming.length > 0 && (
        <Section title={h.eventsTitle} action={<Link href="/events">{t.common.seeAll}</Link>}>
          <ul className="grid gap-3 md:grid-cols-3">
            {data.upcoming.map((e) => (
              <Card as="li" key={e.slug}>
                <p className="text-sm font-semibold text-teal-700">{t.labels.eventType[e.type]}</p>
                <Link href={`/events/${e.slug}`} className="mt-1 block font-bold text-navy-500">
                  {e.title}
                </Link>
                <p className="mt-2 text-sm text-slate-600">
                  {dateTime(e.startsAt)} · <span className="tabular">{e.priceRwf ? rwf(e.priceRwf) : t.common.free}</span>
                </p>
              </Card>
            ))}
          </ul>
        </Section>
      )}

      <Section title={h.howTitle}>
        <ol className="grid gap-3 md:grid-cols-3">
          {h.how.map((s, i) => (
            <Card as="li" key={s.title}>
              <span className="mb-2 inline-flex size-8 items-center justify-center rounded-full bg-navy-500 font-bold text-gold-500">{i + 1}</span>
              <p className="font-bold">{s.title}</p>
              <p className="mt-1 text-sm text-slate-600">{s.body}</p>
            </Card>
          ))}
        </ol>
      </Section>

      <section className="mb-10 rounded-2xl border border-green-100 bg-green-50 p-6">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <Icon name="shield" className="text-green-700" />
          {h.trustTitle}
        </h2>
        <p className="mt-2 max-w-3xl text-slate-700">{h.trustBody}</p>
        <LinkButton href="/opportunities" variant="secondary" className="mt-4">
          {h.trustCta}
        </LinkButton>
      </section>

      {partners.length > 0 && (
        <Section title={h.partnersTitle}>
          <ul className="flex flex-wrap gap-3">
            {partners.map((p) => (
              <li key={p.slug} className="rounded-lg border border-slate-100 bg-white px-4 py-3 text-sm font-semibold">
                {p.logoUrl ? <img src={p.logoUrl} alt={p.name} className="keep h-8 w-auto" loading="lazy" /> : p.name}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <section className="rounded-2xl bg-navy-500 p-6 text-center text-white">
        <h2 className="text-2xl font-bold text-white">{h.finalTitle}</h2>
        <p className="mt-1 text-white/80">{h.finalBody}</p>
        <LinkButton href="/join" className="mt-4">
          {h.ctaJoin}
        </LinkButton>
      </section>
    </>
  );
}
