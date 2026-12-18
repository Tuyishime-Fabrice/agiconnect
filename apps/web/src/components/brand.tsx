import type { CSSProperties, ReactNode } from 'react';
import { cx } from './ui';

/**
 * Small accent. It used to be a four-point sparkle, which reads as an "AI" icon, so it now draws the brand's
 * eight-arm asterisk. Kept as its own component so every placement keeps its size and colour. Decorative.
 */
export function Star({ className, style }: { className?: string; style?: CSSProperties }) {
  return <Asterisk className={className} style={style} />;
}

/** Eight-arm asterisk accent. Decorative. */
export function Asterisk({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={cx('decorative', className)} style={style} fill="currentColor">
      {[0, 45, 90, 135].map((a) => (
        <rect key={a} x="19" y="1" width="10" height="46" rx="5" transform={`rotate(${a} 24 24)`} />
      ))}
    </svg>
  );
}

/**
 * Responsive image from public/img, written by tools/images/process.py as AVIF and WebP at fixed widths.
 * Lazy by default; pass priority for the image that is the largest thing on first screen.
 */
export function Picture({
  src,
  widths,
  sizes,
  alt,
  width,
  height,
  priority,
  className,
  imgClassName,
}: {
  src: string;
  widths: number[];
  sizes: string;
  alt: string;
  width: number;
  height: number;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
}) {
  const set = (ext: string) => widths.map((w) => `${src}-${w}.${ext} ${w}w`).join(', ');
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={set('avif')} sizes={sizes} />
      <source type="image/webp" srcSet={set('webp')} sizes={sizes} />
      <img
        src={`${src}-${widths[Math.min(1, widths.length - 1)]}.webp`}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        className={imgClassName}
      />
    </picture>
  );
}

/** Section heading in display type with an optional terracotta highlight on part of it. */
export function DisplayHeading({
  as: As = 'h2',
  before,
  highlight,
  after,
  className,
  id,
}: {
  as?: 'h1' | 'h2' | 'h3';
  before?: ReactNode;
  highlight?: ReactNode;
  after?: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <As id={id} className={cx('display', className)} data-reveal="lines">
      {before}
      {highlight && (
        <>
          {before ? ' ' : null}
          <span className="hl">{highlight}</span>
        </>
      )}
      {after ? <> {after}</> : null}
    </As>
  );
}

/** Accent for each pillar, from the Forest and Terracotta palette (no blue, navy or gold). */
export const pillarAccent: Record<string, string> = {
  'finance-banking': 'var(--color-green-500)',
  'data-science-ai': 'var(--color-forest-500)',
  'entrepreneurship-innovation': 'var(--color-terracotta-700)',
  'leadership-professional-excellence': 'var(--color-sage-500)',
  opportunities: 'var(--color-green-700)',
  'knowledge-research': 'var(--color-terracotta-800)',
};

/** Pillars that have a photo in public/img/pillars (tools/images/process.py). A new pillar falls back to its icon. */
export const pillarPhotos = new Set(Object.keys(pillarAccent));
