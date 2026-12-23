'use client';
import { useId, useState } from 'react';
import { t } from '@/i18n';
import { call, useApi, useSubmit } from '@/lib/client-api';
import { Loading } from '@/components/admin/kit';
import { Alert, Badge, Button, Card, Section, TextArea } from '@/components/ui';
import { dateTime } from '@/lib/format';
import { builder as b } from '@/i18n/en/learn-builder';

type ToMark = {
  id: string;
  submittedAt: string;
  learner: { id: string; name: string; email: string | null };
  lesson: { id: string; title: string };
  course: { id: string; title: string; slug: string };
  passMark: number;
  total: number;
  autoRight: number;
  toMark: { id: string; prompt: string; answer: string; explanation: string }[];
};

/** One attempt: each written answer with Right and Not right, optional feedback, and Save. */
function Attempt({ a, showCourse, onDone }: { a: ToMark; showCourse: boolean; onDone: () => Promise<unknown> }) {
  const id = useId();
  const [marks, setMarks] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState('');
  const { busy, error, run } = useSubmit();
  return (
    <Card className="mb-4">
      <h3 className="text-lg font-bold">{b.markingFor(a.learner.name, a.lesson.title)}</h3>
      <p className="mt-1 text-sm text-sage-700">
        {showCourse && <>{a.course.title}, </>}
        {a.learner.email ? `${a.learner.email}, ` : ''}
        {dateTime(a.submittedAt)}
      </p>
      <p className="mt-1 text-sm text-sage-700">{b.markingAuto(a.autoRight, a.total, a.passMark)}</p>
      <form
        className="mt-4 grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            await call('PUT', `/admin/learn/quiz-attempts/${a.id}/marks`, { marks, feedback });
            await onDone();
          });
        }}
      >
        {a.toMark.map((q, i) => (
          <fieldset key={q.id} className="min-w-0 rounded-xl border border-forest-100 p-3">
            <legend className="float-left w-full font-semibold">{q.prompt}</legend>
            <div className="clear-left pt-2">
              <p className="text-xs font-bold uppercase tracking-wide text-sage-600">{b.markingAnswer}</p>
              <p className="mt-1 whitespace-pre-wrap break-words rounded-lg bg-paper p-3 text-[0.9375rem]">{q.answer}</p>
              {q.explanation && <p className="mt-2 text-sm text-sage-700">{b.markingExplain(q.explanation)}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {([true, false] as const).map((v) => (
                  <label key={String(v)} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold ${marks[q.id] === v ? (v ? 'border-green-500 bg-green-50 text-green-900' : 'border-terracotta-500 bg-terracotta-50 text-forest-900') : 'border-forest-200 text-forest-900'}`}>
                    <input type="radio" required name={`${id}-${i}`} checked={marks[q.id] === v} onChange={() => setMarks((m) => ({ ...m, [q.id]: v }))} className="size-5 accent-forest-500" />
                    {v ? b.markRight : b.markWrong}
                  </label>
                ))}
              </div>
            </div>
          </fieldset>
        ))}
        <TextArea label={b.markingFeedback} name="feedback" rows={3} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
        {error && <Alert tone="error">{error === '__offline' ? t.common.errorOffline : error}</Alert>}
        <div>
          <Button type="submit" busy={busy}>
            {b.markingSave}
          </Button>
        </div>
      </form>
    </Card>
  );
}

/**
 * Quiz attempts whose written answers wait for an instructor: across every course one manages, or one course. On a
 * course page (hideWhenEmpty) the section only shows when something waits.
 */
export function QuizMarking({ courseId, showCourse = true, hideWhenEmpty = false }: { courseId?: string; showCourse?: boolean; hideWhenEmpty?: boolean }) {
  const { data, error, reload } = useApi<ToMark[]>(`/admin/learn/quiz-marking${courseId ? `?courseId=${courseId}` : ''}`);
  const [done, setDone] = useState(false);
  if (hideWhenEmpty && (!data || !data.length) && !done) return null;
  return (
    <Section title={b.marking}>
      <p className="mb-4 max-w-3xl text-sm text-sage-700">{b.markingIntro}</p>
      {done && (
        <div className="mb-3">
          <Alert tone="success">{b.markingDone}</Alert>
        </div>
      )}
      {!data ? (
        <Loading error={error} />
      ) : data.length ? (
        <>
          <p className="mb-3">
            <Badge tone="terracotta">{data.length}</Badge>
          </p>
          {data.map((a) => (
            <Attempt
              key={a.id}
              a={a}
              showCourse={showCourse}
              onDone={async () => {
                setDone(true);
                await reload();
              }}
            />
          ))}
        </>
      ) : (
        <p className="rounded-2xl border border-dashed border-forest-200 p-4 text-sm text-sage-700">{b.markingNone}</p>
      )}
    </Section>
  );
}
