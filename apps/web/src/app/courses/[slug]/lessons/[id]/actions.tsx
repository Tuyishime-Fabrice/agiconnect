'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { t } from '@/i18n';
import { Alert, Button, btn } from '@/components/ui';
import { Icon } from '@/components/icons';
import { call, useSubmit } from '@/lib/client-api';

/** Marks a lesson done and moves on: to the next lesson, the quiz, or back to the course. */
export function LessonActions({ courseId, slug, lessonId, done: initial, nextId, hasQuiz }: { courseId: string; slug: string; lessonId: string; done: boolean; nextId: string | null; hasQuiz: boolean }) {
  const l = t.learn.lesson;
  const router = useRouter();
  const [done, setDone] = useState(initial);
  const { busy, error, run } = useSubmit();
  const after = nextId ? `/courses/${slug}/lessons/${nextId}` : hasQuiz ? `/courses/${slug}/quiz` : `/courses/${slug}`;
  const label = nextId ? l.markDoneNext : hasQuiz ? l.markDoneQuiz : l.markDoneFinish;
  const path = `/courses/${courseId}/lessons/${lessonId}/done`;
  return (
    <div className="grid gap-3">
      {error && <Alert tone="error">{error === '__offline' ? t.common.errorOffline : error}</Alert>}
      {done ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex min-h-11 items-center gap-2 rounded-full bg-green-50 px-4 text-sm font-bold text-green-700">
            <Icon name="check" size={18} />
            {l.marked}
          </span>
          <Link href={after} className={btn('primary')}>
            {nextId ? l.next : hasQuiz ? t.learn.course.takeQuiz : l.backToCourse}
          </Link>
          <Button
            variant="ghost"
            busy={busy}
            onClick={() =>
              run(async () => {
                await call('DELETE', path);
                setDone(false);
                router.refresh();
              })
            }
          >
            {l.undo}
          </Button>
        </div>
      ) : (
        <Button
          busy={busy}
          className="w-full sm:w-auto"
          onClick={() =>
            run(async () => {
              await call('PUT', path);
              setDone(true);
              router.push(after);
            })
          }
        >
          {label}
        </Button>
      )}
    </div>
  );
}
