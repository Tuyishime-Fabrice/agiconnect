'use client';
import { useId } from 'react';
import { builder as b } from '@/i18n/en/learn-builder';
import { Icon } from '@/components/icons';
import type { BRubric } from './types';

const MAX = 6;

/** The rubric of an assignment: up to 6 criteria, each with what is assessed, an optional description and its points. */
export function RubricEditor({
  value,
  onChange,
  error,
}: {
  value: BRubric[];
  onChange: (v: BRubric[]) => void;
  error?: string;
}) {
  const id = useId();
  const set = (i: number, patch: Partial<BRubric>) =>
    onChange(value.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  const total = value.reduce((n, c) => n + (Number(c.points) || 0), 0);
  return (
    <fieldset className="mt-4 min-w-0">
      <legend className="float-left w-full text-sm font-bold">{b.rubric}</legend>
      <p className="clear-left mb-2 text-sm text-sage-600">{value.length ? b.rubricHint : b.rubricNone}</p>
      <ol className="space-y-2">
        {value.map((c, i) => (
          <li key={i} className="rounded-xl border border-forest-100 bg-white p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wide text-sage-600">{b.criterion(i + 1)}</p>
              <button
                type="button"
                aria-label={b.removeCriterion(i + 1)}
                onClick={() => onChange(value.filter((_, j) => j !== i))}
                className="grid size-10 shrink-0 place-items-center rounded-lg text-sage-600 hover:bg-red-50 hover:text-red-700"
              >
                <Icon name="x" size={16} />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-x-3 gap-y-2 sm:grid-cols-[minmax(0,1fr)_6rem]">
              <div className="min-w-0">
                <label htmlFor={`${id}-t${i}`} className="mb-1 block text-sm font-semibold">
                  {b.criterionTitle}
                </label>
                <input
                  id={`${id}-t${i}`}
                  value={c.title}
                  required
                  minLength={2}
                  maxLength={120}
                  onChange={(e) => set(i, { title: e.target.value })}
                  className="min-h-11 w-full rounded-xl border border-forest-200 px-3"
                />
              </div>
              <div>
                <label htmlFor={`${id}-p${i}`} className="mb-1 block text-sm font-semibold">
                  {b.criterionPoints}
                </label>
                <input
                  id={`${id}-p${i}`}
                  type="number"
                  inputMode="numeric"
                  required
                  min={1}
                  max={100}
                  value={c.points || ''}
                  onChange={(e) => set(i, { points: Number(e.target.value) })}
                  className="min-h-11 w-full rounded-xl border border-forest-200 px-3"
                />
              </div>
              <div className="min-w-0 sm:col-span-2">
                <label htmlFor={`${id}-d${i}`} className="mb-1 block text-sm font-semibold">
                  {b.criterionDescription}
                </label>
                <input
                  id={`${id}-d${i}`}
                  value={c.description}
                  maxLength={500}
                  onChange={(e) => set(i, { description: e.target.value })}
                  className="min-h-11 w-full rounded-xl border border-forest-200 px-3"
                />
              </div>
            </div>
          </li>
        ))}
      </ol>
      {error && <p className="mt-1 text-sm font-semibold text-red-700">{error}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {value.length < MAX && (
          <button
            type="button"
            onClick={() => onChange([...value, { title: '', description: '', points: 5 }])}
            className="flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-green-700 hover:bg-paper"
          >
            <Icon name="plus" size={16} />
            {b.addCriterion}
          </button>
        )}
        {value.length > 0 && (
          <p className="text-sm font-semibold text-forest-900" aria-live="polite">
            {b.rubricTotal(total)}
          </p>
        )}
      </div>
    </fieldset>
  );
}
