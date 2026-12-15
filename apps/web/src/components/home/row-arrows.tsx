'use client';
import { Icon } from '@/components/icons';

/** Previous and next buttons for a horizontal, swipeable row. The row also scrolls by touch, mouse and keyboard. */
export function RowArrows({ target, prev, next }: { target: string; prev: string; next: string }) {
  const move = (dir: number) => {
    const el = document.getElementById(target);
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reduce ? 'auto' : 'smooth' });
  };
  const cls = 'inline-flex size-12 items-center justify-center rounded-full border border-white/25 text-white transition-transform hover:bg-white/10 active:scale-95';
  return (
    <div className="mt-4 flex justify-center gap-3">
      <button type="button" className={cls} onClick={() => move(-1)} aria-label={prev} aria-controls={target}>
        <Icon name="chevron" size={20} className="rotate-180" />
      </button>
      <button type="button" className={cls} onClick={() => move(1)} aria-label={next} aria-controls={target}>
        <Icon name="chevron" size={20} />
      </button>
    </div>
  );
}
