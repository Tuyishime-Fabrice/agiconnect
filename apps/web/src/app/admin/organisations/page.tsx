'use client';
import { t } from '@/i18n';
import { call, useApi } from '@/lib/client-api';
import { Crud, Loading, SpecForm, Table, UploadButton } from '@/components/admin/kit';
import { contactFields, orgFields } from '@/components/admin/specs';

const s = t.admin.orgs;
type Org = { id: string; name: string; types: string[]; status: string; seatLimit: number | null; _count?: { contacts?: number; seats?: number } };
type Contact = { id: string; name: string; title: string | null; email: string | null; consentToPublish: boolean };

function Contacts({ org }: { org: Org }) {
  const { data, error, reload } = useApi<{ contacts: Contact[] }>(`/admin/organisations/${org.id}`);
  if (!data) return <Loading error={error} />;
  return (
    <div className="grid gap-4">
      <UploadButton path={`/admin/organisations/${org.id}/logo`} label={s.logo} accept="image/png,image/svg+xml,image/jpeg,image/webp" />
      <h2 className="font-semibold">{s.contacts}</h2>
      <Table rows={data.contacts ?? []} rowKey={(r) => r.id} columns={[{ label: t.admin.f.name, render: (r) => r.name }, { label: t.admin.f.title, render: (r) => r.title }, { label: t.admin.f.email, render: (r) => r.email }, { label: t.admin.f.consentToPublish, render: (r) => (r.consentToPublish ? t.common.yes : t.common.no) }]} />
      <SpecForm fields={contactFields} submitLabel={s.addContact} onSubmit={(b) => call('POST', `/admin/organisations/${org.id}/contacts`, b).then(reload)} />
    </div>
  );
}

export default function AdminOrgs() {
  return (
    <Crud<Org>
      title={s.title}
      listPath="/admin/organisations"
      createPath="/admin/organisations"
      updatePath={(r) => `/admin/organisations/${r.id}`}
      fields={orgFields}
      keep={['sponsorOrganisationId']}
      columns={[
        { label: t.admin.f.name, render: (r) => <strong>{r.name}</strong> },
        { label: t.admin.f.types, render: (r) => r.types.join(', ') },
        { label: t.admin.common.status, render: (r) => t.labels.contentStatus[r.status] ?? r.status },
        { label: s.seats, render: (r) => r.seatLimit ?? '' },
      ]}
      extra={(r) => <Contacts org={r} />}
    />
  );
}
