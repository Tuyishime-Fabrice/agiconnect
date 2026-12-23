'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/icons';
import { ProblemError, call, readCookie } from '@/lib/client-api';
import { date, dateTime, fileSize, time } from '@/lib/format';
import { lbtn } from './learn-buttons';
import type { AssignmentFileView, AssignmentVersion, LessonAssignment, LessonQuiz, QuizAnswer, RubricCriterion } from '@/lib/types';
import { lmsWork } from '@/i18n/en/lms-work';

const Q = lmsWork.lq;
const A = lmsWork.as;
/** Icons only these lessons use (kept out of the shared icon set). */
export const WORK_ICONS: Record<string, string> = {
  upload: 'M12 15.5V4.5M7.5 9 12 4.5 16.5 9M5 19.5h14',
  file: 'M6 3.5h8l4 4v13H6zM14 3.5v4h4M9 13h6M9 16.5h6',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  trash: 'M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5',
};
const OFFLINE = 'You seem to be offline. Check your connection and try again.';

const message = (e: unknown) => (e instanceof ProblemError ? (e.problem.title === 'offline' ? OFFLINE : e.problem.title) : OFFLINE);

/** Small storage helpers: work kept on the phone when the network drops, so nothing typed or chosen is lost. */
const local = {
  get<T>(k: string): T | null {
    try {
      const v = localStorage.getItem(k);
      return v ? (JSON.parse(v) as T) : null;
    } catch {
      return null;
    }
  },
  set(k: string, v: unknown) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
      /* storage full or blocked: the server copy still counts */
    }
  },
  drop(k: string) {
    try {
      localStorage.removeItem(k);
    } catch {
      /* ignore */
    }
  },
};

function Alert({ children, tone = 'error' }: { children: React.ReactNode; tone?: 'error' | 'info' }) {
  return (
    <p role={tone === 'error' ? 'alert' : 'status'} className={`rounded-xl px-3 py-2 text-sm font-semibold ${tone === 'error' ? 'bg-red-50 text-red-800' : 'bg-forest-50 text-forest-500'}`}>
      {children}
    </p>
  );
}

function Meta({ items }: { items: { icon: string; text: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-sage-700">
      {items.map((m) => (
        <li key={m.text} className="inline-flex items-center gap-1.5">
          <Icon name={m.icon} path={WORK_ICONS[m.icon]} size={16} className="text-green-700" />
          {m.text}
        </li>
      ))}
    </ul>
  );
}

// Quiz lessons

type SaveState = 'idle' | 'saving' | 'saved' | 'local';

function useCountdown(deadline: string | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadline) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [deadline]);
  return deadline ? Math.max(0, Math.floor((new Date(deadline).getTime() - now) / 1000)) : null;
}

const hasAnswer = (v: QuizAnswer | undefined) => (typeof v === 'string' ? v.trim().length > 0 : v != null);

/** A short answer in the result: what the learner wrote, whether it is right (or waits for marking), and the accepted answers once shown. */
function ShortResult({ x, revealed }: { x: NonNullable<LessonQuiz['lastResult']>['questions'][number]; revealed: boolean }) {
  const text = typeof x.chosen === 'string' ? x.chosen.trim() : '';
  const tone = x.correct === null ? 'bg-paper' : x.correct ? 'bg-green-50' : 'bg-terracotta-50';
  return (
    <div className="mt-3 grid gap-1.5 text-[0.9375rem]">
      {text ? (
        <div className={`flex items-start gap-2 rounded-lg px-3 py-2 ${tone}`}>
          <Icon name={x.correct === null ? 'clock' : x.correct ? 'check' : 'x'} size={18} className={`mt-0.5 shrink-0 ${x.correct === false ? 'text-terracotta-700' : 'text-green-700'}`} />
          <span className="min-w-0">
            <span className="block text-xs font-bold uppercase tracking-wide text-sage-700">
              {Q.yourAnswer}, {(x.correct === null ? Q.pendingAnswer : x.correct ? Q.right : Q.wrong).toLowerCase()}
            </span>
            <span className="whitespace-pre-wrap break-words">{text}</span>
          </span>
        </div>
      ) : (
        <p className="px-3 text-sm font-semibold text-terracotta-700">{Q.noAnswer}</p>
      )}
      {revealed && !!x.acceptedAnswers?.length && <p className="px-3 text-sm text-sage-700">{Q.accepted(x.acceptedAnswers.join(', '))}</p>}
    </div>
  );
}

