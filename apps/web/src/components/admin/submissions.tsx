'use client';
import { useState } from 'react';
import { t } from '@/i18n';
import { call, useApi, useSubmit } from '@/lib/client-api';
import { Loading, Table } from '@/components/admin/kit';
import { Alert, Badge, Button, Card, Section, Select, TextArea, Input } from '@/components/ui';
import { Icon } from '@/components/icons';
import { dateTime, fileSize } from '@/lib/format';
import type { StaffSubmission } from '@/lib/types';
import { learnAdmin } from '@/i18n/en/learn-admin';

const s = { ...learnAdmin, cols: t.learn.admin.cols };

/** One sent version: what the member wrote, linked and attached, and the review form. */
function Review({ sub, onDone }: { sub: StaffSubmission; onDone: () => Promise<unknown> }) {
  const [feedback, setFeedback] = useState('');
  const [grade, setGrade] = useState('');
  const { busy, error, fields, run } = useSubmit();
  const send = (status: 'approved' | 'needs_changes') =>
    run(async () => {
      await call('PUT', `/admin/learn/submissions/${sub.id}/review`, { status, feedback, grade: grade === '' ? null : Number(grade) });
      await onDone();
    });
  return (
    <Card className="mb-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-lg font-bold">
          {sub.learner.name}: {sub.lesson.title}
        </h3>
        <Badge>{s.reviewVersion(sub.version)}</Badge>
        {sub.late && <Badge tone="terracotta">{s.reviewLate}</Badge>}
      </div>
      <p className="mt-1 text-sm text-sage-700">
        {sub.course.title}, {sub.learner.email ? `${sub.learner.email}, ` : ''}
        {dateTime(sub.submittedAt)}
      </p>
      {sub.text && (
        <div className="mt-4">
          <p className="text-sm font-semibold">{s.reviewText}</p>
          <p className="mt-1 max-h-80 overflow-y-auto whitespace-pre-wrap rounded-xl bg-paper p-3 text-[0.9375rem]" tabIndex={0}>
            {sub.text}
          </p>
        </div>
      )}
      {sub.link && (
        <p className="mt-3 text-sm">
          <span className="font-semibold">{s.reviewLink}: </span>
          <a href={sub.link} target="_blank" rel="noopener noreferrer nofollow" className="break-all">
            {sub.link}
          </a>
        </p>
      )}
      {sub.files.length > 0 && (
        <div className="mt-3">
          <p className="text-sm font-semibold">{s.reviewFiles}</p>
          <ul className="mt-1 grid gap-1 text-sm">
            {sub.files.map((f) => (
              <li key={f.id} className="flex items-center gap-2">
                <Icon name="file" path="M6 3.5h8l4 4v13H6zM14 3.5v4h4M9 13h6M9 16.5h6" size={16} className="text-green-700" />
                <a href={f.url} target="_blank" rel="noopener noreferrer">
                  {f.name}
                </a>
                <span className="text-sage-600">{fileSize(f.bytes)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-5 grid gap-3 border-t border-forest-100/70 pt-4 md:grid-cols-[1fr_12rem]">
        <TextArea label={s.reviewFeedback} hint={s.reviewFeedbackHint} name="feedback" rows={4} value={feedback} onChange={(e) => setFeedback(e.target.value)} error={fields.feedback} />
        <Input label={s.reviewGrade} name="grade" type="number" min={0} max={100} inputMode="numeric" value={grade} onChange={(e) => setGrade(e.target.value)} error={fields.grade} />
      </div>
      {error && (
        <div className="mt-2">
          <Alert tone="error">{error === '__offline' ? t.common.errorOffline : error}</Alert>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button busy={busy} onClick={() => void send('approved')}>
          {s.reviewApprove}
        </Button>
        <Button variant="secondary" busy={busy} onClick={() => void send('needs_changes')}>
          {s.reviewChanges}
        </Button>
      </div>
    </Card>
  );
}

/**
 * Assignments to review: for one course, or (without courseId) the grading queue across every course one manages.
 * The API keeps instructors to their own courses and leaves out learners' emails for them.
 */
export function Submissions({ courseId, title, intro }: { courseId?: string; title?: string; intro?: string }) {
  const [filter, setFilter] = useState('submitted');
  const q = new URLSearchParams({ ...(courseId ? { courseId } : {}), ...(filter === 'all' ? {} : { status: filter }) });
  const { data, error, reload } = useApi<StaffSubmission[]>(`/admin/learn/submissions?${q}`);
  const [open, setOpen] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const current = data?.find((x) => x.id === open) ?? null;
  return (
    <Section
      title={title ?? s.submissions}
      className={courseId ? 'mt-10' : ''}
      action={<Select label={s.reviewFilter} name="filter" value={filter} onChange={(e) => setFilter(e.target.value)} options={Object.entries(s.reviewFilterOpts).map(([value, label]) => ({ value, label }))} />}
    >
      <p className="mb-4 max-w-3xl text-sm text-sage-700">{intro ?? s.submissionsIntro}</p>
      {done && (
        <div className="mb-3">
          <Alert tone="success">{s.reviewDone}</Alert>
        </div>
      )}
      {current && current.status === 'submitted' && (
        <Review
          key={current.id}
          sub={current}
          onDone={async () => {
            setOpen(null);
            setDone(true);
            await reload();
          }}
        />
      )}
      {!data ? (
        <Loading error={error} />
      ) : (
        <Table
          rows={data}
          rowKey={(r) => r.id}
          label={s.submissions}
          empty={s.submissionsNone}
          columns={[
            { label: s.cols.learner, render: (r) => <><strong>{r.learner.name}</strong>{r.learner.email && <span className="block text-xs text-sage-600">{r.learner.email}</span>}</> },
            { label: s.cols.lesson, render: (r) => <>{r.lesson.title}{!courseId && <span className="block text-xs font-semibold text-forest-700">{r.course.title}</span>}<span className="block text-xs text-sage-600">{s.reviewVersion(r.version)}</span></> },
            { label: s.cols.sent, render: (r) => <>{dateTime(r.submittedAt)}{r.late && <> <Badge tone="terracotta">{s.reviewLate}</Badge></>}</> },
            { label: s.cols.status, render: (r) => <Badge tone={r.status === 'approved' ? 'green' : r.status === 'needs_changes' ? 'terracotta' : 'neutral'}>{s.reviewStatus[r.status] ?? r.status}</Badge> },
            {
              label: t.admin.common.actions,
              render: (r) =>
                r.status === 'submitted' ? (
                  <button type="button" className="font-semibold text-green-600 underline" onClick={() => { setOpen(r.id); setDone(false); }}>
                    {s.review}
                  </button>
                ) : r.grade != null ? (
                  `${r.grade}/100`
                ) : (
                  ''
                ),
            },
          ]}
        />
      )}
    </Section>
  );
}
