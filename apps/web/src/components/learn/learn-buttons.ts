import { cx } from '@/components/ui';

/** Calm, light buttons for AGI Learn: smaller radius than the main site, no lift or scale. */
export const lbtn = (v: 'primary' | 'secondary' | 'quiet' = 'primary', extra = '') =>
  cx(
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 py-2 text-[0.9375rem] font-bold no-underline transition-colors duration-150 hover:no-underline disabled:cursor-not-allowed disabled:opacity-60',
    v === 'primary' && 'border-transparent bg-green-500 text-white hover:bg-green-600 hover:text-white',
    v === 'secondary' && 'border-forest-200 bg-white text-forest-500 hover:border-forest-500 hover:text-forest-500',
    v === 'quiet' && 'border-transparent bg-transparent text-green-700 hover:bg-green-50 hover:text-green-700',
    extra,
  );