/**
 * A quiz lesson: an intro card with the rules, then the questions with answers saved as they are chosen (and kept on
 * the phone if the network drops), a timer when there is a time limit, and the result with explanations.
 */
export function QuizLesson({ lessonId, slug, quiz }: { lessonId: string; slug: string; quiz: LessonQuiz }) {
  const router = useRouter();
  const [q, setQ] = useState(quiz);
  const open = q.open;
  const store = open ? `agi-quiz-${open.id}` : '';
  const [answers, setAnswers] = useState<Record<string, QuizAnswer>>(() => ({ ...(open?.answers ?? {}) }));
  const [save, setSave] = useState<SaveState>('idle');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [notice, setNotice] = useState('');
  const pending = useRef<Record<string, QuizAnswer>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const left = useCountdown(open?.deadlineAt ?? null);
  const sentAtZero = useRef(false);
  // After Start and Send, focus moves to the first question or the result, once React has drawn it.
  const focusNext = useRef<string | null>(null);
  useEffect(() => {
    if (!focusNext.current) return;
    document.getElementById(focusNext.current)?.focus();
    focusNext.current = null;
  });

  // Answers chosen while offline come back from the phone and are sent again.
  useEffect(() => {
    if (!open) return;
    const kept = local.get<Record<string, QuizAnswer>>(store);
    if (kept && Object.keys(kept).length) {
      setAnswers((a) => ({ ...a, ...kept }));
      pending.current = { ...kept };
      void flush();
    }
    const online = () => void flush();
    window.addEventListener('online', online);
    return () => window.removeEventListener('online', online);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open?.id]);

  const flush = useCallback(async () => {
    if (!open || !Object.keys(pending.current).length) return;
    const batch = { ...pending.current };
    setSave('saving');
    try {
      await call('PUT', `/learn/quiz-attempts/${open.id}/answers`, { answers: batch });
      for (const k of Object.keys(batch)) if (pending.current[k] === batch[k]) delete pending.current[k];
      if (!Object.keys(pending.current).length) local.drop(store);
      setSave('saved');
    } catch (e) {
      if (e instanceof ProblemError && e.problem.code === 'time_up') {
        setNotice(Q.timeUp);
        await reload();
        return;
      }
      setSave(e instanceof ProblemError && e.problem.status !== 0 ? 'idle' : 'local');
      if (e instanceof ProblemError && e.problem.status !== 0) setError(e.problem.title);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open?.id, store]);

  const reload = async () => {
    const v = await call<{ lesson: { quiz: LessonQuiz } }>('GET', `/learn/courses/${encodeURIComponent(slug)}/lessons/${lessonId}`).catch(() => null);
    if (v) setQ(v.lesson.quiz);
    router.refresh();
  };

  /** An option chosen, or a short answer typed: kept on the phone at once and sent shortly after (longer while typing). */
  const choose = (qid: string, v: QuizAnswer) => {
    setAnswers((a) => ({ ...a, [qid]: v }));
    pending.current[qid] = v;
    local.set(store, { ...(local.get<Record<string, QuizAnswer>>(store) ?? {}), [qid]: v });
    setSave('saving');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), typeof v === 'string' ? 900 : 500);
  };

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      const s = await call<LessonQuiz>('POST', `/learn/lessons/${lessonId}/quiz/start`);
      setQ(s);
      setAnswers({ ...(s.open?.answers ?? {}) });
      setSave('idle');
      focusNext.current = 'quiz-q1';
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = useCallback(async () => {
    if (!open) return;
    setBusy(true);
    setError(null);
    setConfirm(false);
    clearTimeout(timer.current);
    try {
      const s = await call<LessonQuiz>('POST', `/learn/quiz-attempts/${open.id}/submit`, { answers });
      local.drop(store);
      pending.current = {};
      setQ(s);
      router.refresh();
      focusNext.current = 'quiz-result';
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }, [open, answers, store, router]);

  // When time runs out, the answers are sent once on their own.
  useEffect(() => {
    if (left === 0 && open && !sentAtZero.current) {
      sentAtZero.current = true;
      setNotice(Q.timeUp);
      void submit();
    }
  }, [left, open, submit]);

  // Screen readers hear the time at 5, 2 and 1 minutes left, not every second.
  const minutes = left == null ? null : Math.ceil(left / 60);
  const [spoken, setSpoken] = useState('');
  useEffect(() => {
    if (minutes != null && [5, 2, 1].includes(minutes)) setSpoken(Q.timeLeftSr(minutes));
  }, [minutes]);

  const meta = [
    { icon: 'list', text: Q.questions(q.questionCount) },
    { icon: 'award', text: Q.passMark(q.passMark) },
    { icon: 'flag', text: Q.attempts(q.maxAttempts) },
    { icon: 'clock', text: Q.timeLimit(q.timeLimitMinutes) },
  ];

  if (open) {
    const n = open.questions.length;
    const answered = open.questions.filter((x) => hasAnswer(answers[x.id])).length;
    const mm = left != null ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : null;
    return (
      <section aria-labelledby="quiz-h" className="grid gap-5">
        <h2 id="quiz-h" className="sr-only">
          {Q.title}
        </h2>
        <div className="sticky top-[7.375rem] z-10 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-2xl border border-forest-100 bg-white/95 px-4 py-2.5 shadow-sm md:top-[4.5rem] lg:top-[7.25rem]">
          <p className="text-sm font-semibold">{Q.answered(answered, n)}</p>
          <p className="text-xs font-semibold text-sage-700" aria-live="polite">
            {save === 'saving' ? Q.saving : save === 'saved' ? (
              <span className="inline-flex items-center gap-1 text-green-700">
                <Icon name="check" size={14} />
                {Q.saved}
              </span>
            ) : save === 'local' ? Q.savedLocal : ''}
          </p>
          {mm && (
            <p className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold tabular-nums ${left! <= 60 ? 'bg-terracotta-500 text-forest-500' : 'bg-forest-50 text-forest-500'}`}>
              <Icon name="clock" size={16} />
              <span className="sr-only">{Q.timeLeft}: </span>
              {/* The server and the browser count from slightly different moments; the browser's count wins. */}
              <span role="timer" aria-live="off" suppressHydrationWarning>
                {mm}
              </span>
            </p>
          )}
          <span className="sr-only" aria-live="polite">
            {spoken}
          </span>
        </div>
        {notice && <Alert tone="info">{notice}</Alert>}
        {error && <Alert>{error}</Alert>}
        <ol className="grid gap-4">
          {open.questions.map((x, i) => (
            <li key={x.id}>
              <fieldset className="rounded-2xl border border-forest-100 bg-white p-5" disabled={busy}>
                <legend id={i === 0 ? 'quiz-q1' : undefined} tabIndex={-1} className="float-left w-full outline-none">
                  <span className="block text-xs font-bold uppercase tracking-wider text-green-700">{Q.question(i + 1, n)}</span>
                  <span className="mt-1.5 block text-lg font-bold leading-snug">{x.prompt}</span>
                </legend>
                {x.type === 'short' ? (
                  <div className="clear-both pt-4">
                    <label htmlFor={`lq-${x.id}-t`} className="text-sm font-bold">
                      {Q.shortLabel}
                    </label>
                    <p id={`lq-${x.id}-h`} className="text-sm text-sage-700">
                      {Q.shortHint}
                    </p>
                    <textarea id={`lq-${x.id}-t`} rows={3} maxLength={1000} aria-describedby={`lq-${x.id}-h`} value={typeof answers[x.id] === 'string' ? (answers[x.id] as string) : ''} onChange={(e) => choose(x.id, e.target.value)} className="mt-2 block w-full rounded-xl border border-forest-200 px-3 py-2 text-base" />
                  </div>
                ) : (
                <div className="clear-both grid gap-2 pt-4">
                  {x.options.map((o, j) => {
                    const id = `lq-${x.id}-${j}`;
                    const picked = answers[x.id] === j;
                    return (
                      <label key={id} htmlFor={id} className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border p-3 ${picked ? 'border-forest-500 bg-forest-50' : 'border-forest-100 hover:border-forest-300'}`}>
                        <input id={id} type="radio" name={`lq-${x.id}`} checked={picked} onChange={() => choose(x.id, j)} className="mt-0.5 size-5 shrink-0 accent-forest-500" />
                        <span>{o}</span>
                      </label>
                    );
                  })}
                </div>
                )}
              </fieldset>
            </li>
          ))}
        </ol>
        {confirm ? (
          <div className="rounded-2xl border border-terracotta-500 bg-terracotta-50 p-4" role="alertdialog" aria-labelledby="quiz-confirm">
            <p id="quiz-confirm" className="font-semibold">
              {Q.answerAll(n - answered)}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={lbtn('primary')} onClick={() => void submit()} disabled={busy} aria-busy={busy || undefined}>
                {Q.sendAnyway}
              </button>
              <button type="button" className={lbtn('quiet')} onClick={() => setConfirm(false)}>
                {Q.goBack}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <button type="button" className={lbtn('primary', 'w-full sm:w-auto')} disabled={busy} aria-busy={busy || undefined} onClick={() => (answered < n ? setConfirm(true) : void submit())}>
              {Q.send}
            </button>
          </div>
        )}
      </section>
    );
  }

  const r = q.lastResult;
  const canTry = !q.passed && !q.awaitingMarking && q.attemptsLeft !== 0 && q.questionCount > 0;
  return (
    <section aria-labelledby="quiz-h" className="grid gap-5">
      {r?.pending ? (
        <div id="quiz-result" tabIndex={-1} className="rounded-2xl border border-forest-100 bg-white p-5 outline-none sm:p-6">
          <h2 id="quiz-h" className="flex items-center gap-2 font-display text-2xl font-extrabold">
            <Icon name="clock" size={22} className="shrink-0 text-green-700" />
            {Q.pendingTitle}
          </h2>
          {r.autoSubmitted && <p className="mt-1 text-sm">{Q.autoSubmitted}</p>}
          <p className="mt-1 text-sm text-sage-700">{Q.pendingBody}</p>
        </div>
      ) : r ? (
        <div id="quiz-result" tabIndex={-1} className={`rounded-2xl p-5 outline-none sm:p-6 ${r.passed ? 'bg-green-50' : 'bg-terracotta-50'}`}>
          <h2 id="quiz-h" className="font-display text-2xl font-extrabold">
            {r.passed ? Q.passTitle : Q.failTitle}
          </h2>
          <p className="mt-1 font-semibold">{Q.score(r.score ?? 0, r.passMark)}</p>
          {r.autoSubmitted && <p className="mt-1 text-sm">{Q.autoSubmitted}</p>}
          <p className="mt-1 text-sm text-sage-700">{r.passed ? Q.passBody : q.attemptsLeft === 0 ? Q.noneLeft : Q.failBody}</p>
          {r.feedback && (
            <div className="mt-3 rounded-xl bg-white/70 p-3">
              <p className="text-sm font-bold">{Q.feedback}</p>
              <p className="mt-1 whitespace-pre-wrap text-[0.9375rem]">{r.feedback}</p>
            </div>
          )}
          {canTry && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button type="button" className={lbtn('primary')} onClick={() => void start()} disabled={busy} aria-busy={busy || undefined}>
                {Q.tryAgain}
              </button>
              {q.attemptsLeft != null && <span className="text-sm font-semibold text-sage-700">{Q.attemptsLeft(q.attemptsLeft)}</span>}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-forest-100 bg-white p-5 sm:p-6">
          <h2 id="quiz-h" className="text-xl font-bold">
            {Q.title}
          </h2>
          <div className="mt-3">
            <Meta items={meta} />
          </div>
          {q.questionCount ? (
            <>
              <p className="mt-3 text-sm text-sage-700">{q.timeLimitMinutes ? Q.timeHint : Q.noTimeHint}</p>
              <button type="button" className={lbtn('primary', 'mt-5 w-full sm:w-auto')} onClick={() => void start()} disabled={busy} aria-busy={busy || undefined}>
                {Q.start}
                <Icon name="arrowRight" size={18} />
              </button>
            </>
          ) : (
            <p className="mt-3 text-sm text-sage-700">{Q.empty}</p>
          )}
        </div>
      )}
      {error && <Alert>{error}</Alert>}
      {r && (
        <>
          {!r.revealed && !r.pending && <p className="text-sm text-sage-700">{Q.hiddenAnswers}</p>}
          <ol className="grid gap-3">
            {r.questions.map((x, i) => (
              <li key={x.id} className="rounded-2xl border border-forest-100 bg-white p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-green-700">{Q.question(i + 1, r.questions.length)}</p>
                <p className="mt-1.5 font-bold leading-snug">{x.prompt}</p>
                {x.type === 'short' ? (
                  <ShortResult x={x} revealed={r.revealed} />
                ) : (
                <>
                <ul className="mt-3 grid gap-1.5 text-[0.9375rem]">
                  {x.options.map((o, j) => {
                    const mine = x.chosen === j;
                    const right = r.revealed && x.correctIndex === j;
                    if (!mine && !right) return null;
                    return (
                      <li key={j} className={`flex items-start gap-2 rounded-lg px-3 py-2 ${right ? 'bg-green-50' : 'bg-terracotta-50'}`}>
                        <Icon name={right ? 'check' : 'x'} size={18} className={`mt-0.5 shrink-0 ${right ? 'text-green-700' : 'text-terracotta-700'}`} />
                        <span>
                          <span className="block text-xs font-bold uppercase tracking-wide text-sage-700">{mine && right ? `${Q.yourAnswer}, ${Q.right.toLowerCase()}` : mine ? Q.yourAnswer : Q.rightAnswer}</span>
                          {o}
                        </span>
                      </li>
                    );
                  })}
                  {x.chosen == null && <li className="px-3 text-sm font-semibold text-terracotta-700">{Q.noAnswer}</li>}
                </ul>
                {!r.revealed && x.chosen != null && <p className={`mt-2 text-sm font-bold ${x.correct ? 'text-green-700' : 'text-terracotta-700'}`}>{x.correct ? Q.right : Q.wrong}</p>}
                </>
                )}
                {r.revealed && x.explanation && <p className="mt-3 text-sm text-sage-700">{x.explanation}</p>}
              </li>
            ))}
          </ol>
          {q.attempts.length > 1 && (
            <div>
              <h3 className="text-sm font-bold">{Q.history}</h3>
              <ul className="mt-1 text-sm text-sage-700">
                {q.attempts.map((a) => (
                  <li key={a.number}>
                    {a.score == null ? Q.attemptPending(a.number) : Q.attemptRow(a.number, a.score)}, {dateTime(a.submittedAt)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}

// Assignments

const TONE: Record<string, string> = {
  approved: 'bg-green-100 text-green-800',
  needs_changes: 'bg-terracotta-500 text-forest-500',
  submitted: 'bg-forest-50 text-forest-500',
  draft: 'bg-sage-100 text-forest-500',
  not_started: 'bg-sage-100 text-forest-500',
  replaced: 'bg-sage-100 text-sage-700',
};

function StatusPill({ status }: { status: string }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${TONE[status] ?? TONE.draft}`}>{A.status[status] ?? status}</span>;
}

function FileRow({ f, onRemove, busy }: { f: AssignmentFileView; onRemove?: () => void; busy?: boolean }) {
  return (
    <li className="flex items-center gap-3 rounded-xl border border-forest-100 bg-white px-3 py-2">
      <Icon name="file" path={WORK_ICONS.file} size={20} className="shrink-0 text-green-700" />
      <a href={f.url} className="min-w-0 flex-1 truncate font-semibold" aria-label={A.open(f.name)} target="_blank" rel="noopener noreferrer">
        {f.name}
      </a>
      <span className="shrink-0 text-xs text-sage-700">{fileSize(f.bytes)}</span>
      {onRemove && (
        <button type="button" onClick={onRemove} disabled={busy} className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-sage-700 hover:bg-forest-50">
          <Icon name="trash" path={WORK_ICONS.trash} size={18} />
          <span className="sr-only">{A.remove(f.name)}</span>
        </button>
      )}
    </li>
  );
}

/** The rubric, as the learner sees it before sending, or with the points given once reviewed. */
function RubricList({ rubric, scores }: { rubric: RubricCriterion[]; scores?: number[] }) {
  return (
    <ul className="mt-2 grid gap-1.5">
      {rubric.map((c, i) => (
        <li key={i} className="flex items-start justify-between gap-3 rounded-lg bg-paper px-3 py-2 text-sm">
          <span className="min-w-0">
            <span className="font-semibold">{c.title}</span>
            {c.description && <span className="block text-sage-700">{c.description}</span>}
          </span>
          <span className="shrink-0 font-bold tabular-nums">{scores?.length ? A.criterionScore(scores[i] ?? 0, c.points) : A.criterionPoints(c.points)}</span>
        </li>
      ))}
    </ul>
  );
}

function Version({ v, max, rubric }: { v: AssignmentVersion; max: number; rubric: RubricCriterion[] }) {
  return (
    <li className="rounded-2xl border border-forest-100 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="font-bold">{A.version(v.version)}</h4>
        <StatusPill status={v.status} />
        <span className="text-xs text-sage-700">{A.sentOn(dateTime(v.submittedAt))}</span>
        {v.late && <span className="text-xs font-semibold text-terracotta-700">{A.late}</span>}
      </div>
      {(v.feedback || v.grade != null) && (
        <div className="mt-3 rounded-xl bg-paper p-3">
          <p className="text-sm font-bold">{A.feedback}</p>
          {v.feedback && <p className="mt-1 whitespace-pre-wrap text-[0.9375rem]">{v.feedback}</p>}
          <p className="mt-1 text-xs text-sage-700">
            {v.grade != null && <>{A.grade(v.grade, max)}. </>}
            {v.reviewedAt && A.reviewedOn(date(v.reviewedAt))}
          </p>
          {rubric.length > 0 && v.rubricScores.length === rubric.length && <RubricList rubric={rubric} scores={v.rubricScores} />}
        </div>
      )}
      {v.text && <p className="mt-3 line-clamp-6 whitespace-pre-wrap text-[0.9375rem] text-sage-700">{v.text}</p>}
      {v.link && (
        <a href={v.link} target="_blank" rel="noopener noreferrer nofollow" className="mt-2 inline-flex max-w-full items-center gap-1.5 break-all text-sm font-semibold">
          <Icon name="link" path={WORK_ICONS.link} size={16} className="shrink-0" />
          {v.link}
        </a>
      )}
      {v.files.length > 0 && (
        <ul className="mt-3 grid gap-2">
          {v.files.map((f) => (
            <FileRow key={f.id} f={f} />
          ))}
        </ul>
      )}
    </li>
  );
}

/** Sends one file with a progress bar: the bytes go straight to storage, then the API checks them. */
function sendFile(url: string, headers: Record<string, string>, file: File, onProgress: (n: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open('PUT', url);
    for (const [k, v] of Object.entries(headers)) x.setRequestHeader(k, v);
    // Our own upload address needs the CSRF token; a storage address must not get it.
    if (url.startsWith('/')) x.setRequestHeader('x-csrf-token', readCookie('agi_csrf') ?? '');
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    x.onload = () => (x.status >= 200 && x.status < 300 ? resolve() : reject(new Error(String(x.status))));
    x.onerror = () => reject(new Error('network'));
    x.send(file);
  });
}

const HTTPS = /^https:\/\/[^\s/$.?#].[^\s]*$/i;

/**
 * An assignment lesson: what to send and by when, a written answer and a link that save as they are typed, files
 * with a progress bar, and every version sent with its feedback.
 */
export function AssignmentLesson({ lessonId, slug, assignment }: { lessonId: string; slug: string; assignment: LessonAssignment }) {
  const router = useRouter();
  const [a, setA] = useState(assignment);
  const latest = a.versions[0] ?? null;
  const store = `agi-assignment-${lessonId}`;
  const [editing, setEditing] = useState(() => !!a.draft || !latest || latest.status === 'needs_changes');
  const [text, setText] = useState(() => a.draft?.text ?? latest?.text ?? '');
  const [link, setLink] = useState(() => a.draft?.link ?? latest?.link ?? '');
  const [save, setSave] = useState<{ state: SaveState; at?: string }>({ state: 'idle' });
  const [linkError, setLinkError] = useState<string | null>(null);
  const [upload, setUpload] = useState<{ name: string; n: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const fileInput = useRef<HTMLInputElement>(null);
  const takes = (t: string) => a.submissionTypes.includes(t as 'file');
  const files = a.draft?.files ?? (editing ? (latest?.files ?? []) : []);

  const reload = async () => {
    const v = await call<{ lesson: { assignment: LessonAssignment } }>('GET', `/learn/courses/${encodeURIComponent(slug)}/lessons/${lessonId}`);
    setA(v.lesson.assignment);
    return v.lesson.assignment;
  };

  const saveDraft = useCallback(
    async (t: string, l: string) => {
      if (l && !HTTPS.test(l)) {
        setLinkError(A.linkHint);
        return false;
      }
      setLinkError(null);
      setSave({ state: 'saving' });
      try {
        const r = await call<{ savedAt: string }>('PUT', `/learn/lessons/${lessonId}/assignment/draft`, { text: takes('text') ? t : '', link: takes('link') ? l : '' });
        local.drop(store);
        setSave({ state: 'saved', at: r.savedAt });
        return true;
      } catch (e) {
        if (e instanceof ProblemError && e.problem.status !== 0) {
          setSave({ state: 'idle' });
          setError(e.problem.title);
        } else setSave({ state: 'local' });
        return false;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lessonId, store],
  );

  // A written answer kept on the phone while offline comes back and is saved again.
  useEffect(() => {
    const kept = local.get<{ text: string; link: string }>(store);
    if (kept && a.canEdit) {
      setText(kept.text);
      setLink(kept.link);
      setEditing(true);
      void saveDraft(kept.text, kept.link);
    }
    const online = () => {
      const k = local.get<{ text: string; link: string }>(store);
      if (k) void saveDraft(k.text, k.link);
    };
    window.addEventListener('online', online);
    return () => window.removeEventListener('online', online);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const typed = (t: string, l: string) => {
    setText(t);
    setLink(l);
    local.set(store, { text: t, link: l });
    setSave({ state: 'saving' });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void saveDraft(t, l), 1200);
  };

  const addFiles = async (list: FileList | null) => {
    if (!list?.length) return;
    setError(null);
    let count = files.length;
    for (const file of Array.from(list)) {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      if (!a.fileTypes.includes(ext)) {
        setError(A.badType(file.name));
        continue;
      }
      if (file.size > a.maxBytes) {
        setError(A.tooBig(file.name));
        continue;
      }
      if (count >= a.maxFiles) {
        setError(A.tooMany(a.maxFiles));
        break;
      }
      setUpload({ name: file.name, n: 0 });
      try {
        const t = await call<{ key: string; token: string; url: string; headers: Record<string, string> }>('POST', `/learn/lessons/${lessonId}/assignment/files/start`, { name: file.name, size: file.size });
        await sendFile(t.url, t.headers, file, (n) => setUpload({ name: file.name, n }));
        await call('POST', `/learn/lessons/${lessonId}/assignment/files/finish`, { key: t.key, token: t.token, name: file.name, size: file.size });
        count++;
        setNotice(A.uploaded(file.name));
      } catch (e) {
        setError(e instanceof ProblemError && e.problem.status !== 0 ? e.problem.title : A.uploadFailed(file.name));
      }
    }
    setUpload(null);
    if (fileInput.current) fileInput.current.value = '';
    await reload().catch(() => undefined);
  };

  const removeFile = async (f: AssignmentFileView) => {
    setBusy(true);
    try {
      let id = f.id;
      // A file carried over from the last version: start the new draft first, then remove its copy of the file.
      if (!a.draft) {
        if (!(await saveDraft(text, link))) return;
        const fresh = await reload();
        id = fresh.draft?.files.find((x) => x.name === f.name && x.bytes === f.bytes)?.id ?? '';
        if (!id) return;
      }
      await call('DELETE', `/learn/assignment-files/${id}`);
      setNotice(A.removed(f.name));
      await reload();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  };

  const startNew = async () => {
    setEditing(true);
    // Saving once makes a new draft that starts from the last version, files included.
    if (await saveDraft(text, link)) await reload().catch(() => undefined);
    requestAnimationFrame(() => document.getElementById('as-text')?.focus());
  };

  const submit = async () => {
    setBusy(true);
    setError(null);
    clearTimeout(timer.current);
    try {
      if (!(await saveDraft(text, link))) return;
      const s = await call<LessonAssignment>('POST', `/learn/lessons/${lessonId}/assignment/submit`);
      setA(s);
      setEditing(false);
      setNotice(A.sent);
      router.refresh();
      requestAnimationFrame(() => document.getElementById('as-status')?.focus());
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  };

  const meta = [
    a.dueAt ? { icon: 'calendar', text: a.overdue ? A.overdue(dateTime(a.dueAt)) : A.due(dateTime(a.dueAt)) } : { icon: 'calendar', text: A.noDue },
    { icon: 'upload', text: `${A.takes}: ${a.submissionTypes.map((t) => A.types[t].toLowerCase()).join(', ')}` },
    { icon: 'award', text: A.points(a.maxPoints, a.passPoints) },
  ];
  const typeList = a.fileTypes.filter((t) => t !== 'jpg').map((t) => t.toUpperCase()).join(', ');

  return (
    <section aria-labelledby="as-h" className="grid gap-5">
      <div className="rounded-2xl border border-forest-100 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="as-h" className="text-xl font-bold">
            {A.title}
          </h2>
          <span id="as-status" tabIndex={-1} className="outline-none">
            <StatusPill status={a.status} />
          </span>
        </div>
        {(a.status === 'submitted' && a.blockedReason) || A.statusHint[a.status] ? <p className="mt-2 text-sm text-sage-700">{a.status === 'submitted' && a.blockedReason ? a.blockedReason : A.statusHint[a.status]}</p> : null}
        <div className="mt-3">
          <Meta items={meta} />
        </div>
        {a.rubric.length > 0 && (
          <div className="mt-4">
            <h3 className="text-sm font-bold">{A.rubric}</h3>
            <RubricList rubric={a.rubric} />
          </div>
        )}
      </div>

      {notice && <Alert tone="info">{notice}</Alert>}
      {error && <Alert>{error}</Alert>}

      {a.canEdit && !editing && (
        <div>
          <button type="button" className={lbtn('secondary')} onClick={() => void startNew()}>
            {A.newVersion}
          </button>
        </div>
      )}

      {a.canEdit && editing && (
        <form
          className="grid gap-5 rounded-2xl border border-forest-100 bg-white p-5 sm:p-6"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
          noValidate
        >
          {takes('text') && (
            <div>
              <label htmlFor="as-text" className="font-bold">
                {A.text}
              </label>
              <p id="as-text-hint" className="text-sm text-sage-700">
                {A.textHint}
              </p>
              <textarea
                id="as-text"
                value={text}
                onChange={(e) => typed(e.target.value, link)}
                rows={8}
                maxLength={20000}
                aria-describedby="as-text-hint as-save"
                className="mt-2 w-full rounded-xl border border-forest-200 bg-white px-3 py-2.5 text-base leading-relaxed focus:border-forest-500"
              />
            </div>
          )}
          {takes('link') && (
            <div>
              <label htmlFor="as-link" className="font-bold">
                {A.link}
              </label>
              <p id="as-link-hint" className="text-sm text-sage-700">
                {A.linkHint}
              </p>
              <input
                id="as-link"
                type="url"
                inputMode="url"
                value={link}
                placeholder="https://"
                onChange={(e) => typed(text, e.target.value.trim())}
                aria-invalid={!!linkError || undefined}
                aria-describedby={linkError ? 'as-link-error' : 'as-link-hint'}
                className="mt-2 min-h-12 w-full rounded-xl border border-forest-200 bg-white px-3 text-base focus:border-forest-500"
              />
              {linkError && (
                <p id="as-link-error" className="mt-1 text-sm font-semibold text-red-700">
                  {linkError}
                </p>
              )}
            </div>
          )}
          {takes('file') && (
            <div>
              <p className="font-bold" id="as-files-h">
                {A.files}
              </p>
              <p className="text-sm text-sage-700">{A.filesHint(typeList, a.maxFiles)}</p>
              {files.length > 0 && (
                <ul className="mt-3 grid gap-2" aria-labelledby="as-files-h">
                  {files.map((f) => (
                    <FileRow key={f.id} f={f} busy={busy || !!upload} onRemove={() => void removeFile(f)} />
                  ))}
                </ul>
              )}
              {upload && (
                <div className="mt-3">
                  <p className="text-sm font-semibold">{A.uploading(upload.name, upload.n)}</p>
                  <div role="progressbar" aria-label={upload.name} aria-valuenow={upload.n} aria-valuemin={0} aria-valuemax={100} className="mt-1 h-2 overflow-hidden rounded-full bg-forest-50">
                    <div className="h-full bg-green-600 transition-[width] motion-reduce:transition-none" style={{ width: `${upload.n}%` }} />
                  </div>
                </div>
              )}
              {files.length < a.maxFiles && (
                <label className={lbtn('secondary', 'mt-3 cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-forest-500')}>
                  <Icon name="upload" path={WORK_ICONS.upload} size={18} />
                  {A.choose}
                  <input ref={fileInput} type="file" multiple className="sr-only" accept={a.fileTypes.map((t) => `.${t}`).join(',')} disabled={!!upload} onChange={(e) => void addFiles(e.target.files)} />
                </label>
              )}
              <p className="mt-2 text-xs text-sage-700">{A.privateNote}</p>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3 border-t border-forest-100 pt-4">
            <button type="submit" className={lbtn('primary')} disabled={busy || !!upload} aria-busy={busy || undefined}>
              {latest ? A.resubmit : A.submit}
            </button>
            <p id="as-save" className="text-xs font-semibold text-sage-700" aria-live="polite">
              {save.state === 'saving' ? A.saving : save.state === 'saved' && save.at ? A.savedAt(time(save.at)) : save.state === 'local' ? A.saveFailed : ''}
            </p>
          </div>
        </form>
      )}

      {a.versions.length > 0 && (
        <div>
          <h3 className="text-lg font-bold">{A.versions}</h3>
          <ol className="mt-3 grid gap-3">
            {a.versions.map((v) => (
              <Version key={v.id} v={v} max={a.maxPoints} rubric={a.rubric} />
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
