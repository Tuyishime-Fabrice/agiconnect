import { apiPage } from '@/lib/server-api';
import { PageHeader } from '@/components/ui';
import { Prose } from '@/components/prose';
import { date } from '@/lib/format';

export default async function Article({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = await apiPage<{ title: string; summary: string | null; body: string; authorName: string | null; publishAt: string | null; createdAt: string }>(`/news/${slug}`);
  return (
    <article>
      <PageHeader title={a.title} intro={[a.authorName, date(a.publishAt ?? a.createdAt)].filter(Boolean).join(' · ')} />
      <Prose html={a.body} />
    </article>
  );
}
