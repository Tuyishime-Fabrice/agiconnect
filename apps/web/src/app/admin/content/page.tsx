'use client';
import { t } from '@/i18n';
import { useApi } from '@/lib/client-api';
import { Crud } from '@/components/admin/kit';
import { newsFields, pageFields } from '@/components/admin/specs';
import { dateTime } from '@/lib/format';
import type { Pillar } from '@/lib/types';

type Page = { id: string; slug: string; title: string; status: string; publishAt: string | null; updatedAt: string };

export default function Content() {
  const pillars = useApi<Pillar[]>('/pillars').data ?? [];
  const cols = [
    { label: t.admin.f.title, render: (r: Page) => <strong>{r.title}</strong> },
    { label: t.admin.f.slug, render: (r: Page) => <code>{r.slug}</code> },
    { label: t.admin.common.status, render: (r: Page) => t.labels.contentStatus[r.status] ?? r.status },
    { label: t.admin.common.updated, render: (r: Page) => dateTime(r.updatedAt) },
  ];
  return (
    <div className="grid grid-cols-1 gap-10">
      <section>
        <Crud<Page> title={t.admin.content.pages} intro={t.admin.content.bodyHint} listPath="/admin/pages" createPath="/admin/pages" updatePath={(r) => `/admin/pages/${r.id}`} fields={pageFields} columns={cols} />
      </section>
      <section>
        <Crud<Page> title={t.admin.content.news} listPath="/admin/news" createPath="/admin/news" updatePath={(r) => `/admin/news/${r.id}`} fields={newsFields(pillars)} columns={cols} />
      </section>
    </div>
  );
}
