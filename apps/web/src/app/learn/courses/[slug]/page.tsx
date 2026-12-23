import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ApiError, api, getPillars } from '@/lib/server-api';
import { Icon } from '@/components/icons';
import { Avatar } from '@/components/avatar';
import { Prose } from '@/components/prose';
import { PillarChips } from '@/components/ui';
import { CourseCover, LearnPage, LearnProgressBar, Outline, PriceTag, lbtn } from '@/components/learn/learn-ui';
import { EnrolButton } from '@/components/learn/learn-client';
import { learnSignIn, lp, mainUrl } from '@/lib/learn-urls';
import type { LearnCourse } from '@/lib/types';
import { lms } from '@/i18n/en/lms';

const C = lms.course;

async function load(slug: string) {
  try {
    return await api<LearnCourse>(`/learn/courses/${encodeURIComponent(slug)}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = await load(slug);
  return { title: c.title, description: c.summary };
}

/** The one main action: Enroll, Continue, Review, Upgrade or Sign in. */
function MainAction({ c }: { c: LearnCourse }) {
  const first = c.modules[0]?.lessons[0]?.id;
  switch (c.cta) {
    case 'sign_in':
      return (
        <>
          <a href={learnSignIn(`/courses/${c.slug}`)} className={lbtn('primary', 'w-full')}>
            {C.signIn}
          </a>
          <p className="mt-2 text-center text-sm text-sage-700">
            {C.joinHint}{' '}
            <a href={mainUrl(`/join?next=${encodeURIComponent(`/learn/courses/${c.slug}`)}`)} className="font-bold">
              {lms.nav.join}
            </a>
          </p>
        </>
      );
    case 'upgrade':
      return (
        <>
          <a href={mainUrl('/membership')} className={lbtn('primary', 'w-full')}>
            <Icon name="lock" size={18} />
            {C.upgrade}
          </a>
          <p className="mt-2 text-center text-sm text-sage-700">{C.upgradeHint}</p>
        </>
      );
    case 'enrol':
      return (
        <>
          <EnrolButton courseId={c.id} slug={c.slug} label={c.isFree ? C.enrol : C.enrolPaid} hrefBase={lp(`/courses/${c.slug}`)} />
          {c.isFree && <p className="mt-2 text-center text-sm text-sage-700">{C.freeHint}</p>}
        </>
      );
    case 'review':
      return (
        <Link href={lp(`/courses/${c.slug}/${c.progress?.resumeLessonId ?? first}`)} className={lbtn('secondary', 'w-full')}>
          {C.review}
        </Link>
      );
    default:
      return (
        <Link href={lp(`/courses/${c.slug}/${c.progress?.resumeLessonId ?? first}`)} className={lbtn('primary', 'w-full')}>
          {C.continue}
          <Icon name="arrowRight" size={18} />
        </Link>
      );
  }
}

export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [c, pillars] = await Promise.all([load(slug), getPillars()]);
  const p = c.progress;
  const required = c.modules.flatMap((m) => m.lessons).filter((l) => l.required).length;
  const resume = p?.resumeLessonId ? c.modules.flatMap((m) => m.lessons).find((l) => l.id === p.resumeLessonId) : null;
  return (
    <LearnPage>
      <Link href={lp('/')} className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-green-700 no-underline hover:no-underline">
        <Icon name="arrowLeft" size={16} />
        {C.back}
      </Link>
      {c.status !== 'published' && (
        <p className="mt-2 rounded-xl border border-terracotta-200 bg-terracotta-50 px-4 py-2 text-sm font-semibold">{c.status === 'draft' ? C.draft : C.retired}</p>
      )}

      <div className="mt-3 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {c.isDemo && <span className="rounded-md bg-terracotta-500 px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-forest-500">{lms.demo}</span>}
            <PriceTag free={c.isFree} />
            <span className="rounded-md bg-white px-2 py-0.5 text-xs font-bold text-sage-700 ring-1 ring-inset ring-forest-100">{lms.levels[c.level] ?? c.level}</span>
          </div>
          <h1 className="mt-3 font-display text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-[2.5rem]">{c.title}</h1>
          {c.summary && <p className="mt-3 max-w-2xl text-lg text-sage-700">{c.summary}</p>}
          {c.isDemo && <p className="mt-3 text-sm font-semibold text-sage-700">{C.demoNote}</p>}
          <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <div className="flex items-center gap-1.5">
              <Icon name="clock" size={16} className="text-green-600" />
              <dt className="sr-only">{C.length}</dt>
              <dd>{lms.duration(c.estimatedMinutes)}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Icon name="list" size={16} className="text-green-600" />
              <dt className="sr-only">{C.lessonsLabel}</dt>
              <dd>
                {lms.lessons(c.lessonCount)}, {lms.modules(c.modules.length).toLowerCase()}
              </dd>
            </div>
            {c.certificateEnabled && (
              <div className="flex items-center gap-1.5">
                <Icon name="award" size={16} className="text-green-600" />
                <dt className="sr-only">{C.certificate}</dt>
                <dd>{C.certificate}</dd>
              </div>
            )}
          </dl>
          <div className="mt-4">
            <PillarChips ids={c.pillarIds} pillars={pillars} />
          </div>
        </div>

        {/* The action card: on phones it follows the title, on large screens it stays beside the page. */}
        <aside className="overflow-hidden rounded-2xl border border-forest-100 bg-white lg:sticky lg:top-24 lg:row-span-2">
          <CourseCover c={c} sizes="(min-width: 1024px) 22rem, 100vw" />
          <div className="p-4">
            {p?.passedAt ? (
              <p className="mb-3 flex items-center gap-1.5 font-bold text-green-700">
                <Icon name="done" size={20} />
                {C.passedTitle}
              </p>
            ) : p?.started ? (
              <div className="mb-4">
                <div className="mb-1.5 flex justify-between text-sm font-semibold">
                  <span>{lms.percentDone(p.percent)}</span>
                  <span className="text-sage-600">
                    {p.done}/{p.total}
                  </span>
                </div>
                <LearnProgressBar percent={p.percent} label={lms.percentDone(p.percent)} size="md" />
                {resume && <p className="mt-2 truncate text-sm text-sage-700">{C.nextUp(resume.title)}</p>}
              </div>
            ) : null}
            <MainAction c={c} />
            {p?.certificateCode && (
              <a href={lp(`/certificates/${p.certificateCode}`)} className={lbtn('quiet', 'mt-2 w-full')}>
                <Icon name="award" size={18} />
                {C.seeCertificate}
              </a>
            )}
          </div>
        </aside>

        <div className="grid min-w-0 gap-10">
          {c.outcomes.length > 0 && (
            <section aria-labelledby="learn-h" className="rounded-2xl border border-forest-100 bg-white p-5">
              <h2 id="learn-h" className="text-xl font-bold">
                {C.learn}
              </h2>
              <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {c.outcomes.map((o) => (
                  <li key={o} className="flex gap-2.5 text-[0.9375rem]">
                    <Icon name="check" size={18} className="mt-0.5 shrink-0 text-green-600" />
                    {o}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {c.audience && (
            <section aria-labelledby="who-h">
              <h2 id="who-h" className="text-xl font-bold">
                {C.audience}
              </h2>
              <p className="mt-2 max-w-2xl text-[1.0625rem] text-forest-500">{c.audience}</p>
            </section>
          )}

          {c.description && (
            <section aria-labelledby="about-h">
              <h2 id="about-h" className="mb-2 text-xl font-bold">
                {C.about}
              </h2>
              <Prose html={c.description} />
            </section>
          )}

          <section aria-labelledby="outline-h">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="outline-h" className="text-xl font-bold">
                {C.outline}
              </h2>
              <p className="text-sm text-sage-700">
                {lms.modules(c.modules.length)} · {lms.lessons(c.lessonCount)}
              </p>
            </div>
            <div className="mt-3 rounded-2xl border border-forest-100 bg-white p-3 sm:p-4">
              <Outline modules={c.modules} slug={c.slug} finalQuiz={c.finalQuiz} />
            </div>
          </section>

          {c.instructors.length > 0 && (
            <section aria-labelledby="inst-h">
              <h2 id="inst-h" className="text-xl font-bold">
                {c.instructors.length > 1 ? C.instructors : C.instructor}
              </h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {c.instructors.map((i) => (
                  <li key={i.name} className="flex items-center gap-3 rounded-2xl border border-forest-100 bg-white p-4">
                    <Avatar name={i.name} url={i.photoUrl} size={48} />
                    <span>
                      <span className="block font-bold">{i.name}</span>
                      {i.headline && <span className="block text-sm text-sage-700">{i.headline}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="cert-h" className="rounded-2xl border border-forest-100 bg-white p-5">
            <h2 id="cert-h" className="flex items-center gap-2 text-xl font-bold">
              <Icon name="award" size={22} className="text-green-600" />
              {C.certificate}
            </h2>
            {c.certificateEnabled ? (
              <>
                <p className="mt-2 text-[0.9375rem]">{C.certificateBody(!!c.finalQuiz, c.passMark)}</p>
                {c.cpdMinutes > 0 && <p className="mt-1 text-[0.9375rem] text-sage-700">{C.cpd(c.cpdMinutes)}</p>}
                {required < c.lessonCount && <p className="mt-1 text-sm text-sage-600">{C.optionalCount(c.lessonCount - required)}</p>}
              </>
            ) : (
              <p className="mt-2 text-[0.9375rem] text-sage-700">{C.noCertificate}</p>
            )}
          </section>
        </div>
      </div>
    </LearnPage>
  );
}
