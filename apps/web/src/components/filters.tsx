import { t } from '@/i18n';
import { btn } from './ui';

/** Plain GET form so filters work without JavaScript and keep the URL shareable. */
export function FilterBar({ action, children, clearHref }: { action: string; children: React.ReactNode; clearHref?: string }) {
  return (
    <form action={action} method="get" className="mb-6 grid gap-3 rounded-xl border border-slate-100 bg-white p-3 sm:grid-cols-[repeat(auto-fit,minmax(160px,1fr))] sm:items-end">
      {children}
      <div className="flex gap-2">
        <button type="submit" className={btn('primary', 'flex-1')}>
          {t.common.filter}
        </button>
        {clearHref && (
          <a href={clearHref} className={btn('ghost')}>
            {t.common.clear}
          </a>
        )}
      </div>
    </form>
  );
}

export function FilterSelect({ name, label, value, options }: { name: string; label: string; value?: string; options: { value: string; label: string }[] }) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <select name={name} defaultValue={value ?? ''} className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-2 font-normal">
        <option value="">{t.common.all}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
