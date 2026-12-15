import { t } from '@/i18n';
import { apiPage } from '@/lib/server-api';
import { PageHeader } from '@/components/ui';
import { Prose } from '@/components/prose';
import { date } from '@/lib/format';

export default async function Article({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = await apiPage<{ title: string; summary: string | null; body: string; authorName: string | null; publishAt: string | null; createdAt: string }>(`/news/${slug}`);
  return (
    <article className="mx-auto max-w-3xl">
      <PageHeader eyebrow={t.pub.heroes.news.eyebrow} title={a.title} intro={[a.authorName, date(a.publishAt ?? a.createdAt)].filter(Boolean).join(' · ')} />
      {a.summary && <p className="-mt-4 mb-8 border-l-4 border-gold-500 pl-4 text-lg text-slate-700">{a.summary}</p>}
      <div className="rounded-[2rem] border border-navy-100/70 bg-white p-6 sm:p-10">
        <Prose html={a.body} />
      </div>
    </article>
  );
}
