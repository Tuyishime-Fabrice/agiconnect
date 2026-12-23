'use client';
import { useId, useState, type ReactNode } from 'react';
import { t } from '@/i18n';
import { Alert, Button, Check, Input, Select, TextArea, cx } from '../ui';
import { Icon } from '../icons';
import { call, useApi, useSubmit } from '@/lib/client-api';

/** Kigali is UTC+2 all year, so local form values convert with a fixed offset. */
export const toKigaliInput = (iso?: string | null) => (iso ? new Date(new Date(iso).getTime() + 2 * 3600_000).toISOString().slice(0, 16) : '');
export const fromKigaliInput = (v: string) => (v ? `${v}:00+02:00` : null);

export type FieldSpec = {
  name: string;
  label: string;
  type?: 'text' | 'textarea' | 'number' | 'select' | 'checkbox' | 'date' | 'datetime' | 'list' | 'lines' | 'multi' | 'url' | 'email' | 'colour' | 'slot';
  options?: { value: string; label: string }[];
  required?: boolean;
  hint?: string;
  nullable?: boolean;
  /** For type 'slot': a control the caller owns (and submits itself), shown full width in its place in the form. */
  render?: () => ReactNode;
};

function initialValue(f: FieldSpec, v: unknown): string | boolean | string[] {
  if (f.type === 'checkbox') return !!v;
  if (f.type === 'multi') return (v as string[]) ?? [];
  if (f.type === 'list') return ((v as string[]) ?? []).join(', ');
  if (f.type === 'lines') return ((v as string[]) ?? []).join('\n');
  if (f.type === 'datetime') return toKigaliInput(v as string);
  if (f.type === 'date') return v ? String(v).slice(0, 10) : '';
  return v == null ? '' : String(v);
}

function output(f: FieldSpec, raw: string | boolean | string[]): unknown {
  if (f.type === 'slot') return undefined;
  if (f.type === 'checkbox') return !!raw;
  if (f.type === 'multi') return raw;
  const s = String(raw).trim();
  if (f.type === 'list') return s.split(',').map((x) => x.trim()).filter(Boolean);
  if (f.type === 'lines') return s.split('\n').map((x) => x.trim()).filter(Boolean);
  if (f.type === 'number') return s === '' ? (f.nullable ? null : undefined) : Number(s);
  if (f.type === 'datetime') return fromKigaliInput(s);
  if (f.type === 'date') return s || null;
  if (s === '') return f.nullable ? null : f.type === 'url' ? '' : undefined;
  return s;
}

/** A form built from a field list. Turns inputs into the JSON shape the API validates. */
export function SpecForm({ fields, initial, keep = [], submitLabel, onSubmit, onCancel }: { fields: FieldSpec[]; initial?: Record<string, unknown>; keep?: string[]; submitLabel?: string; onSubmit: (body: Record<string, unknown>) => Promise<unknown>; onCancel?: () => void }) {
  const [vals, setVals] = useState<Record<string, string | boolean | string[]>>(() => Object.fromEntries(fields.map((f) => [f.name, initialValue(f, initial?.[f.name])])));
  const { busy, error, fields: errs, run } = useSubmit();
  const set = (k: string, v: string | boolean | string[]) => setVals((x) => ({ ...x, [k]: v }));
  // Several forms can share a page (for example an edit form and a contact form), so ids are unique per form.
  const uid = useId();
  const fid = (name: string) => `${uid}-${name}`;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const body: Record<string, unknown> = {};
        // Values the form does not show are sent back unchanged, so an edit never clears them.
        for (const k of keep) if (initial && initial[k] !== undefined) body[k] = initial[k];
        for (const f of fields) {
          const v = output(f, vals[f.name]);
          if (v !== undefined) body[f.name] = v;
        }
        void run(() => onSubmit(body));
      }}
    >
      {error && (
        <div className="mb-3">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      <div className="grid gap-x-4 md:grid-cols-2">
        {fields.map((f) => {
          const common = { id: fid(f.name), name: f.name, label: f.label, hint: f.hint, error: errs[f.name], required: f.required };
          const wide = ['textarea', 'lines', 'multi'].includes(f.type ?? '') ? 'md:col-span-2' : '';
          if (f.type === 'slot') return <div key={f.name} className="mb-4 md:col-span-2">{f.render?.()}</div>;
          if (f.type === 'checkbox') return <div key={f.name} className="md:col-span-2"><Check id={fid(f.name)} name={f.name} label={f.label} hint={f.hint} checked={!!vals[f.name]} onChange={(e) => set(f.name, e.target.checked)} /></div>;
          if (f.type === 'textarea' || f.type === 'lines') return <div key={f.name} className={wide}><TextArea {...common} rows={f.type === 'lines' ? 4 : 6} value={String(vals[f.name])} onChange={(e) => set(f.name, e.target.value)} /></div>;
          if (f.type === 'select') return <div key={f.name}><Select {...common} value={String(vals[f.name])} onChange={(e) => set(f.name, e.target.value)} options={f.options ?? []} /></div>;
          if (f.type === 'multi')
            return (
              <fieldset key={f.name} className="mb-4 md:col-span-2">
                <legend className="mb-1 text-sm font-semibold">{f.label}</legend>
                {f.hint && <p className="mb-1 text-sm text-sage-700">{f.hint}</p>}
                <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
                  {(f.options ?? []).map((o) => {
                    const arr = vals[f.name] as string[];
                    return (
                      <label key={o.value} className="flex min-h-9 items-center gap-2 text-sm">
                        <input type="checkbox" className="size-5 shrink-0 accent-forest-500" checked={arr.includes(o.value)} onChange={(e) => set(f.name, e.target.checked ? [...arr, o.value] : arr.filter((x) => x !== o.value))} />
                        {o.label}
                      </label>
                    );
                  })}
                </div>
                {errs[f.name] && (
                  <p className="flex items-start gap-1.5 text-sm font-semibold text-red-700">
                    <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
                    {errs[f.name]}
                  </p>
                )}
              </fieldset>
            );
          const type = ({ number: 'number', date: 'date', datetime: 'datetime-local', url: 'url', email: 'email', colour: 'color' } as Record<string, string>)[f.type ?? ''] ?? 'text';
          return <div key={f.name}><Input {...common} type={type} value={String(vals[f.name])} onChange={(e) => set(f.name, e.target.value)} /></div>;
        })}
      </div>
      <div className="flex gap-2">
        <Button type="submit" busy={busy}>
          {submitLabel ?? t.common.save}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            {t.common.cancel}
          </Button>
        )}
      </div>
    </form>
  );
}

