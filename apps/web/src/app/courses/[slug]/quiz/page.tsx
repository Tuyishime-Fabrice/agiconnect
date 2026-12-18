import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { t } from '@/i18n';
import { ApiError, api, requireMember } from '@/lib/server-api';
import { Empty, LinkButton } from '@/components/ui';
import { Icon } from '@/components/icons';
import { QuizForm } from './form';
import type { QuizView } from '@/lib/types';

export const metadata: Metadata = { robots: { index: false } };

export default async function QuizPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await requireMember(`/courses/${slug}/quiz`);
  let v: QuizView;
  try {
    v = await api<QuizView>(`/courses/${slug}/quiz`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) redirect(`/courses/${slug}`);
    throw e;
  }
  const q = t.learn.quiz;
  const open = v.progress.quizOpen || !!v.progress.passedAt;
  return (
    <div className="mx-auto max-w-3xl pt-2">
      <Link href={`/courses/${v.course.slug}`} className="mb-5 inline-flex items-center gap-1 text-sm font-bold no-underline">
        <Icon name="chevron" size={16} className="rotate-180" />
        {v.course.title}
      </Link>
      <h1 className="display text-3xl sm:text-4xl">{q.title(v.course.title)}</h1>
      {open ? (
        <>
          <p className="mb-8 mt-3 text-sage-700">{q.intro(v.questions.length, v.course.passMark)}</p>
          <QuizForm quiz={v} />
        </>
      ) : (
        <div className="mt-8">
          <Empty icon="lock" title={q.locked} action={<LinkButton href={`/courses/${v.course.slug}`}>{q.backToCourse}</LinkButton>} />
        </div>
      )}
    </div>
  );
}
