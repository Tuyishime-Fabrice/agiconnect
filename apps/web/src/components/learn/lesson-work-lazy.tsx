'use client';
import { lazy, Suspense, type ComponentProps } from 'react';

/**
 * Quiz and assignment lessons are rendered on the server as usual, but their code is a separate download fetched only
 * on those lessons, so text and video lessons stay light on a data bundle. React.lazy rather than next/dynamic: the
 * latter adds a preload tag without the page's CSP nonce, which the browser refuses.
 */
const Quiz = lazy(() => import('./lesson-work').then((m) => ({ default: m.QuizLesson })));
const Assignment = lazy(() => import('./lesson-work').then((m) => ({ default: m.AssignmentLesson })));
const Placeholder = () => <div className="h-48 rounded-2xl border border-forest-100 bg-white" aria-hidden="true" />;

export function QuizLesson(props: ComponentProps<typeof Quiz>) {
  return (
    <Suspense fallback={<Placeholder />}>
      <Quiz {...props} />
    </Suspense>
  );
}

export function AssignmentLesson(props: ComponentProps<typeof Assignment>) {
  return (
    <Suspense fallback={<Placeholder />}>
      <Assignment {...props} />
    </Suspense>
  );
}