export type Column<T> = { label: string; render: (row: T) => ReactNode; className?: string };

export function Table<T>({ rows, columns, rowKey, empty, label }: { rows: T[]; columns: Column<T>[]; rowKey: (r: T) => string; empty?: string; label?: string }) {
  if (!rows.length) return <p className="rounded-3xl border border-dashed border-forest-200 bg-white p-8 text-center text-sm text-sage-600">{empty ?? t.admin.common.empty}</p>;
  return (
    // Focusable and named, so keyboard users can scroll a wide table sideways (WCAG 2.1.1).
    <div role="region" aria-label={label ?? t.admin.common.tableRegion} tabIndex={0} className="relative overflow-x-auto rounded-3xl border border-forest-100/70 bg-white">
      <table className="w-full text-sm">
        <thead className="bg-paper text-left text-xs uppercase tracking-wide text-sage-600">
          <tr>
            {columns.map((c) => (
              <th key={c.label} scope="col" className={cx('whitespace-nowrap px-4 py-3', c.className)}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-forest-100/70">
          {rows.map((r) => (
            <tr key={rowKey(r)} className="transition-colors even:bg-surface/60 hover:bg-terracotta-50">
              {columns.map((c) => (
                <td key={c.label} className={cx('px-4 py-3 align-top', c.className)}>
                  {c.render(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Button that asks for a reason first. Every sensitive admin action is logged with one. */
export function ReasonAction({ label, variant = 'secondary', onConfirm, optional }: { label: string; variant?: 'primary' | 'secondary' | 'danger' | 'ghost'; onConfirm: (reason: string) => Promise<unknown>; optional?: boolean }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const { busy, error, run } = useSubmit();
  if (!open)
    return (
      <Button variant={variant} onClick={() => setOpen(true)}>
        {label}
      </Button>
    );
  return (
    <div className="w-full rounded-3xl border border-forest-100 bg-white p-4">
      {error && <Alert tone="error">{error}</Alert>}
      <TextArea name="reason" label={t.admin.common.reason} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
      <div className="flex gap-2">
        <Button
          variant={variant === 'ghost' ? 'secondary' : variant}
          busy={busy}
          disabled={!optional && reason.trim().length < 3}
          onClick={() =>
            run(async () => {
              await onConfirm(reason.trim());
              setOpen(false);
              setReason('');
            })
          }
        >
          {label}
        </Button>
        <Button variant="ghost" onClick={() => setOpen(false)}>
          {t.common.cancel}
        </Button>
      </div>
    </div>
  );
}

export function ActionButton({ label, onClick, variant = 'secondary' }: { label: string; onClick: () => Promise<unknown>; variant?: 'primary' | 'secondary' | 'danger' | 'ghost' }) {
  const { busy, error, run } = useSubmit();
  return (
    <span className="inline-flex flex-col">
      <Button variant={variant} busy={busy} onClick={() => run(onClick)}>
        {label}
      </Button>
      {error && <span className="mt-1 text-xs font-semibold text-red-700">{error}</span>}
    </span>
  );
}

export function AdminHeader({ title, intro, actions }: { title: string; intro?: string; actions?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="display text-2xl sm:text-3xl">{title}</h1>
        {intro && <p className="mt-2 max-w-3xl text-sm text-sage-600">{intro}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Loading({ error }: { error?: { title: string; status: number } | null }) {
  if (error) return <Alert tone="error">{error.status === 403 ? t.admin.common.noAccess : error.title}</Alert>;
  return <p role="status" className="text-sm text-sage-500">{t.common.loading}</p>;
}

/** List plus create and edit for a simple resource. */
export function Crud<T extends { id: string }>({
  title,
  intro,
  listPath,
  createPath,
  updatePath,
  fields,
  createFields,
  columns,
  toInitial,
  keep,
  extra,
}: {
  title: string;
  intro?: string;
  listPath: string;
  createPath: string;
  updatePath: (row: T) => string;
  fields: FieldSpec[];
  /** Fields for "New" when they differ from editing (for example a consent confirmation). */
  createFields?: FieldSpec[];
  columns: Column<T>[];
  toInitial?: (row: T) => Record<string, unknown>;
  keep?: string[];
  extra?: (row: T, reload: () => void, close: () => void) => ReactNode;
}) {
  const { data, error, reload } = useApi<T[]>(listPath);
  const [editing, setEditing] = useState<T | 'new' | null>(null);
  const [saved, setSaved] = useState(false);
  return (
    <>
      <AdminHeader title={title} intro={intro} actions={!editing && <Button onClick={() => { setEditing('new'); setSaved(false); }}>{t.admin.common.new}</Button>} />
      {saved && (
        <div className="mb-3">
          <Alert tone="success">{t.admin.common.saved}</Alert>
        </div>
      )}
      {editing && (
        <div className="mb-6 rounded-3xl border-t-[6px] border-terracotta-500 bg-white p-5 shadow-[0_12px_32px_-24px_rgba(15,46,37,0.4)]">
          <SpecForm
            key={editing === 'new' ? 'new' : editing.id}
            fields={editing === 'new' && createFields ? createFields : fields}
            keep={keep}
            initial={editing === 'new' ? undefined : (toInitial ? toInitial(editing) : (editing as unknown as Record<string, unknown>))}
            submitLabel={editing === 'new' ? t.admin.common.create : t.common.save}
            onCancel={() => setEditing(null)}
            onSubmit={async (body) => {
              if (editing === 'new') await call('POST', createPath, body);
              else await call('PUT', updatePath(editing), body);
              setEditing(null);
              setSaved(true);
              await reload();
            }}
          />
          {editing !== 'new' && extra && <div className="mt-4 border-t border-forest-100/70 pt-4">{extra(editing, reload, () => setEditing(null))}</div>}
        </div>
      )}
      {!data ? (
        <Loading error={error} />
      ) : (
        <Table
          rows={data}
          rowKey={(r) => r.id}
          columns={[
            ...columns,
            {
              label: t.admin.common.actions,
              render: (r) => (
                <button type="button" className="font-semibold text-green-600 underline" onClick={() => { setEditing(r); setSaved(false); window.scrollTo({ top: 0 }); }}>
                  {t.admin.common.edit}
                </button>
              ),
            },
          ]}
        />
      )}
    </>
  );
}

/** Single file upload to an admin endpoint that takes a multipart `file` field. */
export function UploadButton({ path, label, accept, onDone }: { path: string; label: string; accept?: string; onDone?: () => void }) {
  const { busy, error, run } = useSubmit();
  const [ok, setOk] = useState(false);
  return (
    <div>
      <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-forest-200 bg-white px-5 py-2 font-bold text-forest-500 hover:bg-paper">
        {busy ? t.common.loading : label}
        <input
          type="file"
          className="sr-only"
          accept={accept}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const fd = new FormData();
            fd.append('file', file);
            setOk(false);
            void run(async () => {
              await call('POST', path, fd);
              setOk(true);
              onDone?.();
            });
            e.target.value = '';
          }}
        />
      </label>
      {ok && <p className="mt-1 text-sm font-semibold text-green-700">{t.admin.common.saved}</p>}
      {error && <p className="mt-1 text-sm font-semibold text-red-700">{error}</p>}
    </div>
  );
}
