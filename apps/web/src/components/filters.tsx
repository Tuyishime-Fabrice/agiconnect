import { t } from '@/i18n';
import { btn } from './ui';

/** Plain GET form so filters work without JavaScript and keep the URL shareable. */
export function FilterBar({ action, children, clearHref }: { action: string; children: React.ReactNode; clearHref?: string }) {
  return (
    <form action={action} method="get" className="mb-8 grid gap-3 rounded-3xl border border-forest-100/70 bg-white p-4 shadow-[0_12px_32px_-26px_rgba(15,46,37,0.4)] sm:grid-cols-[repeat(auto-fit,minmax(160px,1fr))] sm:items-end">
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

/** `allLabel` names the empty choice when "All" would be wrong, for example "Remote or hybrid" on the remote jobs page. */
export function FilterSelect({ name, label, value, options, allLabel }: { name: string; label: string; value?: string; options: { value: string; label: string }[]; allLabel?: string }) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <select name={name} defaultValue={value ?? ''} className="mt-1 block min-h-11 w-full rounded-full border border-forest-200 bg-white px-3 font-normal">
        <option value="">{allLabel ?? t.common.all}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
