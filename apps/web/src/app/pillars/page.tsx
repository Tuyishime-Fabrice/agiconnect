import Link from 'next/link';
import { t } from '@/i18n';
import { getLowData, getPillars } from '@/lib/server-api';
import { PageHero } from '@/components/page-hero';
import { Picture, pillarAccent, pillarPhotos } from '@/components/brand';
import { Icon } from '@/components/icons';

export const metadata = { title: 'Pillars' };

export default async function Pillars() {
  const [pillars, lite] = await Promise.all([getPillars(), getLowData()]);
  const h = t.pub.heroes.pillars;
  return (
    <>
      <PageHero tone="light" eyebrow={h.eyebrow} title={h.title} highlight={h.highlight} intro={t.pub.pillars.intro} />
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" data-stagger>
        {pillars.map((p, n) => {
          const accent = pillarAccent[p.slug] ?? p.colour;
          return (
            <li key={p.id}>
              <Link href={`/pillars/${p.slug}`} className="lift group flex h-full flex-col overflow-hidden rounded-[2rem] border border-forest-100/70 bg-white text-forest-500 no-underline hover:text-forest-500 hover:no-underline">
                <span className={`relative block overflow-hidden bg-forest-500 ${lite ? 'aspect-[3/1]' : 'aspect-[4/3]'}`}>
                  {!lite && pillarPhotos.has(p.slug) ? (
                    <Picture src={`/img/pillars/${p.slug}`} widths={[480, 800]} sizes="(min-width: 1024px) 22rem, (min-width: 640px) 45vw, 92vw" alt="" width={1200} height={900} imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" className="block h-full" />
                  ) : (
                    <span className="flex h-full items-center justify-center text-terracotta-500">
                      <Icon name={p.icon} size={64} />
                    </span>
                  )}
                  <span className="display absolute left-4 top-4 inline-flex size-12 items-center justify-center rounded-full bg-terracotta-500 text-base text-forest-900">{String(n + 1).padStart(2, '0')}</span>
                </span>
                <span className="flex flex-1 flex-col p-6">
                  <span className="mb-3 block h-1 w-12 rounded-full" style={{ background: accent }} aria-hidden="true" />
                  <span className="display block text-lg">{p.name}</span>
                  <span className="mt-2 block text-sm text-sage-600">{p.description}</span>
                  <span className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-bold text-green-600">
                    {h.explore}
                    <Icon name="chevron" size={16} className="transition-transform group-hover:translate-x-1" />
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
