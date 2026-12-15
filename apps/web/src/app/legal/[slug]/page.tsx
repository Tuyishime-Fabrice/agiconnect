import { Prose } from '@/components/prose';
import { apiPage } from '@/lib/server-api';
import { Alert, PageHeader } from '@/components/ui';
import { t } from '@/i18n';
import { date } from '@/lib/format';

export default async function Legal({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await apiPage<{ title: string; body: string; updatedAt?: string }>(`/pages/${slug}`);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader eyebrow={t.pub.heroes.legal.eyebrow} title={page.title} intro={page.updatedAt ? date(page.updatedAt) : undefined} />
      {page.body.includes('FOUNDER TO CONFIRM') && (
        <div className="mb-4">
          <Alert tone="warn">{t.pub.legal.draftNote}</Alert>
        </div>
      )}
      <div className="rounded-[2rem] border border-navy-100/70 bg-white p-6 sm:p-10">
        <Prose html={page.body} />
      </div>
    </div>
  );
}
