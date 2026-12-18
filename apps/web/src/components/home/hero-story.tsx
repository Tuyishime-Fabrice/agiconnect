import Link from 'next/link';
import type { CSSProperties } from 'react';
import { t } from '@/i18n';
import { Icon } from '@/components/icons';
import { Asterisk, Picture, Star } from '@/components/brand';

const POSE_WIDTHS = [360, 540, 720, 1080];
const POSE = { width: 1320, height: 1760 };

export interface Facts {
  members: number;
  opportunities: number;
  events: number;
  pillars: number;
}

/**
 * The facts bar only shows once every figure is worth showing: "5 members" undersells the community. Below these
 * minimums the bar is left out; it comes back by itself as the numbers grow. Change a minimum here to tune it.
 */
const FACT_MINIMUMS: Facts = { members: 100, opportunities: 20, events: 5, pillars: 1 };
export const factsWorthShowing = (f: Facts) => (Object.keys(FACT_MINIMUMS) as (keyof Facts)[]).every((k) => f[k] >= FACT_MINIMUMS[k]);

/**
 * Hero and scroll story (docs/design/DESIGN-SYSTEM.md, "Scroll story").
 *
 * The markup is a complete, calm page on its own: hero, then the five panels as a list on a dark section. That is
 * what Lite mode, reduced motion and browsers without JavaScript get. The motion script (motion.tsx) adds the class
 * "is-live" and ties a timeline to the scroll position: the professional glides to the left and stays pinned (CSS
 * sticky, so normal scrolling is never taken over), the panels arrive one at a time on the right, and her pose
 * changes with each panel. On phones a smaller portrait is pinned at the top and the panels arrive underneath.
 */
export function HeroStory({ facts, lowData }: { facts: Facts; lowData: boolean }) {
  const h = t.pub.home;
  const panels = h.story;
  return (
    <section data-story className="story dark-section" aria-labelledby="hero-title" style={{ '--panels': panels.length } as CSSProperties}>
      <div className="story-stage">
        <div className="story-hero-bg curve-b" aria-hidden="true" />

        {/* Hero text */}
        <div className="story-hero">
          <div className="story-head">
            <p className="eyebrow enter text-green-700" style={{ '--i': 0 } as CSSProperties}>
              {t.common.tagline}
            </p>
            <h1 id="hero-title" className="display enter mt-3 text-forest-900" style={{ '--i': 1 } as CSSProperties}>
              {h.heroTitleBefore} <span className="hl">{h.heroTitleHighlight}</span>
            </h1>
          </div>
          <div className="story-lead enter" style={{ '--i': 2 } as CSSProperties}>
            <p className="text-base leading-relaxed text-sage-700 lg:text-[15px]">{h.heroBody}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/join" className="btn-pill btn-primary on-light">
                {h.ctaJoin}
                <Icon name="chevron" size={18} />
              </Link>
              <Link href="/membership" className="btn-pill btn-outline-forest">
                {h.ctaMembership}
              </Link>
            </div>
          </div>
          <div className="story-chip enter" style={{ '--i': 3 } as CSSProperties}>
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-green-500 text-white">
              <Icon name="shield" size={20} />
            </span>
            <span>
              <span className="block font-bold leading-snug text-forest-900">{h.heroChip}</span>
              <span className="block text-sm text-sage-600">{h.heroChipBody}</span>
            </span>
          </div>
          <Asterisk className="story-asterisk text-terracotta-500" />
          <Star className="story-star text-forest-500" />
        </div>

        {/* The professional, in front of the arch */}
        <figure className="story-figure">
          <div className="story-arch arch" aria-hidden="true">
            {/* Rising bars from the logo, drawn in CSS, shown when images are off (Lite mode) */}
            <span className="story-bars" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </div>
          {!lowData && (
            <div className="story-poses">
              <Picture src="/img/story/pose-0" widths={POSE_WIDTHS} sizes="(min-width: 1024px) 40vh, 60vw" alt={h.heroAlt} {...POSE} priority className="story-pose is-first" imgClassName="story-pose-img" />
              {panels.map((p, i) => (
                <Picture key={p.key} src={`/img/story/pose-${p.pose ?? i + 1}`} widths={POSE_WIDTHS} sizes="(min-width: 1024px) 40vh, 60vw" alt="" {...POSE} className="story-pose" imgClassName="story-pose-img" />
              ))}
            </div>
          )}
        </figure>

        {/* Facts bar: true figures only, read from the database, and only once they are large enough */}
        {factsWorthShowing(facts) && (
          <dl className="story-facts glass" aria-label={h.factsLabel}>
            {(
              [
                ['members', facts.members],
                ['opportunities', facts.opportunities],
                ['events', facts.events],
                ['pillars', facts.pillars],
              ] as const
            ).map(([k, n]) => (
              <div key={k} className="story-fact">
                <dt className="order-2 text-[11px] leading-tight text-white/75 sm:text-xs">{h.facts[k]}</dt>
                <dd className="font-display tabular order-1 text-xl font-extrabold text-terracotta-400 sm:text-2xl" data-count={n}>
                  {n.toLocaleString('en-US')}
                </dd>
              </div>
            ))}
          </dl>
        )}

        {/* The panels */}
        <div className="story-panels">
          <h2 className="story-title display" data-reveal="lines">
            {h.storyBefore} <span className="hl">{h.storyHighlight}</span>
          </h2>
          <div className="story-progress" aria-hidden="true">
            <span className="story-progress-fill" />
          </div>
          <ol className="story-list">
            {panels.map((p, i) => (
              <li key={p.key} className="story-panel" data-panel={i}>
                {!lowData && (
                  <Picture src={`/img/story/pose-${p.pose ?? i + 1}`} widths={[360, 540]} sizes="160px" alt={p.alt} {...POSE} className="story-panel-pic" imgClassName="h-full w-full object-contain object-bottom" />
                )}
                <div className="story-panel-body">
                  <p className="flex items-center gap-3 text-sm">
                    <span className="font-display text-terracotta-400" aria-hidden="true">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="sr-only">{h.storyStep(i + 1, panels.length)}</span>
                    {p.members && <span className="rounded-full border border-terracotta-500/40 px-2 py-0.5 text-xs font-semibold text-terracotta-300">{h.membersTag}</span>}
                  </p>
                  <h3 className="font-display mt-2 text-xl font-extrabold text-white sm:text-2xl lg:text-3xl">{p.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-white/80 sm:text-base">{p.body}</p>
                  <Link href={p.href} className="mt-4 inline-flex min-h-11 items-center gap-2 font-bold text-terracotta-300 no-underline hover:text-terracotta-200 hover:no-underline">
                    {p.cta}
                    <Icon name="chevron" size={18} />
                  </Link>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
