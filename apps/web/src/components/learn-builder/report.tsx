'use client';
import { useApi } from '@/lib/client-api';
import { builder as b } from '@/i18n/en/learn-builder';
import { Loading, Table } from '@/components/admin/kit';
import { KindIcon } from '@/components/learn/learn-ui';
import { cx } from '@/components/ui';

type Report = {
  stoppedAfterDays: number;
  totals: { enrolled: number; last30Days: number; active30Days: number; passed: number; completionRate: number | null; stopped: number };
  weeks: { weekStart: string; enrolled: number; passed: number }[];
  quizzes: { id: string; title: string; attempts: number; learners: number; averageBest: number | null; passRate: number | null }[];
  lessons: { id: string; title: string; kind: string; required: boolean; module: string | null; completed: number; stoppedHere: number }[];
};

const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
// Completed bars carry a stripe as well as their colour, so the two series differ without colour (CVD check: WARN band).
const STRIPES = 'repeating-linear-gradient(135deg, var(--color-terracotta-500) 0 4px, var(--color-terracotta-300) 4px 7px)';

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-3xl border border-forest-100/80 bg-white p-4">
      <p className="text-sm font-semibold text-sage-600">{label}</p>
      <p className="display mt-1 text-3xl text-forest-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-sage-600">{hint}</p>}
    </div>
  );
}

