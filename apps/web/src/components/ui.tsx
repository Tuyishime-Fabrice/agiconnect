import Link from 'next/link';
import type { ReactNode, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes, ButtonHTMLAttributes } from 'react';
import { Icon } from './icons';
import { t } from '@/i18n';
import { date, daysUntil } from '@/lib/format';
import type { Pillar } from '@/lib/types';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'forest' | 'accent';
const variants: Record<Variant, string> = {
  // Main action on light backgrounds: green with white text (terracotta is for buttons on dark sections).
  primary: 'bg-green-500 text-white hover:bg-green-600 hover:text-white border-transparent shadow-[0_8px_20px_-12px_rgb(30_127_92/0.8)]',
  forest: 'bg-forest-500 text-white hover:bg-forest-700 hover:text-white border-transparent',
  // Main action on dark backgrounds: terracotta with forest text (never white).
  accent: 'bg-terracotta-500 text-forest-500 hover:bg-terracotta-400 hover:text-forest-500 border-transparent',
  secondary: 'bg-white text-forest-500 border-forest-200 hover:border-forest-500 hover:text-forest-500',
  ghost: 'bg-transparent text-green-600 border-transparent hover:bg-green-50',
  danger: 'bg-red-700 text-white hover:bg-red-800 hover:text-white border-transparent',
};
export const btn = (v: Variant = 'primary', extra = '') =>
  cx('inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-[1.5px] px-5 py-2 text-base font-bold no-underline transition-[transform,background-color,border-color,color] duration-150 hover:no-underline active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100', variants[v], extra);

