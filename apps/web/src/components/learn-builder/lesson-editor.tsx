'use client';
import { useEffect, useId, useState } from 'react';
import { youtubeId } from '@agi/shared/dist/utils';
import { call, useSubmit } from '@/lib/client-api';
import { builder as b } from '@/i18n/en/learn-builder';
import { t } from '@/i18n';
import { Icon } from '@/components/icons';
import { Alert, Button, Check, Input, Select, TextArea, cx } from '@/components/ui';
import { KindIcon } from '@/components/learn/learn-ui';
import { ActionButton, UploadButton, fromKigaliInput, toKigaliInput } from '@/components/admin/kit';
import { fileSize } from '@/lib/format';
import { RichText } from './rich-text';
import { QuestionList } from './questions';
import { RubricEditor } from './rubric';
import { lessonBody, type BCourse, type BLesson } from './types';

const KINDS = ['text', 'video', 'quiz', 'assignment'] as const;
const num = (v: string) => (v.trim() === '' ? null : Number(v));

/** Plays a pasted YouTube video only when asked, so opening a lesson never spends data on it. */
function VideoPreview({ id }: { id: string }) {
  const [on, setOn] = useState(false);
  if (!on)
    return (
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={() => setOn(true)}>
          <Icon name="play" size={16} />
          {b.youtubePreview}
        </Button>
        <span className="text-xs text-sage-600">{b.youtubePreviewNote}</span>
      </div>
    );
  return (
    <div className="mt-2 aspect-video overflow-hidden rounded-2xl bg-forest-900">
      <iframe title={b.youtubeFrame} src={`https://www.youtube-nocookie.com/embed/${id}?rel=0`} className="size-full" allow="encrypted-media; picture-in-picture" allowFullScreen loading="lazy" />
    </div>
  );
}

