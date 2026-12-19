import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { t } from '@/i18n';
import { ApiError, api, requireMember } from '@/lib/server-api';
import { Icon } from '@/components/icons';
import { Prose } from '@/components/prose';
import { ProgressBar } from '@/components/courses';
import { fileSize } from '@/lib/format';
import { LessonActions } from './actions';
import type { LessonView } from '@/lib/types';

export const metadata: Metadata = { robots: { index: false } };

export default async function LessonPage({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  await requireMember(`/courses/${slug}/lessons/${id}`);
  let v: LessonView;
  try {
    v = await api<LessonView>(`/courses/${slug}/lessons/${id}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    // Not open on this plan: the course page explains why and how to get access.
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) redirect(`/courses/${slug}`);
    throw e;
  }
  const l = t.learn.lesson;
  const x = v.lesson;
  const position = Math.round(((v.index + 1) / v.total) * 100);
  return (
    <article className="mx-auto max-w-3xl pt-2">
      <Link href={`/courses/${v.course.slug}`} className="mb-5 inline-flex items-center gap-1 text-sm font-bold no-underline">
        <Icon name="chevron" size={16} className="rotate-180" />
        {v.course.title}
      </Link>
      <ProgressBar percent={position} label={l.of(v.index + 1, v.total)} />
      <h1 className="display mt-6 text-3xl sm:text-4xl">{x.title}</h1>
      <p className="mt-2 flex items-center gap-2 text-sm text-sage-600">
        <Icon name="clock" size={16} />
        {l.read(x.minutes)}
      </p>

      {x.videoUrl && (
        <div className="mt-6 flex flex-col gap-2 rounded-3xl border border-forest-100/70 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-sage-700">{x.videoMb ? l.videoSize(x.videoMb) : l.videoNoSize}</p>
          <a href={x.videoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 shrink-0 items-center gap-2 font-bold">
            <Icon name="external" size={18} />
            {l.video}
            <span className="sr-only">{l.newTab}</span>
          </a>
        </div>
      )}

      {v.notes && (
        <div className="mt-4 flex flex-col gap-2 rounded-3xl border border-forest-100/70 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-sage-700">{l.notesSize(fileSize(v.notes.bytes))}</p>
          <a href={v.notes.url} download className="inline-flex min-h-11 shrink-0 items-center gap-2 font-bold">
            <Icon name="download" size={18} />
            {l.notes}
          </a>
        </div>
      )}

      <div className="mt-8">
        <Prose html={x.body} />
      </div>

      <div className="mt-10 rounded-3xl border border-forest-100/70 bg-white p-5 sm:p-6">
        <LessonActions courseId={v.course.id} slug={v.course.slug} lessonId={x.id} done={v.done} nextId={v.nextId} hasQuiz={v.hasQuiz} />
      </div>

      <nav aria-label={l.of(v.index + 1, v.total)} className="mt-6 flex flex-wrap justify-between gap-3 text-sm font-bold">
        {v.prevId ? (
          <Link href={`/courses/${v.course.slug}/lessons/${v.prevId}`} className="inline-flex min-h-11 items-center gap-1 no-underline">
            <Icon name="chevron" size={16} className="rotate-180" />
            {l.prev}
          </Link>
        ) : (
          <span />
        )}
        <Link href={`/courses/${v.course.slug}`} className="inline-flex min-h-11 items-center no-underline">
          {l.backToCourse}
        </Link>
      </nav>
    </article>
  );
}
