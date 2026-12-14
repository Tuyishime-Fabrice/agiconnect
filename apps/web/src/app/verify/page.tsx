import { redirect } from 'next/navigation';
import { t } from '@/i18n';
import { Input, PageHeader, btn } from '@/components/ui';

export const metadata = { title: 'Verify a certificate' };

export default async function Verify({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  if (code?.trim()) redirect(`/verify/${encodeURIComponent(code.trim().toUpperCase())}`);
  const v = t.pub.verify;
  return (
    <div className="max-w-md">
      <PageHeader title={v.title} intro={v.intro} />
      <form action="/verify" method="get">
        <Input name="code" label={v.code} required autoCapitalize="characters" className="block w-full min-h-11 rounded-lg border border-slate-300 px-3 font-mono uppercase" />
        <button type="submit" className={btn('primary')}>
          {v.check}
        </button>
      </form>
    </div>
  );
}
