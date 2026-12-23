import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ApiError, api, getMe } from '@/lib/server-api';
import { isLowData } from '@/lib/low-data';
import { fileSize } from '@/lib/format';
import { Icon } from '@/components/icons';
import { KindIcon, LearnProgressBar, Outline, lbtn } from '@/components/learn/learn-ui';
import { CompleteButton, OutlineDrawer, VideoLesson } from '@/components/learn/learn-client';
import { AssignmentLesson, QuizLesson } from '@/components/learn/lesson-work-lazy';
import { learnSignIn, lp, mainUrl } from '@/lib/learn-urls';
import type { LearnLesson } from '@/lib/types';
import { lms } from '@/i18n/en/lms';

const P = lms.player;

/** Code blocks and tables can scroll sideways on a phone, so keyboard users must be able to reach them (WCAG 2.1.1). */
const scrollable = (html: string) => html.replace(/<(pre|table)(?=[\s>])/g, '<$1 tabindex="0"');
export const metadata: Metadata = { robots: { index: false } };

async function load(slug: string, lessonId: string): Promise<LearnLesson> {
  try {
    return await api<LearnLesson>(`/learn/courses/${encodeURIComponent(slug)}/lessons/${encodeURIComponent(lessonId)}`);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) notFound();
    if (e instanceof ApiError && e.status === 401) redirect(learnSignIn(`/courses/${slug}/${lessonId}`));
    throw e;
  }
}

/**
 * The course player: outline on the left (a drawer on phones), the lesson in the middle, course progress at the top,
 * and Previous, Mark as complete and Next at the bottom. Opening a lesson makes it the one to come back to.
 */
