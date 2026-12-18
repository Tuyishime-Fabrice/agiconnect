'use client';
import { t } from '@/i18n';
import { useApi } from '@/lib/client-api';
import { Crud } from '@/components/admin/kit';
import { tierFields, waiverFields } from '@/components/admin/specs';
import { Badge } from '@/components/ui';
import { dateTime, rwf } from '@/lib/format';

const s = t.admin.payments;
type Tier = { id: string; key: string; name: string; priceRwf: number; durationMonths: number; active: boolean; selfCheckout: boolean; requiresVerification: boolean };
type Code = { id: string; code: string; kind: string; value: number; maxUses: number | null; usedCount: number; validTo: string | null; active: boolean };

export default function TiersPage() {
  const tiers = useApi<Tier[]>('/admin/tiers').data ?? [];
  return (
    <div className="grid grid-cols-1 gap-10">
      <section>
        <Crud<Tier>
          title={t.nav.admin.tiers}
          intro={t.admin.settings.intro}
          listPath="/admin/tiers"
          createPath="/admin/tiers"
          updatePath={(r) => `/admin/tiers/${r.id}`}
          fields={tierFields}
          columns={[
            { label: t.admin.f.name, render: (r) => <strong>{r.name}</strong> },
            { label: t.admin.f.key, render: (r) => <code>{r.key}</code> },
            { label: t.admin.f.price, render: (r) => rwf(r.priceRwf) },
            { label: t.admin.f.duration, render: (r) => r.durationMonths },
            { label: t.admin.common.status, render: (r) => <span className="flex flex-wrap gap-1">{r.active ? <Badge tone="green">{t.admin.f.active}</Badge> : <Badge>{t.labels.contentStatus.draft}</Badge>}{r.requiresVerification && <Badge>{t.admin.f.requiresVerification}</Badge>}</span> },
          ]}
        />
      </section>
      <section>
        <Crud<Code>
          title={s.waiverCodes}
          listPath="/admin/waiver-codes"
          createPath="/admin/waiver-codes"
          updatePath={(r) => `/admin/waiver-codes/${r.id}`}
          fields={waiverFields(tiers)}
          columns={[
            { label: s.code, render: (r) => <code>{r.code}</code> },
            { label: s.value, render: (r) => (r.kind === 'percent' ? `${r.value}%` : rwf(r.value)) },
            { label: s.used, render: (r) => `${r.usedCount ?? 0}${r.maxUses ? ` / ${r.maxUses}` : ''}` },
            { label: s.validTo, render: (r) => dateTime(r.validTo) },
            { label: t.admin.common.status, render: (r) => (r.active ? <Badge tone="green">{t.admin.f.active}</Badge> : <Badge>{s.off}</Badge>) },
          ]}
        />
      </section>
    </div>
  );
}
