'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Scroll motion for the whole site (docs/design/DESIGN-SYSTEM.md, "Motion").
 *
 * Not rendered at all in Lite mode, and returns before loading anything when the device asks for reduced motion,
 * so neither downloads any animation code. GSAP is imported after the page is idle, as a separate chunk that is
 * not part of any route's first load. Rules:
 * - only transform, opacity and clip-path are animated;
 * - nothing already on screen when the script starts is hidden and re-shown (no flicker);
 * - scroll is never taken over: pinning is CSS sticky, timelines only follow the scroll position.
 */
export function Motion() {
  const path = usePathname();
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    const start = () =>
      import('./motion-setup').then(({ setupMotion }) => {
        if (!cancelled) cleanup = setupMotion();
      });
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (n: number) => void };
    const idle = typeof w.requestIdleCallback === 'function';
    let timer: number | undefined;
    let idleId: number | undefined;
    let tries = 0;
    // SplitText and the scroll story change the DOM, so they must wait until React has hydrated the page's
    // streamed content; changing it earlier makes hydration fail and React re-renders the page, undoing the
    // motion. React marks every hydrated element with a "__reactFiber" key; check main's children for it.
    const hydrated = () =>
      [...(document.querySelector('main')?.children ?? [])].every((el) => Object.keys(el).some((k) => k.startsWith('__reactFiber')));
    const schedule = () => {
      if (cancelled) return;
      if (!hydrated() && tries++ < 50) {
        timer = window.setTimeout(schedule, 100);
        return;
      }
      if (idle) idleId = w.requestIdleCallback!(start, { timeout: 1500 });
      else timer = window.setTimeout(start, 300);
    };
    schedule();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (idleId !== undefined) w.cancelIdleCallback?.(idleId);
      cleanup?.();
    };
  }, [path]);
  return null;
}
