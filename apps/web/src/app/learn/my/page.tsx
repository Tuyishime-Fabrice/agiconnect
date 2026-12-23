import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { api, getMe } from '@/lib/server-api';
import { date } from '@/lib/format';
import { Icon } from '@/components/icons';
import { CourseCover, CourseMeta, LearnPage, LearnProgressBar, lbtn } from '@/components/learn/learn-ui';
import { learnSignIn, lp, mainUrl } from '@/lib/learn-urls';
import type { LearnDashboard } from '@/lib/types';
import { lms } from '@/i18n/en/lms';

const M = lms.my;
export const metadata: Metadata = { title: M.title, robots: { index: false } };

type Row = LearnDashboard['courses'][number];

function resumeHref(c: Pick<Row, "slug" | "progress">) {
  return lp(`/courses/${c.slug}${c.progress.resumeLessonId ? `/${c.progress.resumeLessonId}` : ''}`);
}

function CourseRow({ c }: { c: Row }) {
  const p = c.progress;
  return (
    <li className="relative flex gap-4 rounded-2xl border border-forest-100 bg-white p-3 hover:border-forest-200">
      <CourseCover c={c} className="hidden w-40 shrink-0 rounded-xl sm:block" sizes="10rem" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-1">
        <h3 className="font-bold leading-snug">
          <Link href={lp(`/courses/${c.slug}`)} className="text-forest-500 no-underline after:absolute after:inset-0 after:content-[''] hover:underline">
            {c.title}
          </Link>
        </h3>
        <CourseMeta c={c} />
        {p.passedAt ? (
          <p className="mt-auto flex items-center gap-1.5 text-sm font-bold text-green-700">
            <Icon name="done" size={18} />
            {lms.completed}
          </p>
        ) : (
          <div className="mt-auto max-w-sm pt-1">
            <LearnProgressBar percent={p.percent} label={lms.percentDone(p.percent)} />
            <p className="mt-1 text-xs font-semibold text-sage-700">{lms.percentDone(p.percent)}</p>
          </div>
        )}
      </div>
    </li>
  );
}

