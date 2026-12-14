import Link from 'next/link';
import { t } from '@/i18n';
import { getPillars } from '@/lib/server-api';
import { PageHeader } from '@/components/ui';
import { Icon } from '@/components/icons';

export const metadata = { title: 'Pillars' };

export default async function Pillars() {
  const pillars = await getPillars();
  return (
    <>
      <PageHeader title={t.pub.pillars.title} intro={t.pub.pillars.intro} />
      <ul className="grid gap-3 sm:grid-cols-2">
        {pillars.map((p) => (
          <li key={p.id}>
            <Link href={`/pillars/${p.slug}`} className="flex gap-4 rounded-xl border border-slate-100 bg-white p-4 text-navy-500 no-underline hover:border-blue-200 hover:no-underline">
              <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: `${p.colour}1A`, color: p.colour }}>
                <Icon name={p.icon} size={26} />
              </span>
              <span>
                <span className="block text-lg font-bold">{p.name}</span>
                <span className="block text-sm text-slate-600">{p.description}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
