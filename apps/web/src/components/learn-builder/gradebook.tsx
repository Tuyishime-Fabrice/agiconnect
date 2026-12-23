'use client';
import { useState } from 'react';
import Link from 'next/link';
import { call, useApi } from '@/lib/client-api';
import { builder as b } from '@/i18n/en/learn-builder';
import { Loading, ReasonAction } from '@/components/admin/kit';
import { Alert, Badge, btn, cx } from '@/components/ui';
import { Icon } from '@/components/icons';
import { KindIcon } from '@/components/learn/learn-ui';
import { dateTime } from '@/lib/format';

type QuizCell = { score: number | null; passed: boolean; attempts: number; pending?: boolean };
type TaskCell = { status: string; grade: number | null; max: number; version: number };
type Row = { userId: string; name: string; email: string | null; startedAt: string; lastActiveAt: string; done: number; total: number; percent: number; passedAt: string | null; certificateCode: string | null; cells: Record<string, QuizCell | TaskCell | null> };
type Book = { course: { id: string; title: string; slug: string; certificateEnabled: boolean; certificateRule: string }; items: { id: string; kind: 'quiz' | 'assignment' | 'final'; title: string }[]; rows: Row[]; canIssue: boolean };

function Cell({ v }: { v: QuizCell | TaskCell | null }) {
  if (!v) return <span className="text-sage-500">{b.notTaken}</span>;
  if ('status' in v)
    return (
      <span className="inline-flex flex-col items-start gap-0.5">
        <Badge tone={v.status === 'approved' ? 'green' : v.status === 'needs_changes' ? 'terracotta' : 'neutral'}>{b.cellStatus[v.status] ?? v.status}</Badge>
        {v.grade != null && <span className="text-xs tabular-nums text-sage-700">{v.grade}/{v.max}</span>}
      </span>
    );
  return (
    <span className="inline-flex flex-col">
      {v.score == null && v.pending ? (
        <Badge tone="terracotta">{b.cellToMark}</Badge>
      ) : (
        <span className={cx('font-bold tabular-nums', v.passed ? 'text-green-800' : 'text-forest-900')}>
          {v.score ?? 0}%{v.passed && <Icon name="check" size={14} className="ml-1 inline" aria-label={b.cellPassed} />}
        </span>
      )}
      {v.pending && v.score != null && <span className="text-xs font-semibold text-terracotta-800">{b.cellToMark}</span>}
      <span className="text-xs text-sage-600">{b.attemptsN(v.attempts)}</span>
    </span>
  );
}

/** Every learner's progress and scores for one course, with the CSV download and, for staff, certificates by hand. */
export function Gradebook({ courseId }: { courseId: string }) {
  const { data: g, error, reload } = useApi<Book>(`/admin/courses/${courseId}/gradebook`);
  const [note, setNote] = useState<string | null>(null);
  if (!g) return <Loading error={error} />;
  const manual = g.course.certificateRule === 'manual';
  return (
    <section aria-labelledby="gb-h">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="gb-h" className="text-lg font-bold">
            {b.grades}
          </h2>
          <p className="text-sm text-sage-700">{b.gradesIntro}</p>
        </div>
        {g.rows.length > 0 && (
          <a className={btn('secondary')} href={`/api/admin/courses/${courseId}/gradebook.csv`}>
            <Icon name="download" size={16} />
            {b.gradesCsv}
          </a>
        )}
      </div>
      {note && <Alert tone="success">{note}</Alert>}
      {!g.rows.length ? (
        <p className="rounded-3xl border border-dashed border-forest-200 bg-white p-8 text-center text-sm text-sage-600">{b.gradesNone}</p>
      ) : (
        <div role="region" aria-label={b.grades} tabIndex={0} className="overflow-x-auto rounded-3xl border border-forest-100/70 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-paper text-left text-xs uppercase tracking-wide text-sage-600">
              <tr>
                <th scope="col" className="sticky left-0 z-10 bg-paper px-4 py-3">{b.colLearner}</th>
                <th scope="col" className="px-4 py-3">{b.colProgress}</th>
                {g.items.map((it) => (
                  <th key={it.id} scope="col" className="min-w-32 px-4 py-3 normal-case tracking-normal">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-forest-800">
                      <KindIcon kind={it.kind === 'final' ? 'quiz' : it.kind} size={14} className="shrink-0" />
                      {it.title}
                    </span>
                  </th>
                ))}
                <th scope="col" className="px-4 py-3">{b.colPassed}</th>
                <th scope="col" className="px-4 py-3">{b.colCertificate}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest-100/70">
              {g.rows.map((r) => (
                <tr key={r.userId} className="border-t border-forest-100/70">
                  <th scope="row" className="sticky left-0 z-10 bg-white px-4 py-3 text-left font-normal">
                    <span className="block font-bold text-forest-900">{r.name}</span>
                    {r.email && <span className="block text-xs text-sage-600">{r.email}</span>}
                    <span className="block text-xs text-sage-600">{dateTime(r.lastActiveAt)}</span>
                  </th>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-16 overflow-hidden rounded-full bg-forest-100" aria-hidden="true">
                        <span className="block h-full rounded-full bg-green-500" style={{ width: `${r.percent}%` }} />
                      </span>
                      <span className="tabular-nums">{r.percent}%</span>
                    </span>
                    <span className="text-xs text-sage-600">
                      {r.done}/{r.total}
                    </span>
                  </td>
                  {g.items.map((it) => (
                    <td key={it.id} className="px-4 py-3 align-top">
                      <Cell v={r.cells[it.id]} />
                    </td>
                  ))}
                  <td className="px-4 py-3">{r.passedAt ? dateTime(r.passedAt) : ''}</td>
                  <td className="px-4 py-3">
                    {r.certificateCode ? (
                      <Link href={`/verify/${r.certificateCode}`} className="font-mono text-xs font-bold">
                        {r.certificateCode}
                      </Link>
                    ) : g.canIssue && (r.passedAt || manual) ? (
                      <ReasonAction
                        label={b.issue}
                        onConfirm={async (reason) => {
                          const c = await call<{ code: string }>('POST', `/admin/courses/${courseId}/certificates`, { userId: r.userId, reason });
                          setNote(b.issued(c.code));
                          await reload();
                        }}
                      />
                    ) : (
                      ''
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
