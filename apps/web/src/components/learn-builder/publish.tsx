'use client';
import { useState } from 'react';
import { call, useSubmit } from '@/lib/client-api';
import { builder as b } from '@/i18n/en/learn-builder';
import { t } from '@/i18n';
import { Icon } from '@/components/icons';
import { Alert, Badge, Button, btn, cx } from '@/components/ui';
import { learnUrl } from '@/lib/learn-urls';
import { courseBody, readiness, type BCourse } from './types';

/**
 * Where the course stands and what can happen next. Staff publish, unpublish and retire; instructors send the course
 * for review (A-35). The checklist shows what is missing; only a course with no lessons cannot be published.
 */
export function PublishPanel({ course, reload }: { course: BCourse; reload: () => Promise<unknown> }) {
  const { busy, error, run } = useSubmit();
  const [note, setNote] = useState<string | null>(null);
  const checks = readiness(course);
  const blocked = checks.some((c) => c.blocking && !c.ok);
  const to = (status: string, message?: string) =>
    run(async () => {
      await call('PUT', `/admin/courses/${course.id}`, courseBody(course, { status }));
      setNote(message ?? t.admin.common.saved);
      await reload();
    });
  const tone = course.status === 'published' ? 'green' : course.status === 'review' ? 'terracotta' : 'neutral';
  const live = course.status === 'published' || course.status === 'retired';
  return (
    <section aria-labelledby="publish-h" className="rounded-3xl border border-forest-100/80 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="publish-h" className="sr-only">
          {b.checksTitle}
        </h2>
        <Badge tone={tone}>{b.status[course.status] ?? course.status}</Badge>
        {course.isDemo && <Badge tone="terracotta">{t.learn.admin.demo}</Badge>}
        <p className="min-w-0 flex-1 basis-60 text-sm text-sage-700">{b.statusHelp[course.status]}</p>
      </div>
      {error && <div className="mt-3"><Alert tone="error">{error}</Alert></div>}
      {note && <div className="mt-3"><Alert tone="success">{note}</Alert></div>}

      {!live && (
        <div className="mt-4">
          <p className="text-sm font-bold">{b.checksTitle}</p>
          <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {checks.map((c) => (
              <li key={c.key} className={cx('flex items-start gap-2 text-sm', c.ok ? 'text-forest-800' : c.blocking ? 'font-semibold text-red-700' : 'text-sage-700')}>
                <Icon name={c.ok ? 'done' : 'ring'} size={18} className={cx('mt-0.5 shrink-0', c.ok ? 'text-green-600' : c.blocking ? 'text-red-600' : 'text-sage-400')} />
                <span>
                  {b.checks[c.key]}
                  <span className="sr-only">: {c.ok ? t.common.yes : t.common.no}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {course.canPublish ? (
          <>
            {course.status !== 'published' && (
              <Button busy={busy} disabled={blocked} onClick={() => void to('published', b.publishedNote)}>
                {b.publish}
              </Button>
            )}
            {course.status !== 'draft' && (
              <Button variant="secondary" busy={busy} onClick={() => void to('draft')}>
                {b.unpublish}
              </Button>
            )}
            {course.status === 'published' && (
              <Button variant="ghost" busy={busy} onClick={() => void to('retired')}>
                {b.retire}
              </Button>
            )}
          </>
        ) : (
          <>
            {course.status === 'draft' && (
              <Button busy={busy} disabled={blocked} onClick={() => void to('review', b.sentNote)}>
                {b.sendForReview}
              </Button>
            )}
            {course.status === 'review' && (
              <Button variant="secondary" busy={busy} onClick={() => void to('draft')}>
                {b.withdraw}
              </Button>
            )}
          </>
        )}
        <a href={learnUrl(`/courses/${course.slug}`)} target="_blank" rel="noopener" className={btn('secondary')}>
          <Icon name="external" size={16} />
          {b.preview}
          <span className="sr-only"> {t.learn.lesson.newTab}</span>
        </a>
      </div>
      {!live && <p className="mt-2 text-xs text-sage-600">{b.previewNote}</p>}
    </section>
  );
}