/** Edits one lesson. The fields follow its type: reading, video, quiz or assignment. */
export function LessonEditor({ course, lesson, onClose, reload }: { course: BCourse; lesson: BLesson; onClose: () => void; reload: () => Promise<unknown> }) {
  const id = useId();
  const [l, setL] = useState<BLesson>(lesson);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [showOther, setShowOther] = useState(!!lesson.videoUrl);
  const { busy, error, fields, run } = useSubmit();
  const set = (patch: Partial<BLesson>) => {
    setL((x) => ({ ...x, ...patch }));
    setDirty(true);
    setSaved(false);
  };

  // Warn before leaving the page with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const ytId = youtubeId(l.youtubeUrl);
  const rubricTotal = l.rubric.reduce((n, c) => n + (Number(c.points) || 0), 0);
  const save = () =>
    run(async () => {
      await call('PUT', `/admin/course-lessons/${l.id}`, lessonBody(l));
      setDirty(false);
      setSaved(true);
      await reload();
    });

  return (
    <section aria-labelledby={`${id}-h`} className="rounded-3xl border border-forest-100/80 bg-white p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide text-sage-600">{b.editing}</p>
          <h2 id={`${id}-h`} className="mt-1 flex items-center gap-2 text-xl font-bold text-forest-900">
            <KindIcon kind={l.kind} size={20} className="shrink-0 text-green-700" />
            <span className="min-w-0 truncate">{l.title || b.newLesson}</span>
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {dirty && <span className="rounded-full bg-terracotta-100 px-3 py-1 text-xs font-bold text-forest-900">{b.unsaved}</span>}
          <Button variant="ghost" onClick={onClose}>
            {b.close}
          </Button>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        {error && <Alert tone="error">{error}</Alert>}
        {saved && <Alert tone="success">{b.savedLesson}</Alert>}

        <Input id={`${id}-title`} name="title" label={b.lessonTitle} value={l.title} required minLength={2} maxLength={200} onChange={(e) => set({ title: e.target.value })} error={fields.title} />

        <fieldset className="mb-4">
          <legend className="mb-1 text-sm font-semibold">{b.kind}</legend>
          <div className="grid grid-cols-2 gap-2 2xl:grid-cols-4">
            {KINDS.map((k) => (
              <label key={k} className={cx('flex cursor-pointer gap-2 rounded-2xl border p-3', l.kind === k ? 'border-forest-500 bg-paper ring-2 ring-forest-500/20' : 'border-forest-100 hover:border-forest-300')}>
                <input type="radio" name={`${id}-kind`} value={k} checked={l.kind === k} onChange={() => set({ kind: k, ...(k === 'assignment' && !l.submissionTypes.length ? { submissionTypes: ['text'] } : {}) })} className="mt-1 size-4 shrink-0 accent-forest-500" />
                <span>
                  <span className="flex items-center gap-1.5 text-sm font-bold text-forest-900">
                    <KindIcon kind={k} size={14} />
                    {b.kinds[k]}
                  </span>
                  <span className="mt-0.5 block text-xs text-sage-600">{b.kindHints[k]}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-x-4 sm:grid-cols-2">
          <Select id={`${id}-mod`} name="moduleId" label={b.module} value={l.moduleId ?? ''} onChange={(e) => set({ moduleId: e.target.value || null })} options={[...course.modules.map((m) => ({ value: m.id, label: m.title })), { value: '', label: b.noModule }]} />
          <Input id={`${id}-min`} name="minutes" type="number" inputMode="numeric" min={1} max={120} label={b.minutesLabel} value={String(l.minutes)} onChange={(e) => set({ minutes: Number(e.target.value) || 1 })} error={fields.minutes} />
        </div>
        <Check id={`${id}-req`} name="required" label={b.required} hint={b.requiredHint} checked={l.required} onChange={(e) => set({ required: e.target.checked })} />

        {l.kind === 'text' && (
          <RichText
            label={b.body}
            value={l.body}
            onChange={(body) => set({ body })}
            onYoutube={(url) => {
              set({ kind: 'video', youtubeUrl: url });
              setTimeout(() => document.getElementById(`${id}-yt`)?.focus(), 0);
            }}
            minRows={12}
          />
        )}

        {l.kind === 'video' && (
          <div className="rounded-2xl bg-paper/60 p-4">
            <Input id={`${id}-yt`} name="youtubeUrl" label={b.youtube} hint={b.youtubeHint} inputMode="url" value={l.youtubeUrl ?? ''} onChange={(e) => set({ youtubeUrl: e.target.value })} error={fields.youtubeUrl || (l.youtubeUrl && !ytId ? b.youtubeBad : undefined)} />
            {ytId && (
              <div className="-mt-2 mb-4">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-green-800">
                  <Icon name="check" size={16} />
                  {b.youtubeOk(ytId)}
                </p>
                <VideoPreview key={ytId} id={ytId} />
              </div>
            )}
            <RichText label={b.summary} hint={b.summaryHint} value={l.videoSummary} onChange={(videoSummary) => set({ videoSummary })} max={20_000} minRows={5} />
            <TextArea id={`${id}-kp`} name="keyPoints" label={b.keyPoints} rows={4} value={l.keyPoints.join('\n')} onChange={(e) => set({ keyPoints: e.target.value.split('\n') })} onBlur={() => set({ keyPoints: l.keyPoints.map((x) => x.trim()).filter(Boolean) })} error={fields.keyPoints} />
            <button type="button" aria-expanded={showOther} onClick={() => setShowOther((v) => !v)} className="mb-2 flex min-h-10 items-center gap-1 text-sm font-bold text-green-700">
              <Icon name="chevron" size={14} className={showOther ? 'rotate-90' : ''} />
              {b.otherVideo}
            </button>
            {showOther && (
              <div className="grid gap-x-4 sm:grid-cols-[1fr_9rem]">
                <Input id={`${id}-vu`} name="videoUrl" type="url" label={b.otherVideoUrl} value={l.videoUrl ?? ''} onChange={(e) => set({ videoUrl: e.target.value })} error={fields.videoUrl} />
                <Input id={`${id}-vm`} name="videoMb" type="number" min={1} label={b.otherVideoMb} value={l.videoMb == null ? '' : String(l.videoMb)} onChange={(e) => set({ videoMb: num(e.target.value) })} />
              </div>
            )}
          </div>
        )}

        {l.kind === 'quiz' && (
          <>
            <fieldset className="min-w-0 rounded-2xl bg-paper/60 p-4">
              <legend className="float-left mb-3 w-full text-sm font-bold">{b.quizSettings}</legend>
              <div className="clear-left grid grid-cols-1 gap-x-4 sm:grid-cols-3">
                <Input id={`${id}-pm`} name="passMark" type="number" inputMode="numeric" min={1} max={100} label={b.passMark} hint={b.passMarkHint(course.passMark)} value={l.passMark == null ? '' : String(l.passMark)} onChange={(e) => set({ passMark: num(e.target.value) })} error={fields.passMark} />
                <Input id={`${id}-at`} name="maxAttempts" type="number" inputMode="numeric" min={1} max={20} label={b.attempts} hint={b.attemptsHint} value={l.maxAttempts == null ? '' : String(l.maxAttempts)} onChange={(e) => set({ maxAttempts: num(e.target.value) })} error={fields.maxAttempts} />
                <Input id={`${id}-tl`} name="timeLimitMinutes" type="number" inputMode="numeric" min={1} max={240} label={b.timeLimit} hint={b.timeLimitHint} value={l.timeLimitMinutes == null ? '' : String(l.timeLimitMinutes)} onChange={(e) => set({ timeLimitMinutes: num(e.target.value) })} error={fields.timeLimitMinutes} />
              </div>
            </fieldset>
            <div className="mt-4">
              <RichText label={b.intro} value={l.body} onChange={(body) => set({ body })} minRows={3} />
            </div>
          </>
        )}

        {l.kind === 'assignment' && (
          <>
            <RichText label={b.instructions} value={l.body} onChange={(body) => set({ body })} minRows={6} />
            <fieldset className="min-w-0 rounded-2xl bg-paper/60 p-4">
              <legend className="float-left mb-2 w-full text-sm font-bold">{b.assignmentSettings}</legend>
              <div className="clear-left grid grid-cols-1 gap-1">
                {(['text', 'file', 'link'] as const).map((k) => (
                  <label key={k} className="flex min-h-10 min-w-0 items-center gap-2 text-sm">
                    <input type="checkbox" className="size-5 shrink-0 accent-forest-500" checked={l.submissionTypes.includes(k)} onChange={(e) => set({ submissionTypes: e.target.checked ? [...l.submissionTypes, k] : l.submissionTypes.filter((x) => x !== k) })} />
                    {b.submissionTypes[k]}
                  </label>
                ))}
              </div>
              <div className="mt-3 max-w-sm">
                <Input id={`${id}-due`} name="dueAt" type="datetime-local" label={b.dueAt} hint={b.dueAtHint} value={toKigaliInput(l.dueAt)} onChange={(e) => set({ dueAt: fromKigaliInput(e.target.value) })} error={fields.dueAt} />
              </div>
            </fieldset>
            <fieldset className="mt-4 min-w-0 rounded-2xl bg-paper/60 p-4">
              <legend className="float-left mb-3 w-full text-sm font-bold">{b.markingSettings}</legend>
              <div className="clear-left grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                <Input id={`${id}-mp`} name="maxPoints" type="number" inputMode="numeric" min={1} max={1000} label={b.maxPoints} hint={b.maxPointsHint} disabled={l.rubric.length > 0} value={l.rubric.length ? String(rubricTotal) : l.maxPoints == null ? '' : String(l.maxPoints)} onChange={(e) => set({ maxPoints: num(e.target.value) })} error={fields.maxPoints} />
                <Input id={`${id}-apm`} name="passMark" type="number" inputMode="numeric" min={1} max={100} label={b.passMark} hint={b.assignmentPassHint(course.passMark)} value={l.passMark == null ? '' : String(l.passMark)} onChange={(e) => set({ passMark: num(e.target.value) })} error={fields.passMark} />
              </div>
              <label className="flex min-h-10 min-w-0 items-start gap-2 text-sm">
                <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-forest-500" checked={l.allowResubmit} onChange={(e) => set({ allowResubmit: e.target.checked })} />
                <span className="min-w-0">
                  <span className="font-semibold">{b.allowResubmit}</span>
                  <span className="block text-sage-600">{b.allowResubmitHint}</span>
                </span>
              </label>
              <RubricEditor value={l.rubric} onChange={(rubric) => set({ rubric })} error={fields.rubric} />
            </fieldset>
          </>
        )}

        <div className="sticky bottom-0 -mx-4 mt-5 flex flex-wrap items-center gap-2 border-t border-forest-100 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
          <Button type="submit" busy={busy}>
            {b.save}
          </Button>
          {dirty && <span className="text-sm font-semibold text-terracotta-800">{b.unsaved}</span>}
        </div>
      </form>

      {l.kind === 'quiz' && (
        <section className="mt-6 border-t border-forest-100 pt-5" aria-labelledby={`${id}-qs`}>
          <h3 id={`${id}-qs`} className="mb-3 text-lg font-bold">
            {b.questions}
          </h3>
          <QuestionList courseId={course.id} lessonId={l.id} questions={course.questions} reload={reload} />
        </section>
      )}

      <section className="mt-6 border-t border-forest-100 pt-5" aria-labelledby={`${id}-notes`}>
        <h3 id={`${id}-notes`} className="text-base font-bold">
          {b.notes}
        </h3>
        <p className="mb-3 mt-1 text-sm text-sage-700">{lesson.notesBytes ? t.learn.admin.f.notesHas(fileSize(lesson.notesBytes)) : t.learn.admin.f.notesHint}</p>
        <div className="flex flex-wrap items-start gap-3">
          <UploadButton path={`/admin/course-lessons/${l.id}/notes`} label={lesson.notesBytes ? t.learn.admin.f.notesReplace : t.learn.admin.f.notesUpload} accept="application/pdf" onDone={() => void reload()} />
          {lesson.notesBytes != null && <ActionButton label={t.learn.admin.f.notesRemove} onClick={async () => { await call('DELETE', `/admin/course-lessons/${l.id}/notes`); await reload(); }} />}
        </div>
      </section>

      <section className="mt-6 border-t border-forest-100 pt-5">
        {!confirm ? (
          <Button variant="ghost" className="text-red-700" onClick={() => setConfirm(true)}>
            {b.remove}
          </Button>
        ) : (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4" role="alertdialog" aria-labelledby={`${id}-rm`}>
            <p id={`${id}-rm`} className="font-semibold text-red-800">
              {b.removeConfirm}
            </p>
            <div className="mt-3 flex gap-2">
              <ActionButton
                variant="danger"
                label={b.removeYes}
                onClick={async () => {
                  await call('DELETE', `/admin/course-lessons/${l.id}`);
                  onClose();
                  await reload();
                }}
              />
              <Button variant="ghost" onClick={() => setConfirm(false)}>
                {t.common.cancel}
              </Button>
            </div>
          </div>
        )}
      </section>
    </section>
  );
}