export function Button({ variant = 'primary', busy, children, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; busy?: boolean }) {
  return (
    <button className={btn(variant, className)} disabled={busy || rest.disabled} aria-busy={busy || undefined} {...rest}>
      {busy && <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function LinkButton({ href, variant = 'primary', children, className }: { href: string; variant?: Variant; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={btn(variant, className)}>
      {children}
    </Link>
  );
}

export function Card({ children, className, as: As = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'li' | 'section' | 'article' }) {
  return <As className={cx('rounded-3xl border border-forest-100/70 bg-white p-5 shadow-[0_1px_2px_rgba(15,46,37,0.04),0_12px_32px_-24px_rgba(15,46,37,0.35)]', className)}>{children}</As>;
}

export function PageHeader({ title, intro, actions, eyebrow }: { title: string; intro?: ReactNode; actions?: ReactNode; eyebrow?: string }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-3xl">
        {eyebrow && <p className="eyebrow mb-2 text-green-700">{eyebrow}</p>}
        <h1 className="display text-[1.6rem] sm:text-4xl">{title}</h1>
        {intro && <p className="mt-3 text-lg text-sage-600">{intro}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Section({ title, action, children, className }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('mb-8', className)}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="display text-lg sm:text-xl">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

type Tone = 'neutral' | 'green' | 'warn' | 'bad' | 'terracotta' | 'forest';
const tones: Record<Tone, string> = {
  neutral: 'bg-sage-50 text-sage-600 border-sage-200',
  green: 'bg-green-50 text-green-700 border-green-100',
  warn: 'bg-terracotta-50 text-terracotta-800 border-terracotta-200',
  bad: 'bg-red-700 text-white border-red-700',
  terracotta: 'bg-terracotta-100 text-forest-500 border-terracotta-200',
  forest: 'bg-forest-500 text-white border-forest-500',
};
export function Badge({ children, tone = 'neutral', icon }: { children: ReactNode; tone?: Tone; icon?: string }) {
  return (
    <span className={cx('inline-flex w-fit items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold', tones[tone])}>
      {icon && <Icon name={icon} size={14} />}
      {children}
    </span>
  );
}

export function PillarChip({ pillar }: { pillar: Pick<Pillar, 'name' | 'colour' | 'icon'> }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-forest-100 bg-white px-2.5 py-0.5 text-xs font-semibold text-forest-500">
      <span style={{ color: pillar.colour }}>
        <Icon name={pillar.icon} size={14} />
      </span>
      {pillar.name}
    </span>
  );
}

export function PillarChips({ ids, pillars }: { ids: string[] | undefined; pillars: Pillar[] }) {
  const list = (ids ?? []).map((id) => pillars.find((p) => p.id === id)).filter(Boolean) as Pillar[];
  if (!list.length) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {list.map((p) => (
        <PillarChip key={p.id} pillar={p} />
      ))}
    </span>
  );
}

/** Verified badge with trust level, never colour alone (build prompt 4.2). */
export function TrustBadge({ level, verifiedAt }: { level: number; verifiedAt: string | null }) {
  if (!verifiedAt) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-1 text-xs font-semibold text-green-700">
      <Icon name="shield" size={16} />
      <span>{t.common.verifiedOn(date(verifiedAt))}</span>
      <span className="font-normal text-sage-500">({t.common.trustLevel(level)})</span>
    </span>
  );
}

export function Deadline({ deadline, rolling }: { deadline: string | null; rolling?: boolean }) {
  if (rolling || !deadline) return <span className="text-sm text-sage-500">{t.common.rolling}</span>;
  const n = daysUntil(deadline);
  const urgent = n <= 7;
  return (
    <span className={cx('inline-flex items-center gap-1 text-sm', urgent ? 'font-semibold text-red-700' : 'text-sage-500')}>
      <Icon name="clock" size={16} />
      {n < 0 ? t.common.closed : `${t.common.daysLeft(n)} (${date(deadline)})`}
    </span>
  );
}

export function Empty({ title, body, action, icon = 'info' }: { title: string; body?: ReactNode; action?: ReactNode; icon?: string }) {
  return (
    <div className="rounded-3xl border border-dashed border-forest-200 bg-white/70 px-6 py-10 text-center">
      <span className="mx-auto mb-3 inline-flex size-14 items-center justify-center rounded-full bg-terracotta-500 text-forest-900">
        <Icon name={icon} size={26} />
      </span>
      <p className="display mx-auto max-w-md text-lg">{title}</p>
      {body && <p className="mx-auto mt-2 max-w-md text-sm text-sage-600">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Alert({ tone = 'info', title, children }: { tone?: 'info' | 'success' | 'error' | 'warn'; title?: string; children?: ReactNode }) {
  const c = {
    info: 'border-green-100 bg-green-50 text-forest-500',
    success: 'border-green-100 bg-green-50 text-green-800',
    error: 'border-red-200 bg-red-50 text-red-800',
    warn: 'border-terracotta-200 bg-terracotta-50 text-forest-500',
  }[tone];
  const icon = { info: 'info', success: 'check', error: 'alert', warn: 'alert' }[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cx('flex gap-3 rounded-2xl border p-4 text-sm', c)}>
      <Icon name={icon} className="mt-0.5 shrink-0" />
      <div>
        {title && <p className="font-semibold">{title}</p>}
        {children}
      </div>
    </div>
  );
}

const inputCls = 'block w-full min-h-12 rounded-2xl border border-forest-200 bg-white px-4 py-2.5 text-base text-forest-500 placeholder:text-sage-500 transition-colors hover:border-forest-300 focus:border-green-500 aria-[invalid=true]:border-red-600';

export function Field({ label, hint, error, children, id }: { label: string; hint?: ReactNode; error?: string; children: ReactNode; id: string }) {
  return (
    <div className="mb-4">
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mb-1 text-sm text-sage-500">
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1 flex items-start gap-1.5 text-sm font-semibold text-red-700">
          <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

export function Input({ label, hint, error, name, id, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode; error?: string; name: string }) {
  const fid = id ?? `f-${name}`;
  return (
    <Field label={label} hint={hint} error={error} id={fid}>
      <input id={fid} name={name} className={inputCls} aria-invalid={!!error || undefined} aria-describedby={cx(!!hint && `${fid}-hint`, error && `${fid}-error`) || undefined} {...rest} />
    </Field>
  );
}

export function TextArea({ label, hint, error, name, id, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: ReactNode; error?: string; name: string }) {
  const fid = id ?? `f-${name}`;
  return (
    <Field label={label} hint={hint} error={error} id={fid}>
      <textarea id={fid} name={name} rows={4} className={inputCls} aria-invalid={!!error || undefined} aria-describedby={cx(!!hint && `${fid}-hint`, error && `${fid}-error`) || undefined} {...rest} />
    </Field>
  );
}

export function Select({ label, hint, error, name, id, options, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; hint?: ReactNode; error?: string; name: string; options: { value: string; label: string }[] }) {
  const fid = id ?? `f-${name}`;
  return (
    <Field label={label} hint={hint} error={error} id={fid}>
      <select id={fid} name={name} className={inputCls} aria-invalid={!!error || undefined} {...rest}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function Check({ label, hint, name, id, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; hint?: ReactNode; name: string }) {
  const fid = id ?? `f-${name}`;
  return (
    <div className="mb-3 flex gap-3">
      <input id={fid} name={name} type="checkbox" className="mt-1 size-5 shrink-0 accent-forest-500" {...rest} />
      <label htmlFor={fid} className="text-base">
        {label}
        {hint && <span className="block text-sm text-sage-500">{hint}</span>}
      </label>
    </div>
  );
}

export function Stat({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: ReactNode; tone?: 'good' | 'bad' }) {
  return (
    <div className="rounded-3xl border border-forest-100/70 bg-white p-5">
      <p className="text-sm font-semibold text-sage-500">{label}</p>
      <p className="tabular display mt-1 text-2xl">{value}</p>
      {hint && <p className={cx('mt-1 text-xs font-semibold', tone === 'good' ? 'text-green-700' : tone === 'bad' ? 'text-red-700' : 'text-sage-500')}>{hint}</p>}
    </div>
  );
}

export function Tabs({ items, current }: { items: { href: string; label: string }[]; current: string }) {
  return (
    <nav className="-mx-4 mb-6 overflow-x-auto px-4" aria-label="Sections">
      <ul className="flex w-max gap-1 rounded-full border border-forest-100 bg-white p-1">
        {items.map((i) => (
          <li key={i.href}>
            <Link
              href={i.href}
              aria-current={current === i.href ? 'page' : undefined}
              className={cx('inline-flex min-h-10 items-center whitespace-nowrap rounded-full px-4 text-sm font-bold no-underline transition-colors hover:no-underline', current === i.href ? 'bg-forest-500 text-white hover:text-white' : 'text-sage-600 hover:bg-forest-50 hover:text-forest-500')}
            >
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Pager({ page, total, pageSize, base }: { page: number; total: number; pageSize: number; base: string }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const href = (p: number) => `${base}${base.includes('?') ? '&' : '?'}page=${p}`;
  return (
    <nav className="mt-6 flex items-center justify-between" aria-label="Pages">
      {page > 1 ? <LinkButton variant="secondary" href={href(page - 1)}>{t.common.previous}</LinkButton> : <span />}
      <span className="text-sm text-sage-500">{t.common.page(page, pages)}</span>
      {page < pages ? <LinkButton variant="secondary" href={href(page + 1)}>{t.common.next}</LinkButton> : <span />}
    </nav>
  );
}
