import Link from 'next/link';
import { t } from '@/i18n';
import { Icon } from '@/components/icons';
import { DisplayHeading } from '@/components/brand';
import { cx } from '@/components/ui';
import { NewsletterForm } from '@/components/newsletter-form';

/** Content managed in admin (Team, FAQ, numbers). Everything here renders nothing when there is nothing real to show. */

export interface FaqEntry {
  id: string;
  question: string;
  answer: string;
}
export interface TeamEntry {
  id: string;
  name: string;
  role: string;
  bio: string;
  photoUrl: string | null;
}
export interface Numbers {
  visible: boolean;
  members?: number;
  events?: number;
  partners?: number;
}

/** Splits a title around its highlighted words for DisplayHeading. */
export function split(title: string, highlight: string) {
  const i = title.indexOf(highlight);
  if (i < 0) return { before: title };
  return { before: title.slice(0, i).trim() || undefined, highlight, after: title.slice(i + highlight.length).trim() || undefined };
}

/** Accordion of questions. Native details elements: keyboard and screen reader friendly, no JavaScript. */
export function FaqList({ items, tone = 'light' }: { items: FaqEntry[]; tone?: 'light' | 'dark' }) {
  const dark = tone === 'dark';
  return (
    <div className="space-y-3">
      {items.map((f) => (
        <details
          key={f.id}
          className={cx(
            'group rounded-3xl p-5',
            dark ? 'border border-white/10 bg-white/5 open:bg-white/10' : 'border border-forest-100/70 bg-white open:shadow-[0_12px_32px_-24px_rgba(15,46,37,0.4)]',
          )}
        >
          <summary className={cx('flex cursor-pointer list-none items-center justify-between gap-4 font-bold', dark && 'text-white')}>
            {f.question}
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-terracotta-500 text-forest-900 transition-transform group-open:rotate-45" aria-hidden="true">
              <Icon name="plus" size={18} />
            </span>
          </summary>
          <p className={cx('mt-3 whitespace-pre-line', dark ? 'text-white/80' : 'text-sage-600')}>{f.answer}</p>
        </details>
      ))}
    </div>
  );
}

/** Heading on the left, questions on the right. Used on the home page (dark) and the Membership page (light). */
export function FaqSection({ items, tone = 'light', className }: { items: FaqEntry[]; tone?: 'light' | 'dark'; className?: string }) {
  if (!items.length) return null;
  const f = t.site.faq;
  const dark = tone === 'dark';
  return (
    <section className={cx('grid gap-8 lg:grid-cols-[1fr_1.6fr]', className)} aria-labelledby="faq-title">
      <div>
        <p className={cx('eyebrow', dark ? 'text-terracotta-300' : 'text-green-700')}>{f.eyebrow}</p>
        <DisplayHeading id="faq-title" {...split(f.title, f.highlight)} className={cx('mt-2 text-3xl sm:text-4xl', dark && 'text-white')} />
        <p className={cx('mt-4 text-sm', dark ? 'text-white/75' : 'text-sage-600')}>
          {f.more}{' '}
          <Link href="/contact" className={cx('font-semibold underline underline-offset-4', dark ? 'text-white' : 'text-green-600 hover:text-green-700')}>
            {f.contact}
          </Link>
        </p>
      </div>
      <FaqList items={items} tone={tone} />
    </section>
  );
}

function initials(name: string) {
  if (name.startsWith('[')) return null;
  return name
    .split(/\s+/)
    .filter((w) => /^\p{L}/u.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
}

/** Team cards in the arch photo style. A member without a photo gets their initials (or a person icon) in the arch. */
export function TeamSection({ members }: { members: TeamEntry[] }) {
  if (!members.length) return null;
  const s = t.site.team;
  return (
    <section className="mt-16" aria-labelledby="team-title">
      <p className="eyebrow text-green-700">{s.eyebrow}</p>
      <DisplayHeading id="team-title" {...split(s.title, s.highlight)} className="mt-2 text-3xl sm:text-4xl" />
      <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" data-stagger>
        {members.map((m) => {
          const ini = initials(m.name);
          return (
            <li key={m.id} className="flex flex-col rounded-[2rem] border border-forest-100/70 bg-white p-5">
              <div className="arch relative aspect-[4/5] w-full max-w-[11rem] overflow-hidden bg-forest-500">
                {m.photoUrl ? (
                  <img src={m.photoUrl} alt="" className="keep absolute inset-0 h-full w-full object-cover" loading="lazy" decoding="async" />
                ) : (
                  <span className="absolute inset-0 flex items-end justify-center pb-6 text-terracotta-400" aria-hidden="true">
                    {ini ? <span className="font-display text-4xl font-extrabold">{ini}</span> : <Icon name="user" size={56} />}
                  </span>
                )}
              </div>
              <h3 className="font-display mt-5 text-xl font-extrabold text-forest-500">{m.name}</h3>
              <p className="mt-1 text-sm font-semibold text-terracotta-700">{m.role}</p>
              {m.bio && <p className="mt-3 text-sm text-sage-600">{m.bio}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Home page numbers, counted from the database without demo data. Shown only when an admin turns it on. */
export function NumbersSection({ numbers }: { numbers: Numbers }) {
  if (!numbers.visible) return null;
  const s = t.site.numbers;
  const items = [
    [s.members, numbers.members],
    [s.events, numbers.events],
    [s.partners, numbers.partners],
  ] as const;
  return (
    <section className="pb-16" aria-labelledby="numbers-title">
      <div className="wrap">
        <p className="eyebrow text-terracotta-300">{s.eyebrow}</p>
        <DisplayHeading id="numbers-title" {...split(s.title, s.highlight)} className="mt-2 text-3xl text-white sm:text-4xl" />
        <dl className="mt-8 grid gap-4 sm:grid-cols-3">
          {items.map(([label, n]) => (
            <div key={label} className="rounded-[1.5rem] border border-white/10 bg-white/5 p-6">
              <dt className="text-sm font-semibold text-white/75">{label}</dt>
              <dd className="font-display tabular mt-2 text-4xl font-extrabold text-terracotta-400">{(n ?? 0).toLocaleString('en-GB')}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** Home page newsletter block on the forest background: pitch on the left, form on the right. */
export function NewsletterSection() {
  const n = t.site.newsletter;
  return (
    <section className="pb-16" aria-labelledby="newsletter-title">
      <div className="wrap">
        <div className="grid gap-8 rounded-[2rem] border border-white/10 bg-white/5 p-6 sm:p-10 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <p className="eyebrow text-terracotta-300">{n.eyebrow}</p>
            <DisplayHeading id="newsletter-title" {...split(n.title, n.highlight)} className="mt-2 text-3xl text-white sm:text-4xl" />
            <p className="mt-4 max-w-md text-white/80">{n.body}</p>
          </div>
          <NewsletterForm tone="dark" source="home" />
        </div>
      </div>
    </section>
  );
}

/** Home page FAQ on the forest background. */
export function HomeFaq({ items }: { items: FaqEntry[] }) {
  if (!items.length) return null;
  return (
    <div className="wrap pb-16">
      <FaqSection items={items} tone="dark" />
    </div>
  );
}
