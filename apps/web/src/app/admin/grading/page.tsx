'use client';
import { lazy, Suspense } from 'react';
import { t } from '@/i18n';
import { AdminHeader } from '@/components/admin/kit';
import { builder as b } from '@/i18n/en/learn-builder';

const Submissions = lazy(() => import('@/components/admin/submissions').then((m) => ({ default: m.Submissions })));

/** The grading queue: assignments waiting for review across every course one teaches or manages. */
export default function Grading() {
  return (
    <>
      <AdminHeader title={b.queueTitle} />
      <Suspense fallback={<p role="status" className="text-sm text-sage-500">{t.common.loading}</p>}>
        <Submissions title={b.queue} intro={b.queueIntro} />
      </Suspense>
    </>
  );
}
