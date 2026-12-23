'use client';
import { lazy, Suspense, useState } from 'react';
import { t } from '@/i18n';
import { useApi } from '@/lib/client-api';
import { AdminHeader } from '@/components/admin/kit';
import { Select } from '@/components/ui';
import { builder as b } from '@/i18n/en/learn-builder';

const Submissions = lazy(() => import('@/components/admin/submissions').then((m) => ({ default: m.Submissions })));
const QuizMarking = lazy(() => import('@/components/admin/quiz-marking').then((m) => ({ default: m.QuizMarking })));

/** The grading queue: quiz answers to mark and assignments to review, across every course one teaches or manages, or one course. */
export default function Grading() {
  const courses = useApi<{ id: string; title: string }[]>('/admin/courses').data;
  const [courseId, setCourseId] = useState('');
  return (
    <>
      <AdminHeader title={b.queueTitle} />
      <div className="mb-6 max-w-sm">
        <Select label={b.queueCourse} name="course" value={courseId} onChange={(e) => setCourseId(e.target.value)} options={[{ value: '', label: b.queueAll }, ...(courses ?? []).map((c) => ({ value: c.id, label: c.title }))]} />
      </div>
      <Suspense fallback={<p role="status" className="text-sm text-sage-500">{t.common.loading}</p>}>
        <div className="mb-10">
          <QuizMarking key={`m-${courseId}`} courseId={courseId || undefined} />
        </div>
        <Submissions key={`s-${courseId}`} filterCourseId={courseId || undefined} title={b.queue} intro={b.queueIntro} />
      </Suspense>
    </>
  );
}