export default async function Player({ params }: { params: Promise<{ slug: string; lessonId: string }> }) {
  const { slug, lessonId } = await params;
  const me = await getMe();
  if (!me) redirect(learnSignIn(`/courses/${slug}/${lessonId}`));
  const [v, lite] = await Promise.all([load(slug, lessonId), isLowData(me)]);
  const l = v.lesson;
  const base = lp(`/courses/${v.course.slug}`);
  const mod = v.modules.find((m) => m.lessons.some((x) => x.id === l.id));
  const last = !v.nextId;
  const nextHref = v.nextId ? `${base}/${v.nextId}` : v.finalQuiz ? `${base}/quiz` : base;
  const nextLabel = v.nextId ? P.next : v.finalQuiz ? P.toQuiz : P.finish;
  const passed = !!v.progress.passedAt;
  const selfCompleting = l.kind === 'quiz' || l.kind === 'assignment';

  const outline = <Outline modules={v.modules} slug={v.course.slug} current={l.id} finalQuiz={v.finalQuiz} compact />;
  const courseHead = (
    <div className="px-2 pb-4">
      <Link href={base} className="text-sm font-bold leading-snug text-forest-500 no-underline hover:underline">
        {v.course.title}
      </Link>
      {v.course.isDemo && <span className="ml-2 rounded bg-terracotta-500 px-1.5 py-px align-middle text-[11px] font-bold uppercase text-forest-500">{lms.demo}</span>}
      <div className="mt-3">
        <LearnProgressBar percent={v.progress.percent} label={P.progress(v.progress.percent)} />
        <p className="mt-1.5 text-xs font-semibold text-sage-700">{P.progress(v.progress.percent)}</p>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[90rem] lg:grid lg:grid-cols-[20rem_minmax(0,1fr)]">
      <aside aria-label={P.outline} className="hidden border-r border-forest-100 bg-white lg:sticky lg:top-16 lg:block lg:h-[calc(100dvh-4rem)] lg:overflow-y-auto lg:p-4">
        {courseHead}
        {outline}
      </aside>

      <div className="flex min-h-[calc(100dvh-7rem)] min-w-0 flex-col">
        {/* Course progress, always at the top of the lesson. */}
        <div className="border-b border-forest-100 bg-white/90 px-4 py-2.5 sm:px-6 lg:sticky lg:top-16 lg:z-20">
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            <OutlineDrawer title={P.outline}>
              {courseHead}
              {outline}
            </OutlineDrawer>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-sage-700 lg:hidden">{v.course.title}</p>
              <div className="flex items-center gap-3">
                <div className="flex-1">
                  <LearnProgressBar percent={v.progress.percent} label={P.progress(v.progress.percent)} />
                </div>
                <span className="shrink-0 text-xs font-bold tabular-nums text-forest-500">{v.progress.percent}%</span>
              </div>
            </div>
          </div>
        </div>

        <article className="mx-auto w-full max-w-3xl flex-1 px-4 pb-10 pt-6 sm:px-6 sm:pt-8" aria-labelledby="lesson-title">
          {passed && (
            <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-green-200 bg-green-50 p-4">
              <Icon name="award" size={24} className="shrink-0 self-start text-green-700" />
              <p className="min-w-[12rem] flex-1">
                <span className="block font-bold">{P.passedTitle}</span>
                <span className="block text-sm text-sage-700">{P.passedBody}</span>
              </p>
              {v.progress.certificateCode && (
                <a href={lp(`/certificates/${v.progress.certificateCode}`)} className={lbtn('secondary', 'min-h-10 text-sm')}>
                  {P.seeCertificate}
                </a>
              )}
            </div>
          )}
          {!passed && v.progress.quizOpen && v.finalQuiz && (
            <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-green-200 bg-green-50 p-4">
              <p className="min-w-[12rem] flex-1">
                <span className="block font-bold">{P.quizReadyTitle}</span>
                <span className="block text-sm text-sage-700">{P.quizReadyBody}</span>
              </p>
              <Link href={`${base}/quiz`} className={lbtn('primary', 'min-h-10 text-sm')}>
                {P.toQuiz}
              </Link>
            </div>
          )}

          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-sage-700">
            {mod && <span className="font-semibold">{mod.title}</span>}
            {mod && <span aria-hidden="true">·</span>}
            <span>{P.lessonOf(v.index + 1, v.total)}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <KindIcon kind={l.kind} size={15} />
              {lms.course.kinds[l.kind] ?? l.kind}, {P.minutes(l.minutes)}
            </span>
          </p>
          <h1 id="lesson-title" className="mt-2 font-display text-[1.625rem] font-extrabold leading-tight tracking-tight sm:text-[2.125rem]">
            {l.title}
          </h1>
          {!l.required && <p className="mt-2 text-sm font-semibold text-sage-700">{P.optional}</p>}

          {v.locked ? (
            <div className="mt-8 rounded-2xl border border-forest-100 bg-white p-6 text-center">
              <span className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-forest-50 text-forest-500">
                <Icon name="lock" size={24} />
              </span>
              <h2 className="mt-3 text-lg font-bold">{P.lockedTitle}</h2>
              <p className="mx-auto mt-1 max-w-md text-[0.9375rem] text-sage-700">{P.lockedBody}</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <a href={mainUrl('/membership')} className={lbtn('primary')}>
                  {P.upgrade}
                </a>
                <Link href={base} className={lbtn('quiet')}>
                  {P.seeOutline}
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-6 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-8">
              {l.video && (
                <section aria-label={lms.course.kinds.video}>
                  <VideoLesson lessonId={l.id} youtubeId={l.video.youtubeId} title={l.title} position={l.video.position} percent={l.video.percent} lite={lite} unavailable={l.video.unavailable} />
                  {(l.video.summary || l.video.keyPoints.length > 0) && (
                    <div className="mt-8 grid gap-6">
                      {l.video.summary && (
                        <div>
                          <h2 className="text-xl font-bold">{lms.video.summary}</h2>
                          <div className="lesson-text mt-2" dangerouslySetInnerHTML={{ __html: l.video.summary }} />
                        </div>
                      )}
                      {l.video.keyPoints.length > 0 && (
                        <div className="rounded-2xl border border-forest-100 bg-white p-5">
                          <h2 className="text-lg font-bold">{lms.video.keyPoints}</h2>
                          <ul className="mt-3 grid gap-2">
                            {l.video.keyPoints.map((k) => (
                              <li key={k} className="flex gap-2.5">
                                <Icon name="check" size={18} className="mt-0.5 shrink-0 text-green-600" />
                                {k}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              )}
              {/* Sanitised on save by the API (allow-list), like every lesson body. */}
              {l.body && <div className="lesson-text" dangerouslySetInnerHTML={{ __html: scrollable(l.body) }} />}
              {l.file && (
                <a href={l.file.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-2xl border border-forest-100 bg-white p-4 no-underline hover:border-forest-300 hover:no-underline">
                  <Icon name="video" size={24} className="shrink-0 text-green-600" />
                  <span>
                    <span className="block font-bold">
                      {P.fileVideo} <span className="sr-only">{P.newTab}</span>
                    </span>
                    <span className="block text-sm text-sage-700">{l.file.mb ? P.fileVideoSize(l.file.mb) : P.fileVideoNoSize}</span>
                  </span>
                </a>
              )}
              {l.quiz && <QuizLesson lessonId={l.id} slug={v.course.slug} quiz={l.quiz} />}
              {l.assignment && <AssignmentLesson lessonId={l.id} slug={v.course.slug} assignment={l.assignment} />}
              {l.notes && (
                <a href={l.notes.url} download className="flex items-center gap-3 rounded-2xl border border-forest-100 bg-white p-4 no-underline hover:border-forest-300 hover:no-underline">
                  <Icon name="download" size={24} className="shrink-0 text-green-600" />
                  <span>
                    <span className="block font-bold">{P.notesDownload}</span>
                    <span className="block text-sm text-sage-700">{P.notesSize(fileSize(l.notes.bytes))}</span>
                  </span>
                </a>
              )}
            </div>
          )}
        </article>

        {/* Previous, Mark as complete and Next stay in reach at the bottom of the screen. */}
        <nav aria-label={P.lessonNav} className="sticky bottom-0 z-20 border-t border-forest-100 bg-white/95 px-3 py-2.5 supports-[backdrop-filter]:bg-white/85 supports-[backdrop-filter]:backdrop-blur sm:px-6">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-2">
            {v.prevId ? (
              <Link href={`${base}/${v.prevId}`} className={lbtn('quiet', 'px-2.5 sm:px-4')} rel="prev">
                <Icon name="arrowLeft" size={18} />
                <span className="sr-only sm:not-sr-only">{P.prev}</span>
              </Link>
            ) : (
              <span className="w-11 sm:w-24" />
            )}
            {/* A quiz completes when passed and an assignment when approved, so they have no button. */}
            {!v.locked && !selfCompleting && <CompleteButton lessonId={l.id} done={l.done} />}
            {!v.locked && selfCompleting && (
              <span className="inline-flex items-center gap-1.5 text-center text-xs font-semibold text-sage-700 sm:text-sm">
                {l.done && <Icon name="done" size={18} className="text-green-600" />}
                {l.done ? P.completed : l.kind === 'quiz' ? P.completesByQuiz : P.completesByReview}
              </span>
            )}
            <Link href={nextHref} className={lbtn(l.done || v.locked ? 'primary' : 'secondary', 'px-2.5 sm:px-4')} rel={last ? undefined : 'next'}>
              <span className="sr-only sm:not-sr-only">{nextLabel}</span>
              <Icon name="arrowRight" size={18} />
            </Link>
          </div>
        </nav>
      </div>
    </div>
  );
}
