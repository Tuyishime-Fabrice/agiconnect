import type { CSSProperties, ReactNode } from 'react';
import { cx } from './ui';

/** Four-point star accent (✦). Decorative. */
export function Star({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cx('decorative', className)} style={style} fill="currentColor">
      <path d="M12 0c.7 6.2 5.8 11.3 12 12-6.2.7-11.3 5.8-12 12-.7-6.2-5.8-11.3-12-12C6.2 11.3 11.3 6.2 12 0Z" />
    </svg>
  );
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

/** Section heading in display type with an optional gold highlight on part of it. */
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

/** Brand accent for each pillar: blue, teal and green are small accents, gold is the brand colour. */
export const pillarAccent: Record<string, string> = {
  'finance-banking': 'var(--color-green-500)',
  'data-science-ai': 'var(--color-blue-500)',
  'entrepreneurship-innovation': 'var(--color-gold-500)',
  'leadership-professional-excellence': 'var(--color-teal-500)',
  opportunities: 'var(--color-green-500)',
  'knowledge-research': 'var(--color-blue-500)',
};

/** Pillars that have a photo in public/img/pillars (tools/images/process.py). A new pillar falls back to its icon. */
export const pillarPhotos = new Set(Object.keys(pillarAccent));
