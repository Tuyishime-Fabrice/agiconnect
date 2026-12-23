'use client';
import { lazy, Suspense, use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { t } from '@/i18n';
import { useApi } from '@/lib/client-api';
import { AdminHeader, Loading } from '@/components/admin/kit';
import { Alert, cx } from '@/components/ui';
import { Icon } from '@/components/icons';
import { builder as b } from '@/i18n/en/learn-builder';
import { OutlineBuilder } from '@/components/learn-builder/outline';
import { PublishPanel } from '@/components/learn-builder/publish';
import type { BCourse } from '@/components/learn-builder/types';

// Each tab's code loads only when it is opened.
const LessonEditor = lazy(() => import('@/components/learn-builder/lesson-editor').then((m) => ({ default: m.LessonEditor })));
const QuestionList = lazy(() => import('@/components/learn-builder/questions').then((m) => ({ default: m.QuestionList })));
const CourseDetails = lazy(() => import('@/components/learn-builder/details').then((m) => ({ default: m.CourseDetails })));
const Gradebook = lazy(() => import('@/components/learn-builder/gradebook').then((m) => ({ default: m.Gradebook })));
const CourseReport = lazy(() => import('@/components/learn-builder/report').then((m) => ({ default: m.CourseReport })));
const Instructors = lazy(() => import('@/components/learn-builder/instructors').then((m) => ({ default: m.Instructors })));
const Submissions = lazy(() => import('@/components/admin/submissions').then((m) => ({ default: m.Submissions })));
const QuizMarking = lazy(() => import('@/components/admin/quiz-marking').then((m) => ({ default: m.QuizMarking })));

const TABS = ['build', 'details', 'grades', 'report', 'people'] as const;
type Tab = (typeof TABS)[number];
const wait = <p role="status" className="text-sm text-sage-500">{t.common.loading}</p>;

/** Keeps the open tab and lesson in the address without a server round trip, so a link or reload comes back to them. */
function useView() {
  const sp = useSearchParams();
  const [tab, setTab] = useState<Tab>(() => (TABS.includes(sp.get('tab') as Tab) ? (sp.get('tab') as Tab) : 'build'));
  const [lesson, setLesson] = useState<string | null>(() => sp.get('lesson'));
  useEffect(() => {
    const q = new URLSearchParams();
    if (tab !== 'build') q.set('tab', tab);
    if (tab === 'build' && lesson) q.set('lesson', lesson);
    const s = q.toString();
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${s ? `?${s}` : ''}`);
  }, [tab, lesson]);
  return { tab, setTab, lesson, setLesson };
}

export default function AdminCourse({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const created = useSearchParams().get('created') === '1';
  const { data, error, reload } = useApi<BCourse>(`/admin/courses/${id}`);
  const [course, setCourse] = useState<BCourse | null>(null);
  const { tab, setTab, lesson, setLesson } = useView();
  useEffect(() => setCourse(data), [data]);
  const select = useCallback(
    (l: string) => {
      setLesson(l);
      // On a phone the editor replaces the outline, so start at its top.
      if (window.matchMedia('(max-width: 1023px)').matches) window.scrollTo({ top: 0 });
    },
    [setLesson],
  );
  if (!course) return <Loading error={error} />;
  const current = course.lessons.find((l) => l.id === lesson) ?? null;
  const tabs = TABS.filter((x) => x !== 'people' || course.canPublish);
  const hasAssignments = course.lessons.some((l) => l.kind === 'assignment');

  return (
    <>
      <Link href="/admin/courses" className="mb-4 inline-flex items-center gap-1 text-sm font-bold no-underline">
        <Icon name="chevron" size={16} className="rotate-180" />
        {t.learn.admin.back}
      </Link>
      <AdminHeader title={course.title} />
      {created && (
        <div className="mb-4">
          <Alert tone="success">{t.learn.admin.created}</Alert>
        </div>
      )}
      <PublishPanel course={course} reload={reload} />

      <nav aria-label={b.tabsLabel} className="-mx-4 mt-6 overflow-x-auto px-4 lg:mx-0 lg:px-0">
        <ul className="flex gap-1 border-b border-forest-100 whitespace-nowrap">
          {tabs.map((x) => (
            <li key={x}>
              <button
                type="button"
                aria-current={tab === x ? 'page' : undefined}
                onClick={() => setTab(x)}
                className={cx('-mb-px min-h-11 border-b-[3px] px-4 text-sm font-bold transition-colors', tab === x ? 'border-terracotta-500 text-forest-900' : 'border-transparent text-sage-600 hover:text-forest-800')}
              >
                {b.tabs[x]}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-5">
        <Suspense fallback={wait}>
          {tab === 'build' && (
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(18rem,24rem)_minmax(0,1fr)]">
              <div className={cx('min-w-0 space-y-6', current && 'hidden lg:block')}>
                <OutlineBuilder course={course} selected={lesson} onSelect={select} onCourse={setCourse} reload={reload} />
                <section aria-labelledby="final-h" className="rounded-3xl border border-forest-100/80 bg-white p-4">
                  <h2 id="final-h" className="text-lg font-bold">
                    {b.finalQuiz}
                  </h2>
                  <p className="mb-3 text-sm text-sage-700">{b.finalQuizIntro}</p>
                  <Suspense fallback={wait}>
                    <QuestionList courseId={course.id} lessonId={null} questions={course.questions} reload={reload} />
                  </Suspense>
                </section>
              </div>
              {current ? (
                <LessonEditor key={`${current.id}`} course={course} lesson={current} reload={reload} onClose={() => setLesson(null)} />
              ) : (
                <div className="hidden min-h-64 place-items-center rounded-3xl border border-dashed border-forest-200 p-8 text-center text-sm text-sage-600 lg:grid">
                  <p className="max-w-xs">{b.chooseLesson}</p>
                </div>
              )}
            </div>
          )}
          {tab === 'details' && <CourseDetails course={course} reload={reload} />}
          {tab === 'grades' && (
            <div className="space-y-8">
              <Gradebook courseId={course.id} />
              {course.lessons.some((l) => l.kind === 'quiz') && <QuizMarking courseId={course.id} showCourse={false} hideWhenEmpty />}
              {hasAssignments && <Submissions courseId={course.id} />}
            </div>
          )}
          {tab === 'report' && <CourseReport courseId={course.id} />}
          {tab === 'people' && course.canPublish && <Instructors courseId={course.id} />}
        </Suspense>
      </div>
    </>
  );
}
