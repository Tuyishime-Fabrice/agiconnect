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
    const id = idle ? w.requestIdleCallback!(start, { timeout: 1500 }) : window.setTimeout(start, 300);
    return () => {
      cancelled = true;
      if (idle) w.cancelIdleCallback?.(id);
      else window.clearTimeout(id);
      cleanup?.();
    };
  }, [path]);
  return null;
}
