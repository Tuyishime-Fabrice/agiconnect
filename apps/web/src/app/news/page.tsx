import Link from 'next/link';
import { t } from '@/i18n';
import { api } from '@/lib/server-api';
import { Empty, cx } from '@/components/ui';
import { PageHero } from '@/components/page-hero';
import { Icon } from '@/components/icons';
import { date } from '@/lib/format';

export const metadata = { title: 'Insights' };

export default async function News() {
  const list = await api<{ slug: string; title: string; summary: string | null; authorName: string | null; publishAt: string | null; createdAt: string }[]>('/news');
  const n = t.pub.news;
  const h = t.pub.heroes.news;
  return (
    <>
      <PageHero tone="light" eyebrow={h.eyebrow} title={h.title} highlight={h.highlight} intro={n.intro} size="sm" />
      {list.length ? (
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3" data-stagger>
          {list.map((a, i) => (
            <li key={a.slug} className={cx('lift relative flex flex-col rounded-[2rem] p-6', i === 0 ? 'dark-section glow text-white/80 md:col-span-2 md:p-10' : 'border border-forest-100/70 bg-white')}>
              <p className={cx('eyebrow', i === 0 ? 'text-terracotta-300' : 'text-green-700')}>{date(a.publishAt ?? a.createdAt)}</p>
              <Link href={`/news/${a.slug}`} className={cx('display mt-3 block leading-snug no-underline after:absolute after:inset-0 after:content-[\'\'] hover:underline', i === 0 ? 'text-2xl text-white hover:text-white sm:text-3xl' : 'text-lg text-forest-500')}>
                {a.title}
              </Link>
              {a.summary && <p className={cx('mt-3', i === 0 ? 'max-w-xl' : 'text-sage-600')}>{a.summary}</p>}
              {a.authorName && <p className={cx('mt-auto pt-5 text-sm font-semibold', i === 0 ? 'text-white/70' : 'text-sage-500')}>{a.authorName}</p>}
              <Icon name="chevron" size={22} className={cx('absolute bottom-6 right-6', i === 0 ? 'text-terracotta-300' : 'text-forest-500')} />
            </li>
          ))}
        </ul>
      ) : (
        <Empty title={n.empty} />
      )}
    </>
  );
}
