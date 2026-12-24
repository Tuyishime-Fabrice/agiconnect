import { Mark, Icon } from './icons';
import { Asterisk, Star } from './brand';
import { HighlightTitle } from './page-hero';
import { t } from '@/i18n';

/**
 * Sign-in, join and account recovery. Calm on purpose: no scroll motion, one form. On wide screens a brand panel
 * sits beside the form; on phones only the form shows, so it is the first thing on screen.
 */
export function AuthCard({ title, intro, children, footer }: { title: string; intro?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  const a = t.common.authAside;
  return (
    <div className="grid max-w-5xl overflow-hidden rounded-card border border-forest-100/70 bg-white shadow-[0_30px_60px_-40px_rgba(15,46,37,0.45)] lg:grid-cols-[1fr_1.1fr]">
      <aside className="auth-art relative hidden flex-col justify-between overflow-hidden p-10 text-white/85 lg:flex" aria-hidden="true">
        <div className="flex items-center gap-2">
          <Mark size={36} />
          <span className="display text-lg text-white">{t.common.brand}</span>
        </div>
        <div className="relative z-[1]">
          <p className="display text-3xl leading-tight text-white">
            <HighlightTitle title={a.title} highlight="Africa’s economies" />
          </p>
          <ul className="mt-8 space-y-3">
            {a.points.map((p) => (
              <li key={p} className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-terracotta-500 text-forest-900">
                  <Icon name="check" size={14} />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div className="arch pointer-events-none absolute -bottom-10 -right-10 h-56 w-44 bg-terracotta-500/90" />
        <Asterisk className="absolute right-8 top-24 size-10 text-terracotta-500" />
        <Star className="absolute bottom-16 left-10 size-5 text-terracotta-300" />
      </aside>
      <div className="p-6 sm:p-10">
        <div className="mb-5 flex justify-center lg:hidden">
          <Mark size={40} tone="light" />
        </div>
        <h1 className="display text-center text-2xl sm:text-3xl lg:text-left">{title}</h1>
        {intro && <p className="mb-7 mt-2 text-center text-sage-600 lg:text-left">{intro}</p>}
        {!intro && <div className="mb-7" />}
        {children}
        {footer && <p className="mt-6 border-t border-forest-100 pt-5 text-center text-sm">{footer}</p>}
      </div>
    </div>
  );
}
