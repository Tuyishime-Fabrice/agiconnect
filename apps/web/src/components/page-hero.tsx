import type { CSSProperties, ReactNode } from 'react';
import { Asterisk, Star } from './brand';
import { cx } from './ui';

type Tone = 'dark' | 'light' | 'terracotta';

const toneCls: Record<Tone, string> = {
  dark: 'dark-section glow text-white/85',
  light: 'bg-white text-forest-500',
  terracotta: 'on-terracotta bg-terracotta-500 text-forest-900',
};

/** Splits a title so one part can sit on the terracotta highlight block. Without a match, the last word is highlighted. */
export function splitTitle(title: string, highlight?: string): [string, string, string] {
  if (highlight) {
    const i = title.toLowerCase().indexOf(highlight.toLowerCase());
    if (i >= 0) return [title.slice(0, i).trimEnd(), title.slice(i, i + highlight.length), title.slice(i + highlight.length).trimStart()];
  }
  const cut = title.trimEnd().lastIndexOf(' ');
  return cut > 0 ? [title.slice(0, cut), title.slice(cut + 1), ''] : ['', title, ''];
}

export function HighlightTitle({ title, highlight, tone = 'dark' }: { title: string; highlight?: string; tone?: Tone }) {
  const [a, h, b] = splitTitle(title, highlight);
  return (
    <>
      {a}
      {a ? ' ' : null}
      <span className={tone === 'terracotta' ? 'hl hl-forest' : 'hl'}>{h}</span>
      {b ? ` ${b}` : null}
    </>
  );
}

const i = (n: number) => ({ '--i': n }) as CSSProperties;

/**
 * Opening band for public pages: full width under the floating header, a big curved bottom edge, a display title
 * with one part on terracotta. One strong entrance (CSS only, so it never waits for script and stops for reduced motion).
 * `aside` takes the page's own visual, so pages share the frame but not the layout.
 */
export function PageHero({
  eyebrow,
  title,
  highlight,
  intro,
  actions,
  aside,
  children,
  tone = 'dark',
  size = 'md',
  center,
  asideOnPhones = true,
}: {
  eyebrow?: ReactNode;
  title: string;
  highlight?: string;
  intro?: ReactNode;
  actions?: ReactNode;
  aside?: ReactNode;
  children?: ReactNode;
  tone?: Tone;
  size?: 'sm' | 'md' | 'lg';
  center?: boolean;
  /** Set false when the aside is decoration that would only push the page's content down on a phone. */
  asideOnPhones?: boolean;
}) {
  const titleSize = { sm: 'text-[1.75rem] sm:text-4xl lg:text-[2.75rem]', md: 'text-[2rem] sm:text-5xl lg:text-[3.5rem]', lg: 'text-[2.2rem] sm:text-6xl lg:text-7xl' }[size];
  return (
    <section data-hero className={cx('bleed curve-b relative mb-10 overflow-hidden pb-12 pt-28 sm:mb-14 sm:pb-16 sm:pt-32', toneCls[tone])}>
      <div className={cx('wrap relative z-[1] grid items-center gap-10', !!aside && 'lg:grid-cols-[1.2fr_1fr]', center && 'text-center')}>
        <div className={cx(center && 'mx-auto max-w-3xl')}>
          {eyebrow && (
            <p className={cx('eyebrow enter mb-3', tone === 'dark' ? 'text-terracotta-300' : tone === 'terracotta' ? 'text-forest-900' : 'text-green-700')} style={i(0)}>
              {eyebrow}
            </p>
          )}
          <h1 className={cx('display enter', titleSize, tone === 'dark' ? 'text-white' : 'text-forest-900')} style={i(1)}>
            <HighlightTitle title={title} highlight={highlight} tone={tone} />
          </h1>
          {intro && (
            <p className={cx('enter mt-5 max-w-2xl text-lg leading-relaxed', center && 'mx-auto', tone === 'dark' ? 'text-white/80' : tone === 'terracotta' ? 'text-forest-900' : 'text-forest-500/80')} style={i(2)}>
              {intro}
            </p>
          )}
          {actions && (
            <div className={cx('enter mt-7 flex flex-wrap gap-3', center && 'justify-center')} style={i(3)}>
              {actions}
            </div>
          )}
          {children && (
            <div className="enter mt-7" style={i(3)}>
              {children}
            </div>
          )}
        </div>
        {aside && (
          <div className={cx('enter', !asideOnPhones && 'hidden lg:block')} style={i(4)}>
            {aside}
          </div>
        )}
      </div>
      <Asterisk className={cx('absolute right-[6%] top-24 hidden size-10 sm:block', tone === 'terracotta' ? 'text-forest-500' : 'text-terracotta-500')} />
      <Star className={cx('absolute bottom-10 left-[5%] hidden size-6 lg:block', tone === 'dark' ? 'text-terracotta-300' : 'text-forest-500')} />
    </section>
  );
}

/** Contained band for signed-in pages, where the member rail sits beside the content. */
export function PanelHero({ eyebrow, title, highlight, intro, actions, children }: { eyebrow?: ReactNode; title: string; highlight?: string; intro?: ReactNode; actions?: ReactNode; children?: ReactNode }) {
  return (
    <section className="dark-section glow curve relative mb-8 overflow-hidden px-5 py-8 sm:px-10 sm:py-10">
      <div className="relative z-[1] flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          {eyebrow && (
            <p className="eyebrow enter mb-2 text-terracotta-300" style={i(0)}>
              {eyebrow}
            </p>
          )}
          <h1 className="display enter text-[1.6rem] text-white sm:text-4xl" style={i(1)}>
            <HighlightTitle title={title} highlight={highlight} />
          </h1>
          {intro && (
            <p className="enter mt-3 text-white/80" style={i(2)}>
              {intro}
            </p>
          )}
        </div>
        {actions && (
          <div className="enter flex flex-wrap gap-2" style={i(3)}>
            {actions}
          </div>
        )}
      </div>
      {children && <div className="relative z-[1] mt-6">{children}</div>}
      <Asterisk className="absolute -right-3 -top-3 size-16 text-terracotta-500/90" />
    </section>
  );
}