/** Enrolments and completions per week: paired columns on one baseline, with a legend, hover and a table view. */
function Weekly({ weeks }: { weeks: Report['weeks'] }) {
  const max = Math.max(1, ...weeks.flatMap((w) => [w.enrolled, w.passed]));
  const top = max <= 4 ? max : Math.ceil(max / 5) * 5;
  const h = (n: number) => `${(n / top) * 100}%`;
  const last = weeks[weeks.length - 1];
  return (
    <figure className="rounded-3xl border border-forest-100/80 bg-white p-4 sm:p-5">
      <figcaption>
        <h3 className="font-bold text-forest-900">{b.weekly}</h3>
        <p className="text-xs text-sage-600">{b.weeklyHint}</p>
      </figcaption>
      <ul className="mt-3 flex flex-wrap gap-4 text-xs font-semibold text-forest-800" aria-label={b.legend}>
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded-sm bg-green-500" aria-hidden="true" />
          {b.enrolledSeries}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded-sm" style={{ background: STRIPES }} aria-hidden="true" />
          {b.passedSeries}
        </li>
      </ul>
      <div className="relative mt-3 flex h-44 pl-7" aria-hidden="true">
        <span className="absolute left-0 top-0 -translate-y-1/2 text-[0.6875rem] text-sage-600">{top}</span>
        <span className="absolute bottom-0 left-0 translate-y-1/2 text-[0.6875rem] text-sage-600">0</span>
        <div className="pointer-events-none absolute inset-x-7 top-0 border-t border-forest-100" />
        <div className="pointer-events-none absolute inset-x-7 top-1/2 border-t border-forest-100" />
        <div className="absolute inset-x-7 bottom-0 border-t border-forest-200" />
        <div className="relative flex flex-1 items-end justify-between gap-0.5">
          {weeks.map((w) => (
            <div key={w.weekStart} tabIndex={-1} className="group relative flex h-full flex-1 items-end justify-center gap-[2px]">
              <span className="block w-full max-w-3 rounded-t-[4px] bg-green-500" style={{ height: h(w.enrolled), minHeight: w.enrolled ? 2 : 0 }} />
              <span className="block w-full max-w-3 rounded-t-[4px]" style={{ height: h(w.passed), minHeight: w.passed ? 2 : 0, background: STRIPES }} />
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-forest-900 px-2 py-1 text-[0.6875rem] text-white shadow group-hover:block">
                {b.weekOf} {day(w.weekStart)}: {w.enrolled} {b.enrolledSeries.toLowerCase()}, {w.passed} {b.passedSeries.toLowerCase()}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1 flex justify-between pl-7 text-[0.6875rem] text-sage-600" aria-hidden="true">
        <span>{day(weeks[0].weekStart)}</span>
        <span>{day(last.weekStart)}</span>
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-semibold text-green-700">{b.asTable}</summary>
        <table className="mt-2 w-full text-left text-sm">
          <caption className="sr-only">{b.weekly}</caption>
          <thead className="text-xs uppercase tracking-wide text-sage-600">
            <tr>
              <th scope="col" className="py-1">{b.weekOf}</th>
              <th scope="col" className="py-1 text-right">{b.enrolledSeries}</th>
              <th scope="col" className="py-1 text-right">{b.passedSeries}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-forest-100/70">
            {weeks.map((w) => (
              <tr key={w.weekStart}>
                <th scope="row" className="py-1 font-normal">{day(w.weekStart)}</th>
                <td className="py-1 text-right tabular-nums">{w.enrolled}</td>
                <td className="py-1 text-right tabular-nums">{w.passed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

/** Course report: totals, weekly enrolments, quiz scores and where learners stop. */
export function CourseReport({ courseId }: { courseId: string }) {
  const { data: r, error } = useApi<Report>(`/admin/courses/${courseId}/report`);
  if (!r) return <Loading error={error} />;
  const pct = (n: number | null) => (n == null ? '-' : `${n}%`);
  const most = Math.max(1, r.totals.enrolled);
  return (
    <div className="space-y-5">
      <p className="text-sm text-sage-700">{b.reportIntro}</p>
      {!r.totals.enrolled && <p className="rounded-2xl bg-terracotta-50 p-4 text-sm text-forest-800">{b.reportEmpty}</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <Tile label={b.totals.enrolled} value={String(r.totals.enrolled)} />
        <Tile label={b.totals.last30Days} value={String(r.totals.last30Days)} />
        <Tile label={b.totals.active30Days} value={String(r.totals.active30Days)} />
        <Tile label={b.totals.passed} value={String(r.totals.passed)} />
        <Tile label={b.totals.completionRate} value={pct(r.totals.completionRate)} />
        <Tile label={b.totals.stopped} value={String(r.totals.stopped)} hint={b.stoppedHint(r.stoppedAfterDays)} />
      </div>
      <Weekly weeks={r.weeks} />

      <section aria-labelledby="rep-quiz">
        <h3 id="rep-quiz" className="mb-2 font-bold">
          {b.quizScores}
        </h3>
        <Table
          rows={r.quizzes}
          rowKey={(q) => q.id}
          label={b.quizScores}
          empty={b.quizzesNone}
          columns={[
            { label: b.quizCols.quiz, render: (q) => <strong>{q.title}</strong> },
            { label: b.quizCols.learners, render: (q) => q.learners, className: 'text-right tabular-nums' },
            { label: b.quizCols.attempts, render: (q) => q.attempts, className: 'text-right tabular-nums' },
            { label: b.quizCols.average, render: (q) => pct(q.averageBest), className: 'text-right tabular-nums' },
            { label: b.quizCols.passRate, render: (q) => pct(q.passRate), className: 'text-right tabular-nums' },
          ]}
        />
      </section>

      <section aria-labelledby="rep-drop">
        <h3 id="rep-drop" className="font-bold">
          {b.dropOff}
        </h3>
        <p className="mb-2 text-sm text-sage-700">{b.dropOffIntro(r.stoppedAfterDays)}</p>
        <div role="region" aria-label={b.dropOff} tabIndex={0} className="overflow-x-auto rounded-3xl border border-forest-100/70 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-paper text-left text-xs uppercase tracking-wide text-sage-600">
              <tr>
                <th scope="col" className="px-4 py-3">{b.dropCols.lesson}</th>
                <th scope="col" className="w-1/2 px-4 py-3">{b.dropCols.completed}</th>
                <th scope="col" className="px-4 py-3 text-right">{b.dropCols.stopped}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest-100/70">
              {r.lessons.map((l) => (
                <tr key={l.id}>
                  <th scope="row" className="px-4 py-2.5 text-left font-normal">
                    <span className="flex items-center gap-2">
                      <KindIcon kind={l.kind} size={14} className="shrink-0 text-green-700" />
                      <span className="font-semibold text-forest-900">{l.title}</span>
                    </span>
                    {l.module && <span className="ml-6 block text-xs text-sage-600">{l.module}</span>}
                  </th>
                  <td className="px-4 py-2.5">
                    <span className="flex items-center gap-2">
                      <span className="h-3 min-w-0 flex-1 rounded-r-[4px] bg-transparent" aria-hidden="true">
                        <span className="block h-full rounded-r-[4px] bg-green-500" style={{ width: `${(l.completed / most) * 100}%`, minWidth: l.completed ? 2 : 0 }} />
                      </span>
                      <span className="w-10 shrink-0 text-right tabular-nums">{l.completed}</span>
                    </span>
                  </td>
                  <td className={cx('px-4 py-2.5 text-right tabular-nums', l.stoppedHere > 0 && 'font-bold text-terracotta-800')}>{l.stoppedHere}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
