import { redirect } from 'next/navigation';
import { t } from '@/i18n';
import { Input, btn } from '@/components/ui';
import { Icon } from '@/components/icons';
import { Star } from '@/components/brand';

export const metadata = { title: 'Verify a certificate' };

export default async function Verify({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  if (code?.trim()) redirect(`/verify/${encodeURIComponent(code.trim().toUpperCase())}`);
  const v = t.pub.verify;
  return (
    <div className="mx-auto max-w-xl pt-6 text-center">
      <span className="relative mx-auto mb-6 flex size-24 items-center justify-center rounded-full bg-gold-500 text-navy-900 ring-8 ring-gold-100" aria-hidden="true">
        <Icon name="award" size={44} />
        <Star className="absolute -right-3 -top-1 size-6 text-navy-500" />
      </span>
      <p className="eyebrow text-teal-700">{t.pub.heroes.verify.eyebrow}</p>
      <h1 className="display mt-2 text-3xl sm:text-4xl">{v.title}</h1>
      <p className="mx-auto mt-3 max-w-md text-slate-600">{v.intro}</p>
      <form action="/verify" method="get" className="mt-8 rounded-[2rem] border border-navy-100/70 bg-white p-6 text-left sm:p-8">
        <Input name="code" label={v.code} required autoCapitalize="characters" className="block min-h-12 w-full rounded-2xl border border-navy-200 px-4 font-mono text-lg uppercase tracking-widest" />
        <button type="submit" className={btn('primary', 'w-full')}>
          {v.check}
        </button>
      </form>
    </div>
  );
}
