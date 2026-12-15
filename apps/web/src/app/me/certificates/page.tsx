import { t } from '@/i18n';
import { ApiError, api, requireMember } from '@/lib/server-api';
import { Badge, Card, Empty, PageHeader, Section, btn } from '@/components/ui';
import { Locked } from '@/components/locked';
import { date, hours } from '@/lib/format';

export const metadata = { title: 'Certificates and CPD' };

interface Cert {
  id: string;
  code: string;
  title: string;
  kind: string;
  issuedAt: string;
  cpdMinutes: number;
  revokedAt: string | null;
}
interface Cpd {
  entries: { id: string; minutes: number; source: string; description: string; occurredAt: string }[];
  totalHours: number;
}

export default async function Certificates() {
  await requireMember('/me/certificates');
  const c = t.member.certificates;
  let certs: Cert[];
  let cpd: Cpd;
  try {
    [certs, cpd] = await Promise.all([api<Cert[]>('/me/certificates'), api<Cpd>('/me/cpd')]);
  } catch (e) {
    if (e instanceof ApiError && e.status === 403) return <Locked body={c.upgrade} />;
    throw e;
  }
  const year = new Date().getFullYear();
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={c.title} />
      {certs.length ? (
        <ul className="space-y-3">
          {certs.map((x) => (
            <Card as="li" key={x.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-bold">{x.title}</p>
                  <p className="text-sm text-slate-500">
                    {date(x.issuedAt)}
                    {x.cpdMinutes ? ` · ${hours(x.cpdMinutes)}` : ''}
                  </p>
                </div>
                {x.revokedAt && <Badge tone="warn">{c.revoked}</Badge>}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={`/api/certificates/${x.code}/pdf`} className={btn('secondary')}>
                  {c.download}
                </a>
                <a href={`/verify/${x.code}`} className={btn('ghost')}>
                  {c.share}
                </a>
              </div>
            </Card>
          ))}
        </ul>
      ) : (
        <Empty icon="award" title={c.empty} />
      )}
      <Section title={c.cpdTitle} className="mt-8" action={<span className="text-sm font-semibold">{c.cpdTotal(cpd.totalHours)}</span>}>
        {cpd.entries.length ? (
          <ul className="divide-y divide-navy-100/70 rounded-3xl border border-navy-100/70 bg-white text-sm">
            {cpd.entries.map((e) => (
              <li key={e.id} className="flex gap-3 p-3">
                <span className="text-slate-500">{date(e.occurredAt)}</span>
                <span className="flex-1">{e.description}</span>
                <span className="tabular font-semibold">{hours(e.minutes)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty icon="clock" title={c.cpdEmpty} />
        )}
        <form action="/api/me/cpd/statement" method="get" className="mt-4 flex flex-wrap items-end gap-2">
          <label className="text-sm font-semibold">
            {c.from}
            <select name="year" defaultValue={String(year)} className="mt-1 block min-h-11 rounded-full border border-navy-200 px-2">
              {[year, year - 1, year - 2].map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          </label>
          <button type="submit" className={btn('secondary')}>
            {c.statement}
          </button>
        </form>
      </Section>
    </div>
  );
}
