'use client';
import { useId, useState } from 'react';
import { call, useSubmit } from '@/lib/client-api';
import { builder as b } from '@/i18n/en/learn-builder';
import { Icon } from '@/components/icons';
import { Alert, Button, cx } from '@/components/ui';
import type { BQuestion } from './types';

type Draft = { prompt: string; options: string[]; correct: number; explanation: string };
const empty: Draft = { prompt: '', options: ['', ''], correct: 0, explanation: '' };

/** One question: the prompt, 2 to 6 answers with the right one chosen, and an explanation. */
function QuestionForm({ courseId, lessonId, q, number, onDone, onCancel }: { courseId: string; lessonId: string | null; q: BQuestion | null; number: number; onDone: () => Promise<void>; onCancel: () => void }) {
  const id = useId();
  const [d, setD] = useState<Draft>(q ? { prompt: q.prompt, options: [...q.options], correct: q.correctAnswer - 1, explanation: q.explanation } : empty);
  const { busy, error, fields, run } = useSubmit();
  const setOpt = (i: number, v: string) => setD((x) => ({ ...x, options: x.options.map((o, j) => (j === i ? v : o)) }));
  return (
    <form
      className="rounded-2xl border border-forest-200 bg-white p-4"
      onSubmit={(e) => {
        e.preventDefault();
        void run(async () => {
          const options = d.options.map((o) => o.trim());
          const body = { prompt: d.prompt, options, correctAnswer: d.correct + 1, explanation: d.explanation, lessonId, order: q?.order ?? number - 1 };
          if (q) await call('PUT', `/admin/course-questions/${q.id}`, body);
          else await call('POST', `/admin/courses/${courseId}/questions`, body);
          await onDone();
        });
      }}
    >
      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-sage-600">{b.question(number)}</p>
      {error && <Alert tone="error">{error}</Alert>}
      <label htmlFor={`${id}-p`} className="mb-1 block text-sm font-semibold">
        {b.prompt}
      </label>
      <textarea id={`${id}-p`} rows={2} required minLength={3} maxLength={500} value={d.prompt} onChange={(e) => setD({ ...d, prompt: e.target.value })} aria-invalid={!!fields.prompt || undefined} className="block w-full rounded-xl border border-forest-200 px-3 py-2" />
      {fields.prompt && <p className="mt-1 text-sm font-semibold text-red-700">{fields.prompt}</p>}
      <fieldset className="mt-4">
        <legend className="text-sm font-semibold">{b.answers}</legend>
        <p className="mb-2 text-sm text-sage-600">{b.answersHint}</p>
        <ol className="space-y-2">
          {d.options.map((o, i) => (
            <li key={i} className={cx('flex items-center gap-2 rounded-xl border p-1.5 pl-3', d.correct === i ? 'border-green-500 bg-green-50' : 'border-forest-100')}>
              <label className="flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 text-xs font-semibold text-sage-700">
                <input type="radio" name={`${id}-correct`} checked={d.correct === i} onChange={() => setD({ ...d, correct: i })} className="size-5 accent-green-600" />
                <span className={d.correct === i ? 'text-green-800' : 'sr-only'}>{b.correct}</span>
                <span className="sr-only">{d.correct === i ? '' : `${b.correct}: ${b.answer(i + 1)}`}</span>
              </label>
              <label className="sr-only" htmlFor={`${id}-o${i}`}>
                {b.answer(i + 1)}
              </label>
              <input id={`${id}-o${i}`} value={o} required maxLength={300} onChange={(e) => setOpt(i, e.target.value)} placeholder={b.answer(i + 1)} className="min-h-10 min-w-0 flex-1 rounded-lg border border-forest-100 bg-white px-3" />
              {d.options.length > 2 && (
                <button
                  type="button"
                  aria-label={b.removeAnswer(i + 1)}
                  onClick={() => setD((x) => ({ ...x, options: x.options.filter((_, j) => j !== i), correct: x.correct === i ? 0 : x.correct > i ? x.correct - 1 : x.correct }))}
                  className="grid size-10 shrink-0 place-items-center rounded-lg text-sage-600 hover:bg-red-50 hover:text-red-700"
                >
                  <Icon name="x" size={16} />
                </button>
              )}
            </li>
          ))}
        </ol>
        {fields.options && <p className="mt-1 text-sm font-semibold text-red-700">{fields.options}</p>}
        {d.options.length < 6 && (
          <button type="button" onClick={() => setD((x) => ({ ...x, options: [...x.options, ''] }))} className="mt-2 flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-green-700 hover:bg-paper">
            <Icon name="plus" size={16} />
            {b.addAnswer}
          </button>
        )}
      </fieldset>
      <label htmlFor={`${id}-x`} className="mb-1 mt-3 block text-sm font-semibold">
        {b.explanation}
      </label>
      <textarea id={`${id}-x`} rows={2} maxLength={1000} value={d.explanation} onChange={(e) => setD({ ...d, explanation: e.target.value })} className="block w-full rounded-xl border border-forest-200 px-3 py-2" />
      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="submit" busy={busy}>
          {b.saveQuestion}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {b.close}
        </Button>
      </div>
    </form>
  );
}