function Panel({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="rounded-2xl border border-forest-100 bg-white p-5">
      <h2 id={id} className="text-lg font-bold">
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

/** My learning: continue where you left off, courses with progress, deadlines, feedback and certificates. */
export default async function MyLearning() {
  const me = await getMe();
  if (!me) redirect(learnSignIn('/my'));
  const d = await api<LearnDashboard>('/learn/me');
  const inProgress = d.courses.filter((c) => !c.progress.passedAt);
  const done = d.courses.filter((c) => c.progress.passedAt);
  const c = d.continue;

  if (!d.courses.length) {
    return (
      <LearnPage narrow>
        <h1 className="font-display text-[1.75rem] font-extrabold tracking-tight sm:text-4xl">{M.title}</h1>
        <div className="mt-6 rounded-2xl border border-forest-100 bg-white px-6 py-12 text-center">
          <span className="mx-auto inline-flex size-14 items-center justify-center rounded-full bg-green-50 text-green-700">
            <Icon name="book" size={28} />
          </span>
          <h2 className="mt-4 text-xl font-bold">{M.emptyTitle}</h2>
          <p className="mx-auto mt-2 max-w-md text-sage-700">{M.emptyBody}</p>
          <Link href={lp('/')} className={lbtn('primary', 'mt-6')}>
            {M.browse}
            <Icon name="arrowRight" size={18} />
          </Link>
        </div>
        {d.certificates.length > 0 && <Certificates d={d} />}
      </LearnPage>
    );
  }

  return (
    <LearnPage>
      <h1 className="font-display text-[1.75rem] font-extrabold tracking-tight sm:text-4xl">{M.title}</h1>

      {c && (
        <section aria-labelledby="continue-h" className="mt-6 overflow-hidden rounded-2xl border border-forest-100 bg-white sm:grid sm:grid-cols-[16rem_minmax(0,1fr)]">
          <CourseCover c={c} sizes="(min-width: 640px) 16rem, 100vw" />
          <div className="flex flex-col gap-2 p-5">
            <h2 id="continue-h" className="text-xs font-bold uppercase tracking-wide text-green-700">
              {M.continueTitle}
            </h2>
            <p className="text-xl font-bold leading-snug">{c.title}</p>
            {c.resumeLessonTitle && <p className="text-[0.9375rem] text-sage-700">{M.next(c.resumeLessonTitle)}</p>}
            <div className="mt-1 max-w-md">
              <LearnProgressBar percent={c.progress.percent} label={lms.percentDone(c.progress.percent)} size="md" />
              <p className="mt-1 text-xs font-semibold text-sage-700">{lms.percentDone(c.progress.percent)}</p>
            </div>
            <div className="mt-2">
              <Link href={resumeHref(c)} className={lbtn('primary')}>
                {M.continue}
                <Icon name="arrowRight" size={18} />
              </Link>
            </div>
          </div>
        </section>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="grid gap-8">
          <section aria-labelledby="progress-h">
            <h2 id="progress-h" className="text-xl font-bold">
              {M.inProgress} <span className="text-base font-semibold text-sage-600">({inProgress.length})</span>
            </h2>
            {inProgress.length ? (
              <ul className="mt-3 grid gap-3">
                {inProgress.map((x) => (
                  <CourseRow key={x.id} c={x} />
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sage-700">
                {M.noneInProgress}{' '}
                <Link href={lp('/')} className="font-bold">
                  {M.browse}
                </Link>
              </p>
            )}
          </section>
          {done.length > 0 && (
            <section aria-labelledby="done-h">
              <h2 id="done-h" className="text-xl font-bold">
                {M.completed} <span className="text-base font-semibold text-sage-600">({done.length})</span>
              </h2>
              <ul className="mt-3 grid gap-3">
                {done.map((x) => (
                  <CourseRow key={x.id} c={x} />
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="grid gap-4">
          <Panel id="deadlines-h" title={M.deadlines}>
            {d.deadlines.length ? (
              <ul className="grid gap-2 text-sm">
                {d.deadlines.map((x) => (
                  <li key={x.lessonId}>
                    <Link href={lp(`/courses/${x.courseSlug}/${x.lessonId}`)} className="font-bold">
                      {x.title}
                    </Link>
                    <span className="block text-sage-700">{x.courseTitle}</span>
                    <span className={`block font-semibold ${x.overdue ? 'text-terracotta-700' : 'text-sage-700'}`}>{x.overdue ? M.overdueOn(date(x.dueAt)) : M.dueOn(date(x.dueAt))}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-sage-700">{M.deadlinesNone}</p>
            )}
          </Panel>
          <Panel id="feedback-h" title={M.feedback}>
            {d.feedback.length ? (
              <ul className="grid gap-2 text-sm">
                {d.feedback.map((x) => (
                  <li key={x.lessonId + x.at}>
                    <Link href={lp(`/courses/${x.courseSlug}/${x.lessonId}`)} className="font-bold">
                      {x.title}
                    </Link>
                    <span className="block text-sage-700">
                      {x.courseTitle}, {date(x.at)}
                    </span>
                    <span className={`mt-1 inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${x.status === 'approved' ? 'bg-green-100 text-green-800' : 'bg-terracotta-500 text-forest-500'}`}>{M.feedbackStatus[x.status] ?? x.status}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-sage-700">{M.feedbackNone}</p>
            )}
          </Panel>
          <Certificates d={d} />
        </div>
      </div>
    </LearnPage>
  );
}

function Certificates({ d }: { d: LearnDashboard }) {
  return (
    <section aria-labelledby="certs-h" className="mt-0 rounded-2xl border border-forest-100 bg-white p-5">
      <h2 id="certs-h" className="text-lg font-bold">
        {M.certificates}
      </h2>
      {d.certificates.length ? (
        <ul className="mt-3 grid gap-3">
          {d.certificates.map((c) => (
            <li key={c.code} className="flex gap-3">
              <Icon name="award" size={22} className="mt-0.5 shrink-0 text-green-600" />
              <div className="min-w-0 text-sm">
                <p className="font-bold leading-snug">{c.title}</p>
                <p className="text-sage-700">
                  {M.issued(date(c.issuedAt))} · <span className="tabular">{c.code}</span>
                </p>
                <p className="mt-1 flex flex-wrap gap-x-3">
                  <Link href={lp(`/certificates/${c.code}`)} className="font-bold">
                    {M.view}
                    <span className="sr-only">: {c.title}</span>
                  </Link>
                  <a href={`/api/certificates/${c.code}/pdf`} className="font-bold" download>
                    {M.pdf}
                  </a>
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-sage-700">{M.certificatesNone}</p>
      )}
    </section>
  );
}
