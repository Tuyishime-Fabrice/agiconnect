'use client';
import { lazy, Suspense, use, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { t } from '@/i18n';
import { call, useApi } from '@/lib/client-api';
import { ActionButton, AdminHeader, Loading, SpecForm, Table, UploadButton, type Column, type FieldSpec } from '@/components/admin/kit';
import { courseFields, lessonFields, moduleFields, questionFields } from '@/components/admin/course-specs';
import { Alert, Badge, Button, Card, Section, btn } from '@/components/ui';
import { Icon } from '@/components/icons';
import { dateTime, fileSize } from '@/lib/format';
import type { Pillar } from '@/lib/types';
import { learnUrl } from '@/lib/learn-urls';
import { learnAdmin } from '@/i18n/en/learn-admin';

const s = t.learn.admin;
// Only courses with assignments show the review panel, so its code loads only then.
const Submissions = lazy(() => import('@/components/admin/submissions').then((m) => ({ default: m.Submissions })));
type Lesson = { id: string; order: number; title: string; body: string; minutes: number; videoUrl: string | null; videoMb: number | null; notesBytes: number | null; moduleId: string | null; kind: string; required: boolean; youtubeId: string | null; youtubeUrl: string; videoStatus: string | null };
type Module = { id: string; order: number; title: string };
type Question = { id: string; order: number; prompt: string; options: string[]; correctAnswer: number; explanation: string; lessonId: string | null };
type Course = Record<string, unknown> & { id: string; slug: string; title: string; status: string; isDemo: boolean; lessons: Lesson[]; modules: Module[]; questions: Question[] };
type Learner = { id: string; name: string; email: string; startedAt: string; lessonsDone: number; lessonsTotal: number; attempts: number; bestScore: number | null; passedAt: string | null; certificateCode: string | null };

/** A list of child rows (lessons or questions) with add, edit and delete, kept on the course page. */
function Rows<T extends { id: string }>({ title, intro, rows, fields, columns, initial, createPath, updatePath, onChange, extra }: { title: string; intro: string; rows: T[]; fields: FieldSpec[]; columns: Column<T>[]; initial: Record<string, unknown>; createPath: string; updatePath: (r: T) => string; onChange: () => Promise<unknown> | void; extra?: (row: T) => ReactNode }) {
  const [editing, setEditing] = useState<T | 'new' | null>(null);
  // The row as last loaded, so extras (such as notes) show changes made while the form is open.
  const current = editing && editing !== 'new' ? (rows.find((r) => r.id === editing.id) ?? editing) : null;
  const [note, setNote] = useState<string | null>(null);
  return (
    <Section title={title} className="mt-10" action={!editing && <Button variant="secondary" onClick={() => { setEditing('new'); setNote(null); }}>{t.admin.common.new}</Button>}>
      <p className="mb-4 max-w-3xl text-sm text-sage-700">{intro}</p>
      {note && (
        <div className="mb-3">
          <Alert tone="success">{note}</Alert>
        </div>
      )}
      {editing && (
        <Card className="mb-4">
          <SpecForm
            key={editing === 'new' ? 'new' : editing.id}
            fields={fields}
            initial={editing === 'new' ? { ...initial, order: rows.length + 1 } : (editing as unknown as Record<string, unknown>)}
            submitLabel={editing === 'new' ? t.admin.common.create : t.common.save}
            onCancel={() => setEditing(null)}
            onSubmit={async (body) => {
              if (editing === 'new') await call('POST', createPath, body);
              else await call('PUT', updatePath(editing), body);
              setEditing(null);
              setNote(t.admin.common.saved);
              await onChange();
            }}
          />
          {current && extra && <div className="mt-4 border-t border-forest-100/70 pt-4">{extra(current)}</div>}
          {editing !== 'new' && (
            <div className="mt-4 border-t border-forest-100/70 pt-4">
              <ActionButton
                label={s.remove}
                variant="danger"
                onClick={async () => {
                  await call('DELETE', updatePath(editing));
                  setEditing(null);
                  setNote(s.removed);
                  await onChange();
                }}
              />
            </div>
          )}
        </Card>
      )}
      <Table
        rows={rows}
        rowKey={(r) => r.id}
        label={title}
        columns={[
          ...columns,
          {
            label: t.admin.common.actions,
            render: (r) => (
              <button type="button" className="font-semibold text-green-600 underline" onClick={() => { setEditing(r); setNote(null); }}>
                {t.admin.common.edit}
              </button>
            ),
          },
        ]}
      />
    </Section>
  );
}

export default function AdminCourse({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const created = useSearchParams().get('created') === '1';
  const { data: c, error, reload } = useApi<Course>(`/admin/courses/${id}`);
  const learners = useApi<Learner[]>(`/admin/courses/${id}/learners`);
  const pillars = useApi<Pillar[]>('/pillars').data ?? [];
  const [saved, setSaved] = useState(false);
  if (!c) return <Loading error={error} />;
  return (
    <>
      <Link href="/admin/courses" className="mb-4 inline-flex items-center gap-1 text-sm font-bold no-underline">
        <Icon name="chevron" size={16} className="rotate-180" />
        {s.back}
      </Link>
      <AdminHeader
        title={c.title}
        actions={
          <Link href={learnUrl(`/courses/${c.slug}`)} className={btn('secondary')} target="_blank" rel="noopener">
            {s.preview}
            <span className="sr-only"> {t.learn.lesson.newTab}</span>
          </Link>
        }
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <Badge tone={c.status === 'published' ? 'green' : 'neutral'}>{s.f.statuses[c.status] ?? c.status}</Badge>
        <Badge>{t.learn.courses.lessons(c.lessons.length)}</Badge>
        {c.isDemo && <Badge tone="terracotta">{s.demo}</Badge>}
      </div>
      {created && !saved && (
        <div className="mb-4">
          <Alert tone="success">{s.created}</Alert>
        </div>
      )}
      {saved && (
        <div className="mb-4">
          <Alert tone="success">{t.admin.common.saved}</Alert>
        </div>
      )}

      <Section title={s.details}>
        <Card>
          <SpecForm
            key={String(c.updatedAt ?? '')}
            fields={courseFields(pillars)}
            initial={c}
            onSubmit={async (b) => {
              await call('PUT', `/admin/courses/${id}`, b);
              setSaved(true);
              await reload();
            }}
          />
        </Card>
      </Section>

      <Rows<Module>
        title={s.modules}
        intro={s.modulesIntro}
        rows={c.modules}
        fields={moduleFields}
        initial={{}}
        createPath={`/admin/courses/${id}/modules`}
        updatePath={(r) => `/admin/course-modules/${r.id}`}
        onChange={reload}
        columns={[
          { label: s.cols.order, render: (r) => r.order },
          { label: t.admin.f.title, render: (r) => <strong>{r.title}</strong> },
          { label: s.cols.lessons, render: (r) => c.lessons.filter((l) => l.moduleId === r.id).length },
        ]}
      />

      <Rows<Lesson>
        title={s.lessons}
        intro={s.lessonsIntro}
        rows={c.lessons}
        fields={lessonFields(c.modules)}
        initial={{ minutes: 5, body: '', kind: 'text', required: true, moduleId: c.modules[0]?.id ?? '', videoSummary: '', keyPoints: [], submissionTypes: [] }}
        createPath={`/admin/courses/${id}/lessons`}
        updatePath={(r) => `/admin/course-lessons/${r.id}`}
        onChange={reload}
        columns={[
          { label: s.cols.module, render: (r) => c.modules.find((m) => m.id === r.moduleId)?.title ?? '' },
          { label: s.cols.order, render: (r) => r.order },
          { label: t.admin.f.title, render: (r) => <><strong>{r.title}</strong>{!r.required && <span className="block text-xs text-sage-600">{s.f.required}: {t.common.off}</span>}</> },
          { label: s.cols.kind, render: (r) => s.f.kinds[r.kind] ?? r.kind },
          { label: s.cols.minutes, render: (r) => r.minutes },
          { label: s.cols.video, render: (r) => (r.youtubeId ? <>YouTube{r.videoStatus === 'unavailable' && <Badge tone="terracotta">{s.videoStatus.unavailable}</Badge>}</> : r.videoUrl ? `${r.videoMb ?? '?'} MB` : '') },
          { label: s.cols.notes, render: (r) => (r.notesBytes ? fileSize(r.notesBytes) : '') },
        ]}
        extra={(r) => (
          <div>
            <p className="mb-1 text-sm font-semibold text-forest-900">{r.notesBytes ? s.f.notesHas(fileSize(r.notesBytes)) : s.f.notesNone}</p>
            <p className="mb-3 text-sm text-sage-700">{s.f.notesHint}</p>
            <div className="flex flex-wrap items-start gap-3">
              <UploadButton path={`/admin/course-lessons/${r.id}/notes`} label={r.notesBytes ? s.f.notesReplace : s.f.notesUpload} accept="application/pdf" onDone={() => void reload()} />
              {r.notesBytes != null && <ActionButton label={s.f.notesRemove} onClick={async () => { await call('DELETE', `/admin/course-lessons/${r.id}/notes`); await reload(); }} />}
            </div>
          </div>
        )}
      />

      <Rows<Question>
        title={s.questions}
        intro={s.questionsIntro}
        rows={c.questions}
        fields={questionFields(c.lessons.filter((l) => l.kind === 'quiz'))}
        initial={{ options: [], explanation: '', lessonId: '' }}
        createPath={`/admin/courses/${id}/questions`}
        updatePath={(r) => `/admin/course-questions/${r.id}`}
        onChange={reload}
        columns={[
          { label: s.cols.quiz, render: (r) => (r.lessonId ? (c.lessons.find((l) => l.id === r.lessonId)?.title ?? '') : learnAdmin.f.finalQuiz) },
          { label: s.cols.order, render: (r) => r.order },
          { label: s.cols.prompt, render: (r) => <strong>{r.prompt}</strong> },
          { label: s.cols.answers, render: (r) => r.options.length },
        ]}
      />

      {c.lessons.some((l) => l.kind === 'assignment') && (
        <Suspense fallback={null}>
          <Submissions courseId={id} />
        </Suspense>
      )}

      <Section title={s.learners} className="mt-10" action={<a className={btn('secondary')} href={`/api/admin/courses/${id}/learners.csv`}>{s.exportCsv}</a>}>
        {!learners.data ? (
          <Loading error={learners.error} />
        ) : (
          <Table
            rows={learners.data}
            rowKey={(r) => r.id}
            label={s.learners}
            empty={s.learnersNone}
            columns={[
              { label: s.cols.name, render: (r) => <><strong>{r.name || r.email}</strong><br /><span className="text-xs text-sage-600">{r.email}</span></> },
              { label: s.cols.started, render: (r) => dateTime(r.startedAt) },
              { label: s.cols.progress, render: (r) => `${r.lessonsDone} / ${r.lessonsTotal}` },
              { label: s.cols.attempts, render: (r) => r.attempts },
              { label: s.cols.best, render: (r) => (r.bestScore == null ? '' : `${r.bestScore}%`) },
              { label: s.cols.passedOn, render: (r) => (r.passedAt ? dateTime(r.passedAt) : '') },
              { label: s.cols.certificate, render: (r) => (r.certificateCode ? <Link href={`/verify/${r.certificateCode}`}>{r.certificateCode}</Link> : '') },
            ]}
          />
        )}
      </Section>
    </>
  );
}
