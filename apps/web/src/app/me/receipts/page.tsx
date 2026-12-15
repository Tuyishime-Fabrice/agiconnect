import { t } from '@/i18n';
import { api, requireMember } from '@/lib/server-api';
import { Empty, PageHeader } from '@/components/ui';
import { date, rwf } from '@/lib/format';

export const metadata = { title: 'Receipts' };

export default async function Receipts() {
  await requireMember('/me/receipts');
  const list = await api<{ id: string; number: string; amountRwf: number; issuedAt: string }[]>('/me/receipts');
  const r = t.member.receipts;
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={r.title} />
      {list.length ? (
        <table className="w-full overflow-hidden rounded-xl bg-white text-sm">
          <thead className="bg-slate-50 text-left">
            <tr>
              <th className="p-3">{r.number}</th>
              <th className="p-3">{r.date}</th>
              <th className="p-3 text-right">{r.amount}</th>
              <th className="p-3">
                <span className="sr-only">{r.download}</span>
              </th>
            </tr>
          </thead>
          <tbody className="tabular divide-y divide-navy-100/70">
            {list.map((x) => (
              <tr key={x.id}>
                <td className="p-3 font-mono">{x.number}</td>
                <td className="p-3">{date(x.issuedAt)}</td>
                <td className="p-3 text-right">{rwf(x.amountRwf)}</td>
                <td className="p-3 text-right">
                  <a href={`/api/receipts/${x.number}`}>{r.download}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <Empty icon="receipt" title={r.empty} />
      )}
    </div>
  );
}
