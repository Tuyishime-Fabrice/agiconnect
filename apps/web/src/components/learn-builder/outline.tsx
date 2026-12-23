'use client';
import { useEffect, useId, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { call, useSubmit } from '@/lib/client-api';
import { builder as b } from '@/i18n/en/learn-builder';
import { Icon } from '@/components/icons';
import { Alert, Button, cx } from '@/components/ui';
import { KindIcon } from '@/components/learn/learn-ui';
import type { BCourse, BLesson } from './types';

type Group = { id: string | null; title: string; lessons: BLesson[] };
type Drag = { kind: 'lesson' | 'module'; id: string };
type Target = { kind: 'lesson'; g: number; index: number } | { kind: 'module'; index: number };

const GRIP = 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01';
const KINDS = ['text', 'video', 'quiz', 'assignment'] as const;

function groupsOf(c: BCourse): Group[] {
  const g: Group[] = c.modules.map((m) => ({ id: m.id, title: m.title, lessons: c.lessons.filter((l) => l.moduleId === m.id) }));
  const loose = c.lessons.filter((l) => !l.moduleId || !c.modules.some((m) => m.id === l.moduleId));
  if (loose.length || !g.length) g.push({ id: null, title: b.noModule, lessons: loose });
  return g;
}

/** Inline form to add a lesson: a title and its type. */
function AddLesson({ courseId, group, onAdded, onCancel }: { courseId: string; group: Group; onAdded: (id: string) => Promise<void>; onCancel: () => void }) {
  const id = useId();
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<string>('text');
  const { busy, error, fields, run } = useSubmit();
  return (
    <form
      className="mt-2 rounded-2xl border border-dashed border-forest-200 bg-paper/50 p-3"
      onSubmit={(e) => {
        e.preventDefault();
        void run(async () => {
          const l = await call<{ id: string }>('POST', `/admin/courses/${courseId}/lessons`, { title, kind, moduleId: group.id, order: group.lessons.length, required: true, submissionTypes: kind === 'assignment' ? ['text'] : [] });
          await onAdded(l.id);
        });
      }}
    >
      {error && <Alert tone="error">{error}</Alert>}
      <label htmlFor={`${id}-t`} className="mb-1 block text-sm font-semibold">
        {b.lessonTitle}
      </label>
      <input id={`${id}-t`} autoFocus value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} maxLength={200} aria-invalid={!!fields.title || undefined} className="block min-h-11 w-full rounded-xl border border-forest-200 bg-white px-3" />
      {fields.title && <p className="mt-1 text-sm font-semibold text-red-700">{fields.title}</p>}
      <fieldset className="mt-3">
        <legend className="mb-1 text-sm font-semibold">{b.kind}</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {KINDS.map((k) => (
            <label key={k} className={cx('flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 text-sm font-semibold', kind === k ? 'border-forest-500 bg-white text-forest-900 ring-2 ring-forest-500/20' : 'border-forest-100 bg-white text-sage-700')}>
              <input type="radio" name={`${id}-kind`} value={k} checked={kind === k} onChange={() => setKind(k)} className="sr-only" />
              <KindIcon kind={k} size={16} />
              {b.kinds[k]}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-3 flex gap-2">
        <Button type="submit" busy={busy}>
          {b.addLesson}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {b.close}
        </Button>
      </div>
    </form>
  );
}

/**
 * The course outline: modules and their lessons, in order. Lessons and modules move by dragging their handle (mouse or
 * touch) or, with the handle focused, by the arrow keys. Each move saves the whole order at once.
 */
export function OutlineBuilder({ course, selected, onSelect, onCourse, reload }: { course: BCourse; selected: string | null; onSelect: (id: string) => void; onCourse: (c: BCourse) => void; reload: () => Promise<unknown> }) {
  const [groups, setGroups] = useState<Group[]>(() => groupsOf(course));
  const [drag, setDrag] = useState<Drag | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const [save, setSave] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [announce, setAnnounce] = useState('');
  const [adding, setAdding] = useState<string | null>(null);
  const [newModule, setNewModule] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; title: string } | null>(null);
  const [moduleErr, setModuleErr] = useState<string | null>(null);
  const focusAfter = useRef<string | null>(null);
  const pending = useRef<Group[] | null>(null);

  // Follow the course as reloaded, except in the middle of a drag.
  useEffect(() => {
    if (!drag) setGroups(groupsOf(course));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course]);
  useEffect(() => {
    if (!focusAfter.current) return;
    document.querySelector<HTMLElement>(`[data-handle="${focusAfter.current}"]`)?.focus();
    focusAfter.current = null;
  });

  async function persist(next: Group[]) {
    pending.current = next;
    setSave('saving');
    try {
      const c = await call<BCourse>('PUT', `/admin/courses/${course.id}/outline`, {
        modules: next.filter((g) => g.id).map((g) => g.id),
        lessons: next.flatMap((g) => g.lessons.map((l) => ({ id: l.id, moduleId: g.id }))),
      });
      if (pending.current === next) {
        setSave('saved');
        onCourse({ ...course, ...c });
      }
    } catch {
      setSave('error');
    }
  }

  function apply(next: Group[], message: string, focusId: string) {
    setGroups(next);
    setAnnounce(message);
    focusAfter.current = focusId;
    void persist(next);
  }

  function moveLessonTo(id: string, g: number, index: number) {
    const from = groups.findIndex((x) => x.lessons.some((l) => l.id === id));
    if (from < 0) return;
    const i = groups[from].lessons.findIndex((l) => l.id === id);
    const lesson = groups[from].lessons[i];
    let at = index;
    if (from === g && i < index) at -= 1;
    if (from === g && i === at) return;
    const next = groups.map((x) => ({ ...x, lessons: x.lessons.filter((l) => l.id !== id) }));
    next[g].lessons.splice(at, 0, { ...lesson, moduleId: next[g].id });
    apply(next, b.moved(lesson.title, at + 1, next[g].title), id);
  }

  function moveModuleTo(id: string, index: number) {
    const mods = groups.filter((x) => x.id);
    const i = mods.findIndex((x) => x.id === id);
    let at = index;
    if (i < at) at -= 1;
    if (i === at || i < 0) return;
    const m = mods.splice(i, 1)[0];
    mods.splice(at, 0, m);
    apply([...mods, ...groups.filter((x) => !x.id)], b.movedModule(m.title, at + 1), id);
  }

  function keyMove(kind: 'lesson' | 'module', id: string, dir: -1 | 1) {
    if (kind === 'module') {
      const mods = groups.filter((x) => x.id);
      const i = mods.findIndex((x) => x.id === id);
      const to = i + dir;
      if (to < 0 || to >= mods.length) return;
      return moveModuleTo(id, dir === 1 ? to + 1 : to);
    }
    const g = groups.findIndex((x) => x.lessons.some((l) => l.id === id));
    const i = groups[g].lessons.findIndex((l) => l.id === id);
    if (dir === -1) {
      if (i > 0) return moveLessonTo(id, g, i - 1);
      if (g > 0) return moveLessonTo(id, g - 1, groups[g - 1].lessons.length);
    } else {
      if (i < groups[g].lessons.length - 1) return moveLessonTo(id, g, i + 2);
      if (g < groups.length - 1) return moveLessonTo(id, g + 1, 0);
    }
  }

  // Pointer dragging: the handle captures the pointer, and the row under it decides where the item would land.
  function onDown(e: RPointerEvent<HTMLButtonElement>, d: Drag) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag(d);
    setTarget(null);
  }
  function onMove(e: RPointerEvent<HTMLButtonElement>) {
    if (!drag) return;
    if (e.clientY < 72) window.scrollBy(0, -14);
    else if (e.clientY > window.innerHeight - 72) window.scrollBy(0, 14);
    const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
    if (!el) return;
    if (drag.kind === 'lesson') {
      // The place is the number of rows in that module whose middle is above the pointer, so gaps between rows,
      // the module heading and the space under the last row all give a sensible answer.
      const box = el.closest<HTMLElement>('[data-group]');
      if (box) {
        const rows = [...box.querySelectorAll<HTMLElement>('[data-lesson-row]')];
        const index = rows.filter((row) => { const r = row.getBoundingClientRect(); return r.top + r.height / 2 < e.clientY; }).length;
        return setTarget({ kind: 'lesson', g: Number(box.dataset.group), index });
      }
    } else {
      const box = el.closest<HTMLElement>('[data-group]');
      if (box && box.dataset.module) {
        const r = box.getBoundingClientRect();
        const g = Number(box.dataset.group);
        return setTarget({ kind: 'module', index: g + (e.clientY > r.top + r.height / 2 ? 1 : 0) });
      }
    }
  }
  function onUp() {
    if (drag && target) {
      if (drag.kind === 'lesson' && target.kind === 'lesson') moveLessonTo(drag.id, target.g, target.index);
      if (drag.kind === 'module' && target.kind === 'module') moveModuleTo(drag.id, target.index);
    }
    setDrag(null);
    setTarget(null);
  }

  const handle = (kind: 'lesson' | 'module', id: string, title: string) => (
    <button
      type="button"
      data-handle={id}
      aria-label={kind === 'lesson' ? b.handle(title) : b.moduleHandle(title)}
      aria-describedby="outline-help"
      onPointerDown={(e) => onDown(e, { kind, id })}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={() => { setDrag(null); setTarget(null); }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          keyMove(kind, id, e.key === 'ArrowUp' ? -1 : 1);
        }
      }}
      className={cx('grid size-11 shrink-0 cursor-grab touch-none place-items-center rounded-xl text-sage-600 hover:bg-paper hover:text-forest-700 active:cursor-grabbing', drag?.id === id && 'bg-terracotta-100 text-forest-900')}
    >
      <Icon name="grip" path={GRIP} size={20} strokeWidth={3} />
    </button>
  );

  const line = <div aria-hidden="true" className="mx-2 my-1 h-1 rounded-full bg-terracotta-500" />;
  const lineItem = <li aria-hidden="true" className="mx-2 my-1 h-1 rounded-full bg-terracotta-500" />;
  const lessonCount = (l: BLesson) => course.questions.filter((q) => q.lessonId === l.id).length;

  async function addModule() {
    if (!newModule || newModule.trim().length < 2) return;
    setModuleErr(null);
    try {
      await call('POST', `/admin/courses/${course.id}/modules`, { title: newModule.trim(), order: groups.filter((g) => g.id).length });
      setNewModule(null);
      await reload();
    } catch (e) {
      setModuleErr((e as { title?: string }).title ?? String(e));
    }
  }

  return (
    <section aria-labelledby="outline-title">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h2 id="outline-title" className="text-lg font-bold">
          {b.outline}
        </h2>
        <p className="flex items-center gap-2 text-sm" role="status">
          {save === 'saving' && <span className="text-sage-600">{b.saving}</span>}
          {save === 'saved' && (
            <span className="flex items-center gap-1 text-green-700">
              <Icon name="check" size={16} />
              {b.saved}
            </span>
          )}
          {save === 'error' && (
            <>
              <span className="font-semibold text-red-700">{b.saveFailed}</span>
              <button type="button" className="font-bold underline" onClick={() => void persist(groups)}>
                {b.retry}
              </button>
            </>
          )}
        </p>
      </div>
      <p id="outline-help" className="mb-3 text-sm text-sage-700">
        {b.outlineIntro}
      </p>
      <p className="sr-only" aria-live="assertive">
        {announce}
      </p>
      {moduleErr && <Alert tone="error">{moduleErr}</Alert>}
      {!course.lessons.length && !course.modules.length && <p className="mb-3 rounded-2xl bg-terracotta-50 p-4 text-sm text-forest-800">{b.emptyCourse}</p>}

      <ol className="space-y-3" onPointerUp={onUp}>
        {groups.map((g, gi) => (
          <li key={g.id ?? 'none'}>
            {target?.kind === 'module' && target.index === gi && g.id && line}
            <div data-group={gi} data-module={g.id ? '1' : undefined} className={cx('rounded-3xl border bg-white p-2 transition-shadow', drag?.id === g.id ? 'border-terracotta-400 shadow-lg' : 'border-forest-100/80')}>
              <div className="flex items-center gap-1 pr-1">
                {g.id ? handle('module', g.id, g.title) : <span className="size-11 shrink-0" aria-hidden="true" />}
                {renaming?.id === g.id && g.id ? (
                  <form
                    className="flex flex-1 flex-wrap items-center gap-2 py-1"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await call('PUT', `/admin/course-modules/${g.id}`, { title: renaming.title.trim(), order: gi });
                      setRenaming(null);
                      await reload();
                    }}
                  >
                    <label className="sr-only" htmlFor={`rename-${g.id}`}>
                      {b.moduleTitle}
                    </label>
                    <input id={`rename-${g.id}`} autoFocus minLength={2} maxLength={200} value={renaming.title} onChange={(e) => setRenaming({ id: g.id!, title: e.target.value })} className="min-h-10 min-w-0 flex-1 rounded-xl border border-forest-200 px-3 font-semibold" />
                    <Button type="submit" variant="secondary">
                      {b.renameModule}
                    </Button>
                    <Button type="button" variant="ghost" onClick={() => setRenaming(null)}>
                      {b.close}
                    </Button>
                  </form>
                ) : (
                  <>
                    <h3 className="min-w-0 flex-1 truncate py-2 text-[0.9375rem] font-bold text-forest-900">
                      {g.title}
                      <span className="ml-2 text-xs font-semibold text-sage-600">{g.lessons.length}</span>
                    </h3>
                    {g.id && (
                      <button type="button" className="min-h-10 rounded-full px-3 text-sm font-semibold text-green-700 hover:bg-paper" onClick={() => setRenaming({ id: g.id!, title: g.title })}>
                        {b.renameModule}
                        <span className="sr-only">: {g.title}</span>
                      </button>
                    )}
                    {g.id && !g.lessons.length && (
                      <button
                        type="button"
                        className="min-h-10 rounded-full px-3 text-sm font-semibold text-red-700 hover:bg-red-50"
                        onClick={async () => {
                          await call('DELETE', `/admin/course-modules/${g.id}`);
                          await reload();
                        }}
                      >
                        {b.removeModule}
                        <span className="sr-only">: {g.title}</span>
                      </button>
                    )}
                  </>
                )}
              </div>
              <ol className="space-y-1" aria-label={g.title}>
                {g.lessons.map((l, i) => {
                  const warn = (l.kind === 'quiz' && !lessonCount(l) && b.needsQuestions) || (l.kind === 'video' && !l.youtubeId && !l.videoUrl && b.needsVideo) || '';
                  return (
                    <li key={l.id}>
                      {target?.kind === 'lesson' && target.g === gi && target.index === i && line}
                      <div data-lesson-row data-g={gi} data-i={i} className={cx('flex items-center gap-1 rounded-2xl', selected === l.id ? 'bg-terracotta-50 ring-1 ring-terracotta-300' : 'hover:bg-paper/70', drag?.id === l.id && 'opacity-60')}>
                        {handle('lesson', l.id, l.title)}
                        <button type="button" onClick={() => onSelect(l.id)} aria-current={selected === l.id ? 'true' : undefined} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 py-1.5 pr-3 text-left">
                          <KindIcon kind={l.kind} size={16} className="shrink-0 text-green-700" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-semibold text-forest-900">{l.title}</span>
                            <span className="block text-xs text-sage-600">
                              {b.kinds[l.kind]} · {b.minutes(l.minutes)}
                              {l.kind === 'quiz' && lessonCount(l) > 0 && ` · ${b.questionsCount(lessonCount(l))}`}
                              {!l.required && ` · ${b.optional}`}
                            </span>
                            {warn && (
                              <span className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-terracotta-800">
                                <Icon name="alert" size={12} />
                                {warn}
                              </span>
                            )}
                          </span>
                        </button>
                      </div>
                    </li>
                  );
                })}
                {target?.kind === 'lesson' && target.g === gi && target.index === g.lessons.length && lineItem}
              </ol>
              {!g.lessons.length && <p className="px-3 pb-2 pt-1 text-sm text-sage-600">{b.emptyModule}</p>}
              {adding === (g.id ?? 'none') ? (
                <AddLesson
                  courseId={course.id}
                  group={g}
                  onCancel={() => setAdding(null)}
                  onAdded={async (id) => {
                    setAdding(null);
                    await reload();
                    onSelect(id);
                  }}
                />
              ) : (
                <button type="button" onClick={() => setAdding(g.id ?? 'none')} className="mt-1 flex min-h-11 w-full items-center gap-2 rounded-2xl px-3 text-sm font-bold text-green-700 hover:bg-paper">
                  <Icon name="plus" size={16} />
                  {b.addLesson}
                  <span className="sr-only">: {g.title}</span>
                </button>
              )}
            </div>
          </li>
        ))}
        {target?.kind === 'module' && target.index === groups.filter((g) => g.id).length && lineItem}
      </ol>

      {newModule === null ? (
        <Button variant="secondary" className="mt-3" onClick={() => setNewModule('')}>
          <Icon name="plus" size={16} />
          {b.addModule}
        </Button>
      ) : (
        <form
          className="mt-3 flex flex-wrap items-end gap-2 rounded-2xl border border-dashed border-forest-200 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            void addModule();
          }}
        >
          <label className="min-w-0 flex-1 text-sm font-semibold">
            {b.moduleTitle}
            <input autoFocus minLength={2} maxLength={200} required value={newModule} onChange={(e) => setNewModule(e.target.value)} className="mt-1 block min-h-11 w-full rounded-xl border border-forest-200 px-3 font-normal" />
          </label>
          <Button type="submit">{b.addModule}</Button>
          <Button type="button" variant="ghost" onClick={() => setNewModule(null)}>
            {b.close}
          </Button>
        </form>
      )}
    </section>
  );
}
