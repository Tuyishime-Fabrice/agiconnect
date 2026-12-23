import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { t } from '@/i18n';
import { ApiError, api, getMe } from '@/lib/server-api';
import { Icon } from '@/components/icons';
import { LearnPage, lbtn } from '@/components/learn/learn-ui';
import { learnSignIn, lp, mainUrl } from '@/lib/learn-urls';
import { QuizForm } from './form';
import type { QuizView } from '@/lib/types';
import { lms } from '@/i18n/en/lms';

export const metadata: Metadata = { robots: { index: false } };

/** The course's final quiz (LMS Phase 2 moves quizzes into lessons, with attempts and time limits). */
export default async function QuizPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!(await getMe())) redirect(learnSignIn(`/courses/${slug}/quiz`));
  let v: QuizView;
  try {
    v = await api<QuizView>(`/courses/${encodeURIComponent(slug)}/quiz`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) redirect(lp(`/courses/${slug}`));
    throw e;
  }
  const q = t.learn.quiz;
  const open = v.progress.quizOpen || !!v.progress.passedAt;
  const courseHref = lp(`/courses/${v.course.slug}`);
  return (
    <LearnPage narrow>
      <Link href={courseHref} className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-green-700 no-underline hover:no-underline">
        <Icon name="arrowLeft" size={16} />
        {v.course.title}
      </Link>
      <h1 className="mt-2 font-display text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">{q.title(v.course.title)}</h1>
      {open ? (
        <>
          <p className="mb-8 mt-3 text-sage-700">{q.intro(v.questions.length, v.course.passMark)}</p>
          <QuizForm quiz={v} courseHref={courseHref} certificatesHref={lp('/my')} verifyBase={mainUrl('/verify')} />
        </>
      ) : (
        <div className="mt-8 rounded-2xl border border-forest-100 bg-white p-6 text-center">
          <Icon name="lock" size={28} className="mx-auto text-sage-500" />
          <p className="mt-3 font-bold">{q.locked}</p>
          <Link href={courseHref} className={lbtn('secondary', 'mt-4')}>
            {lms.quiz.back}
          </Link>
        </div>
      )}
    </LearnPage>
  );
}
