import { t } from '@/i18n';
import { api, requireMember } from '@/lib/server-api';
import { Card, PageHeader, Section, btn } from '@/components/ui';
import { date } from '@/lib/format';
import { DeleteAccount, PrivacyForm, RequestForm } from './forms';

export const metadata = { title: 'Data and privacy' };

export default async function Privacy() {
  await requireMember('/me/privacy');
  const [p, c] = await Promise.all([
    api<{ directoryVisible: boolean; showOrganisation: boolean; openToIntros: boolean; introTopics: string[]; introContact: string; personalisation: boolean; lowDataMode: boolean | null }>('/me/profile'),
    api<{ consents: { id: string; purpose: string; granted: boolean; version: string; createdAt: string }[]; channels: { channel: string; granted: boolean; createdAt: string }[]; requests: { id: string; type: string; status: string; createdAt: string }[] }>('/me/consents'),
  ]);
  const s = t.member.privacy;
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={s.title} />
      <PrivacyForm p={p} />
      <Card className="mb-6">
        <h2 className="display text-lg">{s.exportTitle}</h2>
        <p className="mb-3 text-sm text-slate-600">{s.exportBody}</p>
        <a href="/api/me/data-export" className={btn('secondary')}>
          {s.export}
        </a>
      </Card>
      <Section title={s.consentsTitle}>
        <ul className="divide-y divide-navy-100/70 rounded-3xl border border-navy-100/70 bg-white text-sm">
          {[...c.consents.map((x) => ({ k: x.id, label: x.purpose, granted: x.granted, at: x.createdAt })), ...c.channels.map((x, i) => ({ k: `ch${i}`, label: t.labels.channel[x.channel] ?? x.channel, granted: x.granted, at: x.createdAt }))].map((x) => (
            <li key={x.k} className="flex gap-2 p-3">
              <span className="flex-1">{x.label}</span>
              <span className={x.granted ? 'font-semibold text-green-700' : 'text-slate-500'}>{x.granted ? t.common.yes : t.common.no}</span>
              <span className="text-slate-500">{date(x.at)}</span>
            </li>
          ))}
        </ul>
      </Section>
      <RequestForm />
      <DeleteAccount />
    </div>
  );
}
