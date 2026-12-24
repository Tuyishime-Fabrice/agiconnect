import Link from 'next/link';
import type { ReactNode } from 'react';
import { Icon, Mark } from '@/components/icons';
import { Avatar } from '@/components/avatar';
import { LowDataToggle, SignOutButton } from '@/components/client-bits';
import { cx } from '@/components/ui';
import { lbtn } from './learn-buttons';
export { lbtn };
import { learnSignIn, lp, mainUrl } from '@/lib/learn-urls';
import type { LearnCard, LearnModule, LearnProgress, Me } from '@/lib/types';
import { lms } from '@/i18n/en/lms';

const L = lms;

/** The AGI Learn top bar: logo, My learning, Browse courses, Back to AGI Connect and the profile menu. */
export function LearnTopBar({ me, lowData, current }: { me: Me | null; lowData: boolean; current: 'browse' | 'my' | null }) {
  const nav = [
    { key: 'browse', href: lp('/'), label: L.nav.browse, short: L.nav.browseShort },
    // Signed out: straight to sign-in on the main site, then back to My learning.
    { key: 'my', href: me ? lp('/my') : learnSignIn('/my'), label: L.nav.my, short: L.nav.my },
  ] as const;
  const navLink = (active: boolean) =>
    cx(
      'relative inline-flex min-h-11 items-center whitespace-nowrap px-1 text-sm font-semibold md:text-[0.9375rem] no-underline hover:no-underline',
      active ? 'text-forest-500 after:absolute after:inset-x-1 after:bottom-0 after:h-[3px] after:rounded-full after:bg-green-500' : 'text-sage-700 hover:text-forest-500',
    );
  return (
    <header className="sticky top-0 z-30 border-b border-forest-100 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto flex h-16 max-w-[90rem] items-center gap-3 px-4 sm:px-6">
        <Link href={lp('/')} className="flex shrink-0 items-center gap-2 rounded-lg text-forest-500 no-underline hover:no-underline" aria-label={L.name}>
          <Mark size={28} tone="light" />
          <span className="font-display text-[1.0625rem] font-extrabold tracking-tight">
            AGI <span className="text-green-600">Learn</span>
          </span>
        </Link>
        <nav aria-label={L.nav.label} className="ml-6 hidden h-full items-stretch gap-6 md:flex">
          {nav.map((n) => (
            <Link key={n.key} href={n.href} prefetch={me ? undefined : false} aria-current={current === n.key ? 'page' : undefined} className={navLink(current === n.key)}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <a href={mainUrl('/')} className="hidden min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-sage-700 no-underline hover:bg-forest-50 hover:text-forest-500 hover:no-underline md:inline-flex">
            <Icon name="arrowLeft" size={16} />
            {L.nav.back}
          </a>
          {me ? <ProfileMenu me={me} lowData={lowData} /> : <a href={learnSignIn('/')} className={lbtn('secondary', 'min-h-10 px-3 text-sm')}>{L.nav.signIn}</a>}
        </div>
      </div>
      {/* Phones: the two sections and the way back sit in a second row, always visible. */}
      <div className="flex items-center gap-4 overflow-x-auto border-t border-forest-100/70 px-4 md:hidden">
        <nav aria-label={L.nav.label} className="flex items-stretch gap-4">
          {nav.map((n) => (
            <Link key={n.key} href={n.href} prefetch={me ? undefined : false} aria-current={current === n.key ? 'page' : undefined} className={navLink(current === n.key)}>
              {n.short}
            </Link>
          ))}
        </nav>
        <a href={mainUrl('/')} className="ml-auto inline-flex min-h-11 shrink-0 items-center gap-1 whitespace-nowrap text-sm font-semibold text-sage-700 no-underline hover:text-forest-500 hover:no-underline">
          <Icon name="arrowLeft" size={16} />
          <span className="sr-only">{L.nav.back}</span>
          <span aria-hidden="true">{L.nav.backShort}</span>
        </a>
      </div>
    </header>
  );
}

/** A plain disclosure menu: works without JavaScript and with the keyboard. */
function ProfileMenu({ me, lowData }: { me: Me; lowData: boolean }) {
  const name = `${me.firstName} ${me.lastName}`.trim() || me.email;
  const item = 'flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-sm font-semibold text-forest-500 no-underline hover:bg-forest-50 hover:no-underline';
  return (
    <details className="learn-menu relative">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full p-1 pr-2 hover:bg-forest-50 [&::-webkit-details-marker]:hidden">
        <Avatar name={name} url={me.photoUrl} size={34} />
        <span className="sr-only">{L.nav.menu}</span>
        <Icon name="chevron" size={16} className="rotate-90 text-sage-600" />
      </summary>
      <div className="absolute right-0 top-[calc(100%+0.5rem)] z-40 w-72 rounded-2xl border border-forest-100 bg-white p-2 shadow-[0_18px_40px_-20px_rgba(15,46,37,0.45)]">
        <p className="truncate px-3 pb-2 pt-1.5 text-sm">
          <span className="block font-bold">{name}</span>
          <span className="block truncate text-xs text-sage-600">{me.email}</span>
        </p>
        <div className="border-t border-forest-100 pt-1">
          <a href={mainUrl('/me/profile')} className={item}>
            <Icon name="user" size={18} className="text-sage-600" />
            {L.nav.profile}
          </a>
          <a href={mainUrl('/me/certificates')} className={item}>
            <Icon name="award" size={18} className="text-sage-600" />
            {L.nav.certificates}
          </a>
          <a href={mainUrl('/me/settings')} className={item}>
            <Icon name="settings" size={18} className="text-sage-600" />
            {L.nav.settings}
          </a>
          {me.permissions.includes('library.manage') && (
            <a href={mainUrl('/admin/courses')} className={item}>
              <Icon name="shield" size={18} className="text-sage-600" />
              {L.nav.admin}
            </a>
          )}
        </div>
        <div className="mt-1 border-t border-forest-100 pt-1">
          <LowDataToggle on={lowData} variant="light" />
        </div>
        <div className="mt-1 border-t border-forest-100 pt-1">
          <a href={mainUrl('/')} className={cx(item, 'md:hidden')}>
            <Icon name="arrowLeft" size={18} className="text-sage-600" />
            {L.nav.back}
          </a>
          <SignOutButton className={cx(item, 'w-full text-left')} />
        </div>
      </div>
    </details>
  );
}

export function LearnProgressBar({ percent, label, size = 'sm' }: { percent: number; label: string; size?: 'sm' | 'md' }) {
  return (
    <div>
      <div className={cx('overflow-hidden rounded-full bg-forest-100', size === 'md' ? 'h-2.5' : 'h-1.5')} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={label}>
        <div className="h-full rounded-full bg-green-500 transition-[width] duration-300" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

/**
 * Course cover: the uploaded image, or a drawn cover in the brand colours (no download at all). In Lite mode
 * images are hidden, so the drawn cover shows instead.
 */
export function CourseCover({ c, className, sizes = '(min-width: 1024px) 33vw, 100vw' }: { c: Pick<LearnCard, 'coverUrl' | 'title' | 'isDemo' | 'level'>; className?: string; sizes?: string }) {
  return (
    <div className={cx('relative aspect-[12/5] overflow-hidden bg-forest-500 sm:aspect-[16/9]', className)}>
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(120%_90%_at_100%_0%,var(--color-green-600)_0%,transparent_60%),radial-gradient(80%_70%_at_0%_100%,rgb(232_112_74/0.35)_0%,transparent_60%)]" />
      <div aria-hidden="true" className="absolute bottom-3 right-3 opacity-90">
        <Mark size={44} />
      </div>
      {c.coverUrl && <img src={c.coverUrl} alt="" sizes={sizes} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />}
      {c.isDemo && <span className="absolute left-3 top-3 rounded-md bg-terracotta-500 px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-forest-500">{L.demo}</span>}
    </div>
  );
}

export function PriceTag({ free }: { free: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold', free ? 'bg-green-50 text-green-700' : 'bg-forest-50 text-forest-500')}>
      {!free && <Icon name="lock" size={12} />}
      {free ? L.free : L.paid}
    </span>
  );
}

export function CourseMeta({ c }: { c: Pick<LearnCard, 'level' | 'estimatedMinutes' | 'lessonCount'> }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 text-sm text-sage-700">
      <span>{L.levels[c.level] ?? c.level}</span>
      <span aria-hidden="true">·</span>
      <span>{L.duration(c.estimatedMinutes)}</span>
      <span aria-hidden="true">·</span>
      <span>{L.lessons(c.lessonCount)}</span>
    </p>
  );
}

/** Catalogue card: cover, title, level, length, lessons and, once started, the learner's progress. */
export function LearnCourseCard({ c }: { c: LearnCard }) {
  const p = c.progress;
  return (
    <li className="group relative flex flex-col overflow-hidden rounded-2xl border border-forest-100 bg-white transition-[border-color,box-shadow] duration-150 focus-within:border-forest-300 hover:border-forest-200 hover:shadow-[0_14px_32px_-24px_rgba(15,46,37,0.5)]">
      <CourseCover c={c} />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div>
          <PriceTag free={c.isFree} />
        </div>
        <h3 className="text-[1.0625rem] font-bold leading-snug">
          <Link href={lp(`/courses/${c.slug}`)} aria-label={L.catalogue.open(c.title)} className="text-forest-500 no-underline after:absolute after:inset-0 after:content-[''] hover:underline">
            {c.title}
          </Link>
        </h3>
        {c.summary && <p className="line-clamp-2 text-sm text-sage-700">{c.summary}</p>}
        <div className="mt-auto pt-2">
          <CourseMeta c={c} />
          {p && (
            <div className="mt-3">
              {p.passedAt ? (
                <p className="flex items-center gap-1.5 text-sm font-bold text-green-700">
                  <Icon name="done" size={18} />
                  {L.completed}
                </p>
              ) : (
                <>
                  <LearnProgressBar percent={p.percent} label={L.percentDone(p.percent)} />
                  <p className="mt-1.5 text-xs font-semibold text-sage-700">{L.percentDone(p.percent)}</p>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

export function KindIcon({ kind, size = 18, className }: { kind: string; size?: number; className?: string }) {
  const name = kind === 'video' ? 'video' : kind === 'quiz' ? 'question' : kind === 'assignment' ? 'flag' : 'text';
  return <Icon name={name} size={size} className={className} />;
}

/** The state at the start of an outline row: a tick when done, a lock when locked, else an empty ring. */
function RowState({ done, locked }: { done: boolean; locked: boolean }) {
  if (locked) return <Icon name="lock" size={18} className="shrink-0 text-sage-500" />;
  if (done) return <Icon name="done" size={20} className="shrink-0 text-green-600" />;
  return <Icon name="ring" size={20} className="shrink-0 text-forest-200" />;
}

/**
 * Course outline: modules with their lessons, ticks for completed lessons and locks for locked ones.
 * Used on the course page and in the player (current = the open lesson).
 */
export function Outline({
  modules,
  slug,
  current,
  finalQuiz,
  compact = false,
}: {
  modules: LearnModule[];
  slug: string;
  current?: string;
  finalQuiz?: { questions: number; passMark: number; open: boolean } | null;
  compact?: boolean;
}) {
  return (
    <div className="grid gap-4">
      {modules.map((m, mi) => {
        const done = m.lessons.filter((l) => l.done).length;
        return (
          <section key={m.id} aria-labelledby={`mod-${m.id}`}>
            <h3 id={`mod-${m.id}`} className={cx('flex items-baseline justify-between gap-3 font-bold', compact ? 'px-2 text-sm' : 'text-base')}>
              <span>{m.title}</span>
              <span className="shrink-0 text-xs font-semibold text-sage-600">
                {done}/{m.lessons.length}
              </span>
            </h3>
            <ol className={cx('mt-1.5 grid', compact ? 'gap-0.5' : 'gap-1')}>
              {m.lessons.map((l) => {
                const isCurrent = l.id === current;
                return (
                  <li key={l.id}>
                    <Link
                      href={lp(`/courses/${slug}/${l.id}`)}
                      prefetch={false}
                      aria-current={isCurrent ? 'page' : undefined}
                      className={cx(
                        'flex min-h-11 items-center gap-3 rounded-xl px-2 py-2 text-sm no-underline hover:no-underline',
                        isCurrent ? 'bg-green-50 font-bold text-forest-500 ring-1 ring-inset ring-green-200' : 'text-forest-500 hover:bg-forest-50',
                      )}
                    >
                      <RowState done={l.done} locked={l.locked} />
                      <span className="min-w-0 flex-1">
                        <span className="block leading-snug">{l.title}</span>
                        <span className="mt-0.5 flex items-center gap-1.5 text-xs font-normal text-sage-600">
                          <KindIcon kind={l.kind} size={14} />
                          {lms.course.kinds[l.kind] ?? l.kind}
                          <span aria-hidden="true">·</span>
                          {lms.player.minutes(l.minutes)}
                          {!l.required && (
                            <>
                              <span aria-hidden="true">·</span>
                              {lms.course.optional}
                            </>
                          )}
                        </span>
                      </span>
                      <span className="sr-only">{l.locked ? lms.course.locked : l.done ? lms.course.done : ''}</span>
                    </Link>
                  </li>
                );
              })}
              {mi === modules.length - 1 && finalQuiz && (
                <li>
                  <Link
                    href={lp(`/courses/${slug}/quiz`)}
                    prefetch={false}
                    aria-current={current === 'quiz' ? 'page' : undefined}
                    className={cx(
                      'flex min-h-11 items-center gap-3 rounded-xl px-2 py-2 text-sm no-underline hover:no-underline',
                      current === 'quiz' ? 'bg-green-50 font-bold ring-1 ring-inset ring-green-200' : 'hover:bg-forest-50',
                    )}
                  >
                    <RowState done={false} locked={!finalQuiz.open} />
                    <span className="min-w-0 flex-1">
                      <span className="block leading-snug">{lms.course.finalQuiz}</span>
                      <span className="mt-0.5 block text-xs font-normal text-sage-600">{lms.course.finalQuizMeta(finalQuiz.questions, finalQuiz.passMark)}</span>
                    </span>
                  </Link>
                </li>
              )}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

/** Page wrapper for AGI Learn pages other than the player. */
export function LearnPage({ children, narrow = false }: { children: ReactNode; narrow?: boolean }) {
  return <div className={cx('mx-auto w-full px-4 pb-16 pt-6 sm:px-6 sm:pt-8', narrow ? 'max-w-4xl' : 'max-w-6xl')}>{children}</div>;
}

export function progressLabel(p: LearnProgress) {
  return lms.percentDone(p.percent);
}
