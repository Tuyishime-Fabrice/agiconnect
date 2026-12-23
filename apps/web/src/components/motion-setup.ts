import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

/** True when any part of the element is inside the viewport right now. Those are left alone, so nothing flickers. */
function onScreen(el: Element) {
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.top < window.innerHeight;
}

/** Sets up every animation on the current page. Returns a function that undoes all of it. */
export function setupMotion(): () => void {
  const splits: SplitText[] = [];
  const mm = gsap.matchMedia();
  const ctx = gsap.context(() => {
    story(mm);
    reveals(splits);
    pillars();
  });
  const refresh = () => ScrollTrigger.refresh();
  document.fonts?.ready.then(refresh);
  window.addEventListener('load', refresh);
  return () => {
    window.removeEventListener('load', refresh);
    splits.forEach((s) => s.revert());
    mm.revert();
    ctx.revert();
  };
}

/* ------------------------------------------------------------------------------------------------------------- */
/* Light reveals: headings line by line, cards in a short stagger, images unmask, numbers count up once.         */
/* ------------------------------------------------------------------------------------------------------------- */
function reveals(splits: SplitText[]) {
  gsap.utils.toArray<HTMLElement>('[data-reveal="lines"]').forEach((el) => {
    if (onScreen(el) || el.closest('.is-live')) return;
    const split = SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      // Masks get the class "reveal-line-mask" (globals.css gives them room for the highlight's corners).
      linesClass: 'reveal-line',
      autoSplit: true,
      onSplit: (self) =>
        gsap.from(self.lines, {
          yPercent: 110,
          duration: 0.9,
          ease: 'power3.out',
          stagger: 0.09,
          // Once the lines are in place, drop their transforms and stop clipping, so the heading draws as one block
          // again: the highlight then sits behind every line's letters instead of over the line above.
          clearProps: 'transform',
          onComplete: () => self.masks.forEach((m) => ((m as HTMLElement).style.overflow = 'visible')),
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        }),
    });
    splits.push(split);
  });

  gsap.utils.toArray<HTMLElement>('[data-stagger]').forEach((list) => {
    if (onScreen(list)) return;
    gsap.from(list.children, { opacity: 0, y: 28, duration: 0.6, ease: 'power2.out', stagger: 0.07, scrollTrigger: { trigger: list, start: 'top 88%', once: true } });
  });

  gsap.utils.toArray<HTMLElement>('[data-unmask]').forEach((el) => {
    if (onScreen(el)) return;
    gsap.fromTo(
      el,
      { clipPath: 'inset(14% 10% 14% 10% round 2rem)' },
      { clipPath: 'inset(0% 0% 0% 0% round 0rem)', duration: 1.1, ease: 'power3.out', clearProps: 'clipPath', scrollTrigger: { trigger: el, start: 'top 85%', once: true } },
    );
  });

  gsap.utils.toArray<HTMLElement>('[data-count]').forEach((el) => {
    if (onScreen(el)) return;
    const end = Number(el.dataset.count) || 0;
    const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
    const counter = { v: 0 };
    el.textContent = fmt(0);
    gsap.to(counter, { v: end, duration: 1.4, ease: 'power2.out', onUpdate: () => void (el.textContent = fmt(counter.v)), scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
  });
}

/* ------------------------------------------------------------------------------------------------------------- */
/* Pillars: the photo follows the row under the pointer or focus; on phones, the row in the middle of the screen.  */
/* ------------------------------------------------------------------------------------------------------------- */
function pillars() {
  const box = document.querySelector<HTMLElement>('[data-pillars]');
  if (!box) return;
  const set = (i: string) => (box.dataset.active = i);
  ScrollTrigger.create({ trigger: box, start: 'top bottom+=600', once: true, onEnter: () => (box.dataset.near = '') });
  box.querySelectorAll<HTMLElement>('[data-pillar-row]').forEach((row) => {
    const i = row.dataset.pillarRow!;
    row.addEventListener('pointerenter', () => set(i));
    row.addEventListener('focus', () => set(i));
    ScrollTrigger.create({
      trigger: row,
      start: 'top 55%',
      end: 'bottom 55%',
      onToggle: (self) => {
        if (self.isActive && window.innerWidth < 1024) set(i);
      },
    });
  });
}

/* ------------------------------------------------------------------------------------------------------------- */
/* The scroll story (components/home/hero-story.tsx).                                                            */
/* ------------------------------------------------------------------------------------------------------------- */
function story(mm: gsap.MatchMedia) {
  const root = document.querySelector<HTMLElement>('[data-story]');
  if (!root) return;
  // Starting live while part-way down the page would move content under the reader: only start near the top.
  if (window.scrollY > root.offsetTop + window.innerHeight * 0.5) return;
  const q = gsap.utils.selector(root);
  const stage = q('.story-stage')[0] as HTMLElement;
  const panels = q('.story-panel') as HTMLElement[];
  const poses = q('.story-pose') as HTMLElement[];
  const facts = q('.story-facts'); // the stats bar is hidden while the numbers are small
  const fill = q('.story-progress-fill')[0] as HTMLElement;
  const n = panels.length;

  const goLive = () => {
    root.classList.add('is-live');
    gsap.set(panels, { autoAlpha: 0 });
    gsap.set(poses.slice(1), { autoAlpha: 0 });
  };
  const leave = () => {
    root.classList.remove('is-live');
    root.style.removeProperty('--stage-h');
  };

  /** Adds, for each panel, its entrance with the matching pose, a hold long enough to read, then its exit. */
  const sequence = (tl: gsap.core.Timeline, enter: gsap.TweenVars, exit: gsap.TweenVars, progress: 'scaleX' | 'scaleY') => {
    panels.forEach((p, i) => {
      const at = `p${i}`;
      tl.addLabel(at);
      tl.fromTo(p, { autoAlpha: 0, ...enter }, { autoAlpha: 1, x: 0, y: 0, duration: 0.6, ease: 'power2.out' }, at);
      if (poses[i + 1]) {
        tl.to(poses[i + 1], { autoAlpha: 1, duration: 0.35 }, at);
        tl.to(poses[i], { autoAlpha: 0, duration: 0.35 }, at);
      }
      if (fill) tl.to(fill, { [progress]: (i + 1) / n, duration: 0.6, ease: 'none' }, at);
      tl.to({}, { duration: 1 }); // hold
      if (i < n - 1) tl.to(p, { autoAlpha: 0, ...exit, duration: 0.45, ease: 'power1.in' });
    });
    tl.to({}, { duration: 0.4 });
  };

  mm.add('(min-width: 1024px)', () => {
    goLive();
    const figure = q('.story-figure')[0] as HTMLElement;
    const tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true },
    });
    if (facts.length) tl.to(facts, { autoAlpha: 0, y: 40, duration: 0.5 }, 0);
    tl.to(q('.story-head, .story-lead, .story-chip, .story-asterisk, .story-star'), { autoAlpha: 0, y: -50, duration: 0.6, stagger: 0.05 }, 0)
      .to(q('.story-hero-bg'), { yPercent: -101, duration: 1 }, 0.1)
      .to(figure, { x: () => -(stage.clientWidth * 0.5 - stage.clientWidth * 0.26), scale: 1.12, transformOrigin: '50% 100%', duration: 1 }, 0.1)
      .fromTo(q('.story-title'), { autoAlpha: 0, x: 40 }, { autoAlpha: 1, x: 0, duration: 0.5 }, 0.6)
      .fromTo(q('.story-progress'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 0.6);
    sequence(tl, { x: 70 }, { y: -40 }, 'scaleY');
    return leave;
  });

  mm.add('(max-width: 1023.98px)', () => {
    goLive();
    const measure = () => root.style.setProperty('--stage-h', `${stage.offsetHeight}px`);
    measure();
    ScrollTrigger.addEventListener('refreshInit', measure);
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: root,
        start: () => `top+=${Math.max(0, stage.offsetHeight - window.innerHeight)} top`,
        end: 'bottom bottom',
        scrub: 0.5,
        invalidateOnRefresh: true,
      },
    });
    if (facts.length) tl.to(facts, { autoAlpha: 0, y: 24, duration: 0.4 }, 0);
    sequence(tl, { y: 40 }, { y: -30 }, 'scaleX');
    return () => {
      ScrollTrigger.removeEventListener('refreshInit', measure);
      leave();
    };
  });
}
