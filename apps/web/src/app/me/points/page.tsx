import { t } from '@/i18n';
import { api, requireMember } from '@/lib/server-api';
import { Empty, PageHeader, Stat } from '@/components/ui';
import { date } from '@/lib/format';

export const metadata = { title: 'Points' };

export default async function Points() {
  await requireMember('/me/points');
  const d = await api<{ total: number; recent: { id: string; action: string; points: number; reason: string | null; createdAt: string }[] }>('/me/points');
  const p = t.member.points;
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={p.title} intro={p.intro} />
      <Stat label={p.title} value={p.total(d.total)} />
      {d.recent.length ? (
        <ul className="mt-6 divide-y divide-navy-100/70 rounded-3xl border border-navy-100/70 bg-white text-sm">
          {d.recent.map((r) => (
            <li key={r.id} className="flex gap-3 p-3">
              <span className="text-slate-500">{date(r.createdAt)}</span>
              <span className="flex-1">{t.member.pointActions[r.action] ?? r.reason ?? r.action}</span>
              <span className="tabular font-semibold text-green-700">{r.points > 0 ? `+${r.points}` : r.points}</span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6">
          <Empty icon="chart" title={p.empty} />
        </div>
      )}
    </div>
  );
}
