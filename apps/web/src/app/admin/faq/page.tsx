'use client';
import { t } from '@/i18n';
import { call } from '@/lib/client-api';
import { ActionButton, Crud } from '@/components/admin/kit';
import { faqFields } from '@/components/admin/specs';
import { Badge } from '@/components/ui';

const s = t.admin.faq;
type F = { id: string; question: string; answer: string; placements: string[]; order: number; published: boolean };

export default function Faq() {
  return (
    <Crud<F>
      title={s.title}
      intro={s.intro}
      listPath="/admin/faq"
      createPath="/admin/faq"
      updatePath={(r) => `/admin/faq/${r.id}`}
      fields={faqFields}
      columns={[
        { label: s.question, render: (r) => <strong>{r.question}</strong> },
        { label: s.placements, render: (r) => r.placements.map((p) => s.places[p] ?? p).join(', ') || '-' },
        { label: s.order, render: (r) => r.order },
        { label: t.admin.common.status, render: (r) => <Badge tone={r.published ? 'green' : 'neutral'}>{r.published ? s.published : t.labels.contentStatus.draft}</Badge> },
      ]}
      extra={(r, reload, close) => <ActionButton label={s.remove} variant="danger" onClick={() => call('DELETE', `/admin/faq/${r.id}`).then(() => { close(); reload(); })} />}
    />
  );
}