/** The questions of one quiz lesson, or of the final quiz (lessonId null), with add, edit, delete and reorder. */
export function QuestionList({ courseId, lessonId, questions, reload }: { courseId: string; lessonId: string | null; questions: BQuestion[]; reload: () => Promise<unknown> }) {
  const qs = questions.filter((q) => q.lessonId === lessonId);
  const [open, setOpen] = useState<string | 'new' | null>(null);
  const [note, setNote] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const move = async (i: number, dir: -1 | 1) => {
    const ids = qs.map((q) => q.id);
    [ids[i], ids[i + dir]] = [ids[i + dir], ids[i]];
    setErr(null);
    try {
      await call('PUT', `/admin/courses/${courseId}/questions/order`, { lessonId, ids });
      setNote(b.questionMoved(i + dir + 1));
      await reload();
      document.getElementById(`q-${ids[i + dir]}-${dir === -1 ? 'up' : 'down'}`)?.focus();
    } catch (e) {
      setErr((e as { title?: string }).title ?? String(e));
    }
  };
  return (
    <div>
      <p className="sr-only" aria-live="polite">
        {note}
      </p>
      {err && <Alert tone="error">{err}</Alert>}
      {!qs.length && open !== 'new' && <p className="rounded-2xl border border-dashed border-forest-200 p-4 text-sm text-sage-700">{b.questionsNone}</p>}
      <ol className="space-y-2">
        {qs.map((q, i) =>
          open === q.id ? (
            <li key={q.id}>
              <QuestionForm courseId={courseId} lessonId={lessonId} q={q} number={i + 1} onCancel={() => setOpen(null)} onDone={async () => { setOpen(null); setNote(b.questionSaved); await reload(); }} />
            </li>
          ) : (
            <li key={q.id} className="flex flex-wrap items-start gap-2 rounded-2xl border border-forest-100 bg-white p-3">
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-paper text-xs font-bold text-forest-800">{i + 1}</span>
              <div className="min-w-0 flex-1 basis-48">
                <p className="font-semibold text-forest-900">{q.prompt}</p>
                <p className="mt-0.5 text-sm text-sage-700">
                  <Icon name="check" size={14} className="mr-1 inline text-green-700" />
                  {q.options[q.correctAnswer - 1]}
                  <span className="text-sage-500"> · {q.options.length} {b.answers.toLowerCase()}</span>
                </p>
              </div>
              <div className="ml-auto flex shrink-0 flex-wrap justify-end gap-1">
                <button id={`q-${q.id}-up`} type="button" aria-label={`${b.moveUp}: ${b.question(i + 1)}`} disabled={i === 0} onClick={() => void move(i, -1)} className="grid size-10 place-items-center rounded-lg text-sage-700 hover:bg-paper disabled:opacity-30">
                  <Icon name="chevron" size={16} className="-rotate-90" />
                </button>
                <button id={`q-${q.id}-down`} type="button" aria-label={`${b.moveDown}: ${b.question(i + 1)}`} disabled={i === qs.length - 1} onClick={() => void move(i, 1)} className="grid size-10 place-items-center rounded-lg text-sage-700 hover:bg-paper disabled:opacity-30">
                  <Icon name="chevron" size={16} className="rotate-90" />
                </button>
                <button type="button" onClick={() => setOpen(q.id)} className="min-h-10 rounded-full px-3 text-sm font-bold text-green-700 hover:bg-paper">
                  {b.edit}
                  <span className="sr-only">: {b.question(i + 1)}</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await call('DELETE', `/admin/course-questions/${q.id}`);
                    await reload();
                  }}
                  className="min-h-10 rounded-full px-3 text-sm font-semibold text-red-700 hover:bg-red-50"
                >
                  {b.removeQuestion}
                  <span className="sr-only">: {b.question(i + 1)}</span>
                </button>
              </div>
            </li>
          ),
        )}
      </ol>
      {open === 'new' ? (
        <div className="mt-2">
          <QuestionForm courseId={courseId} lessonId={lessonId} q={null} number={qs.length + 1} onCancel={() => setOpen(null)} onDone={async () => { setOpen(null); setNote(b.questionSaved); await reload(); }} />
        </div>
      ) : (
        <Button variant="secondary" className="mt-3" onClick={() => setOpen('new')}>
          <Icon name="plus" size={16} />
          {b.addQuestion}
        </Button>
      )}
    </div>
  );
}
