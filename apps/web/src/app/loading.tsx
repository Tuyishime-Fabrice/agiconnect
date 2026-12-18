import { t } from '@/i18n';

/** Shown while a page's data loads: the page's shape in soft blocks, never a blank screen or a spinner alone. */
export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="animate-pulse">
      <span className="sr-only">{t.common.loading}</span>
      <div className="mb-8 h-40 rounded-[2.5rem] bg-forest-100/70 sm:h-52" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((n) => (
          <div key={n} className="h-40 rounded-3xl bg-white" />
        ))}
      </div>
    </div>
  );
}
