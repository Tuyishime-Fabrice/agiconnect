'use client';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/icons';
import { call, readCookie, useSubmit } from '@/lib/client-api';
import { lbtn } from './learn-buttons';
import type { LearnProgress } from '@/lib/types';
import { lms } from '@/i18n/en/lms';

const P = lms.player;
const V = lms.video;

/** Enroll, then open the first lesson. */
export function EnrolButton({ courseId, label, hrefBase }: { courseId: string; slug: string; label: string; hrefBase: string }) {
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  return (
    <>
      <button
        type="button"
        className={lbtn('primary', 'w-full')}
        disabled={busy}
        aria-busy={busy || undefined}
        onClick={() =>
          run(async () => {
            const p = await call<LearnProgress>('POST', `/learn/courses/${courseId}/enrol`);
            router.push(p.resumeLessonId ? `${hrefBase}/${p.resumeLessonId}` : hrefBase);
          })
        }
      >
        {label}
        <Icon name="arrowRight" size={18} />
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
    </>
  );
}

/** Mark as complete, and back again. The outline and the progress bar update from the server. */
export function CompleteButton({ lessonId, done: initial }: { lessonId: string; done: boolean }) {
  const router = useRouter();
  const [done, setDone] = useState(initial);
  const { busy, error, run } = useSubmit();
  useEffect(() => setDone(initial), [initial]);
  const toggle = () =>
    run(async () => {
      const next = !done;
      await call(next ? 'PUT' : 'DELETE', `/learn/lessons/${lessonId}/complete`);
      setDone(next);
      router.refresh();
    });
  return (
    <div className="flex flex-col items-center">
      <button type="button" onClick={toggle} disabled={busy} aria-busy={busy || undefined} aria-pressed={done} className={lbtn(done ? 'secondary' : 'primary', 'min-w-[11rem]')}>
        {done ? (
          <>
            <Icon name="done" size={18} className="text-green-600" />
            {P.completed}
          </>
        ) : (
          P.markComplete
        )}
      </button>
      <span className="sr-only" aria-live="polite">
        {busy ? P.saving : done ? P.completed : ''}
      </span>
      {done && !busy && <span className="sr-only">{P.undo}</span>}
      {error && (
        <p role="alert" className="mt-1 text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

/** On phones the outline slides in from the left, in a native modal dialog (focus kept inside, Esc closes it). */
export function OutlineDrawer({ children, title }: { children: ReactNode; title: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className={lbtn('secondary', 'min-h-10 px-3 text-sm lg:hidden')} aria-haspopup="dialog">
        <Icon name="list" size={18} />
        {P.openOutline}
      </button>
      <dialog
        ref={ref}
        aria-label={title}
        className="learn-drawer m-0 h-dvh max-h-none w-[min(22rem,88vw)] max-w-none bg-white p-0 text-forest-500 backdrop:bg-forest-900/40"
        onClick={(e) => {
          // A click on the backdrop, or on a lesson link, closes the drawer.
          if (e.target === ref.current || (e.target as HTMLElement).closest('a')) close();
        }}
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-forest-100 px-4 py-3">
            <p className="font-bold">{P.outline}</p>
            <button type="button" onClick={close} className="inline-flex size-11 items-center justify-center rounded-xl hover:bg-forest-50">
              <Icon name="x" size={20} />
              <span className="sr-only">{P.closeOutline}</span>
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">{children}</div>
        </div>
      </dialog>
    </>
  );
}

type YTPlayer = { getCurrentTime(): number; getDuration(): number; destroy(): void };
type YTNamespace = { Player: new (el: HTMLElement, opts: Record<string, unknown>) => YTPlayer; PlayerState: { PLAYING: number; PAUSED: number; ENDED: number } };
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YTNamespace> | null = null;
/** Loads the YouTube IFrame API once, only after the learner presses play. */
function loadYouTube(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  apiPromise ??= new Promise<YTNamespace>((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      if (window.YT) resolve(window.YT);
    };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    s.onerror = () => {
      apiPromise = null;
      reject(new Error('youtube'));
    };
    document.head.appendChild(s);
    setTimeout(() => reject(new Error('timeout')), 20_000);
  });
  return apiPromise;
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const SAVE_EVERY_MS = 15_000;

/**
 * YouTube lesson. A thumbnail first (one small image); the privacy-enhanced player and the IFrame API load only on
 * play. The position is saved while playing, on pause and when the page is hidden; at 80 percent the lesson is done.
 * In Lite mode: a link to the video instead, and the written summary.
 */
export function VideoLesson({
  lessonId,
  youtubeId,
  title,
  position,
  percent,
  lite,
  unavailable,
}: {
  lessonId: string;
  youtubeId: string;
  title: string;
  position: number;
  percent: number;
  lite: boolean;
  unavailable: boolean;
}) {
  const router = useRouter();
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<YTPlayer | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [watched, setWatched] = useState(percent);
  const doneRef = useRef(percent >= 80);

  const save = useCallback(
    async (keepalive = false) => {
      const p = player.current;
      if (!p) return;
      const duration = p.getDuration();
      const at = p.getCurrentTime();
      if (!(duration > 0)) return;
      const body = JSON.stringify({ position: Math.min(at, duration), duration });
      if (keepalive) {
        // The page is going away: a plain request the browser finishes on its own.
        void fetch(`/api/learn/lessons/${lessonId}/video`, { method: 'PUT', keepalive: true, credentials: 'same-origin', headers: { 'content-type': 'application/json', 'x-csrf-token': readCookie('agi_csrf') ?? '' }, body });
        return;
      }
      try {
        const r = await call<{ percent: number; done: boolean }>('PUT', `/learn/lessons/${lessonId}/video`, JSON.parse(body));
        setWatched(r.percent);
        if (r.done && !doneRef.current) {
          doneRef.current = true;
          router.refresh();
        }
      } catch {
        // Saving the position is best effort; the next save tries again.
      }
    },
    [lessonId, router],
  );

  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && save(true);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      if (timer.current) clearInterval(timer.current);
      player.current?.destroy();
    };
  }, [save]);

  const start = async () => {
    setState('loading');
    try {
      const YT = await loadYouTube();
      if (!host.current) return;
      player.current = new YT.Player(host.current, {
        host: 'https://www.youtube-nocookie.com',
        videoId: youtubeId,
        width: '100%',
        height: '100%',
        playerVars: { autoplay: 1, start: Math.floor(position > 5 && percent < 98 ? position : 0), rel: 0, playsinline: 1, origin: window.location.origin },
        events: {
          onReady: () => setState('ready'),
          onError: () => setState('error'),
          onStateChange: (e: { data: number }) => {
            if (e.data === YT.PlayerState.PLAYING) {
              if (!timer.current) timer.current = setInterval(() => save(), SAVE_EVERY_MS);
            } else {
              if (timer.current) clearInterval(timer.current);
              timer.current = null;
              if (e.data === YT.PlayerState.PAUSED || e.data === YT.PlayerState.ENDED) void save();
            }
          },
        },
      });
    } catch {
      setState('error');
    }
  };

  const watchUrl = `https://www.youtube.com/watch?v=${youtubeId}${position > 5 ? `&t=${Math.floor(position)}s` : ''}`;
  if (lite || unavailable) {
    return (
      <div className="rounded-2xl border border-forest-100 bg-white p-4">
        <p className="flex items-start gap-2 text-[0.9375rem]">
          <Icon name={unavailable ? 'alert' : 'info'} size={20} className="mt-0.5 shrink-0 text-green-600" />
          {unavailable ? V.unavailable : V.lite}
        </p>
        {!unavailable && (
          <a href={watchUrl} target="_blank" rel="noopener noreferrer" className={lbtn('secondary', 'mt-3')}>
            <Icon name="external" size={18} />
            {V.open}
            <span className="sr-only"> {P.newTab}</span>
          </a>
        )}
      </div>
    );
  }
  return (
    <div>
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-forest-900">
        <div ref={host} className="absolute inset-0 [&>iframe]:size-full" title={V.frameTitle(title)} />
        {state !== 'ready' && (
          <button type="button" onClick={start} disabled={state === 'loading'} className="group absolute inset-0 flex size-full items-center justify-center" aria-label={V.play(title)}>
            <img
              src={`https://i.ytimg.com/vi/${youtubeId}/mqdefault.jpg`}
              srcSet={`https://i.ytimg.com/vi/${youtubeId}/mqdefault.jpg 320w, https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg 480w`}
              sizes="(min-width: 768px) 720px, 100vw"
              alt=""
              loading="lazy"
              decoding="async"
              onError={(e) => (e.currentTarget.hidden = true)}
              className="absolute inset-0 size-full object-cover opacity-90"
            />
            <span aria-hidden="true" className="absolute inset-0 bg-forest-900/25" />
            <span className="relative inline-flex size-16 items-center justify-center rounded-full bg-white text-forest-500 shadow-lg transition-transform duration-150 group-hover:scale-105 group-focus-visible:scale-105">
              {state === 'loading' ? <span className="size-6 animate-spin rounded-full border-[3px] border-forest-500 border-r-transparent" /> : <Icon name="play" size={28} fill="currentColor" />}
            </span>
          </button>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-sage-700">
        {state === 'error' ? (
          <p role="alert" className="font-semibold text-red-700">
            {V.error}{' '}
            <a href={watchUrl} target="_blank" rel="noopener noreferrer">
              {V.open}
              <span className="sr-only"> {P.newTab}</span>
            </a>
          </p>
        ) : (
          <p>{position > 5 && state === 'idle' ? V.resume(clock(position)) : V.playHint}</p>
        )}
        {watched >= 80 && (
          <p className="inline-flex items-center gap-1 font-bold text-green-700" title={V.watchedHint}>
            <Icon name="done" size={16} />
            {V.watched}
          </p>
        )}
      </div>
    </div>
  );
}
