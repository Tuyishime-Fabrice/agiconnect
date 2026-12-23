'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { t } from '@/i18n';
import { Alert, Button, LinkButton, btn } from '@/components/ui';
import { Icon } from '@/components/icons';
import { call, useSubmit } from '@/lib/client-api';
import type { QuizView } from '@/lib/types';

type Result = { score: number; passed: boolean; passMark: number; results: { id: string; correct: boolean; correctIndex?: number; acceptedAnswers?: string[]; explanation?: string }[]; certificateCode: string | null };

/**
 * One question per fieldset: radio answers (multiple choice, true or false) or a short written answer. After sending: score,
 * right or wrong per question, and the right answers once passed.
 */
export function QuizForm({ quiz, courseHref, certificatesHref, verifyBase }: { quiz: QuizView; courseHref: string; certificatesHref: string; verifyBase: string }) {
  const q = t.learn.quiz;
  const router = useRouter();
  const [answers, setAnswers] = useState<(number | string | null)[]>(() => quiz.questions.map(() => null));
  const [result, setResult] = useState<Result | null>(null);
  const [missing, setMissing] = useState(false);
  const { busy, error, run } = useSubmit();
  const n = quiz.questions.length;
  const byId = new Map(result?.results.map((r) => [r.id, r]) ?? []);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (answers.some((a) => a == null || (typeof a === 'string' && !a.trim()))) {
          setMissing(true);
          return;
        }
        setMissing(false);
        run(async () => {
          const r = await call<Result>('POST', `/courses/${quiz.course.id}/quiz`, { answers });
          setResult(r);
          router.refresh();
          requestAnimationFrame(() => document.getElementById('quiz-result')?.focus());
        });
      }}
      className="grid gap-5"
    >
      {result && (
        <div id="quiz-result" tabIndex={-1} className={`rounded-3xl p-6 outline-none ${result.passed ? 'bg-green-50' : 'bg-terracotta-50'}`} aria-live="polite">
          <p className="display text-2xl text-forest-900">{result.passed ? q.passTitle : q.failTitle}</p>
          <p className="mt-1 font-semibold text-forest-900">{q.score(result.score)}</p>
          <p className="mt-1 text-sm text-sage-700">{result.passed ? q.passBody : q.failBody(result.passMark)}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {result.passed && result.certificateCode ? (
              <>
                <LinkButton href={certificatesHref}>{t.learn.course.seeCertificate}</LinkButton>
                <LinkButton href={`${verifyBase}/${result.certificateCode}`} variant="secondary">{t.learn.course.checkCertificate}</LinkButton>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setAnswers(quiz.questions.map(() => null));
                    window.scrollTo({ top: 0 });
                  }}
                >
                  {q.tryAgain}
                </Button>
                <Link href={courseHref} className={btn('secondary')}>
                  {q.backToCourse}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
      {error && <Alert tone="error">{error === '__offline' ? t.common.errorOffline : error}</Alert>}
      {missing && <Alert tone="error">{q.answerAll}</Alert>}
      <ol className="grid gap-5">
        {quiz.questions.map((x, i) => {
          const r = byId.get(x.id);
          const right = r?.correctIndex ?? x.correctIndex;
          return (
            <li key={x.id}>
              <fieldset className="rounded-3xl border border-forest-100/70 bg-white p-5 sm:p-6" disabled={!!result}>
                <legend className="sr-only">{q.question(i + 1, n)}</legend>
                <p className="eyebrow text-green-700" aria-hidden="true">
                  {q.question(i + 1, n)}
                </p>
                <p className="mt-2 text-lg font-bold text-forest-900">{x.prompt}</p>
                {x.type === 'short' ? (
                  <div className="mt-4">
                    <label htmlFor={`q-${x.id}-t`} className="sr-only">
                      {q.shortLabel(i + 1)}
                    </label>
                    <input
                      id={`q-${x.id}-t`}
                      maxLength={1000}
                      autoComplete="off"
                      value={typeof answers[i] === 'string' ? (answers[i] as string) : ''}
                      onChange={(e) => setAnswers((a) => a.map((v, k) => (k === i ? e.target.value : v)))}
                      className="min-h-12 w-full rounded-2xl border border-forest-200 px-4 text-base"
                    />
                    {(r?.acceptedAnswers ?? x.acceptedAnswers)?.length ? <p className="mt-2 text-sm text-sage-700">{q.accepted((r?.acceptedAnswers ?? x.acceptedAnswers)!.join(', '))}</p> : null}
                  </div>
                ) : (
                <div className="mt-4 grid gap-2">
                  {x.options.map((o, j) => {
                    const id = `q-${x.id}-${j}`;
                    const picked = answers[i] === j;
                    const showRight = right != null && right === j;
                    return (
                      <label
                        key={id}
                        htmlFor={id}
                        className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-2xl border p-3 ${showRight ? 'border-green-500 bg-green-50' : picked ? 'border-forest-500 bg-forest-50' : 'border-forest-100'}`}
                      >
                        <input
                          id={id}
                          type="radio"
                          name={`q-${x.id}`}
                          value={j}
                          checked={picked}
                          onChange={() => setAnswers((a) => a.map((v, k) => (k === i ? j : v)))}
                          className="mt-1 size-5 shrink-0 accent-forest-500"
                        />
                        <span>
                          {o}
                          {showRight && <span className="ml-2 text-xs font-bold text-green-700">{q.rightAnswer}</span>}
                        </span>
                      </label>
                    );
                  })}
                </div>
                )}
                {r && (
                  <p className={`mt-4 flex items-center gap-2 text-sm font-bold ${r.correct ? 'text-green-700' : 'text-terracotta-700'}`}>
                    <Icon name={r.correct ? 'check' : 'x'} size={18} />
                    {r.correct ? q.right : q.wrong}
                  </p>
                )}
                {(r?.explanation ?? x.explanation) && <p className="mt-2 text-sm text-sage-700">{r?.explanation ?? x.explanation}</p>}
              </fieldset>
            </li>
          );
        })}
      </ol>
      {!result && (
        <div>
          <Button type="submit" busy={busy} className="w-full sm:w-auto">
            {q.send}
          </Button>
        </div>
      )}
    </form>
  );
}
