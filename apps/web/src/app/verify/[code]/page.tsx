import Link from 'next/link';
import { t } from '@/i18n';
import { apiOrNull } from '@/lib/server-api';
import { Alert, Card, PageHeader } from '@/components/ui';
import { Icon } from '@/components/icons';
import { date, hours } from '@/lib/format';

export const metadata = { title: 'Certificate check', robots: { index: false } };

export default async function VerifyCode({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const c = await apiOrNull<{ code: string; recipientName: string; title: string; kind: string; issuedAt: string; cpdMinutes: number | null; valid: boolean; revokedReason: string | null }>(`/verify/${encodeURIComponent(code)}`);
  const v = t.pub.verify;
  return (
    <div className="max-w-xl">
      <PageHeader title={v.title} />
      {!c ? (
        <Alert tone="error">{v.notFound}</Alert>
      ) : (
        <Card>
          <p className={c.valid ? 'flex items-center gap-2 text-lg font-bold text-green-700' : 'flex items-center gap-2 text-lg font-bold text-terracotta-700'}>
            <Icon name={c.valid ? 'shield' : 'alert'} size={26} />
            {c.valid ? v.valid : v.revoked}
          </p>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
            <dt className="font-semibold">{v.issuedTo}</dt>
            <dd>{c.recipientName}</dd>
            <dt className="font-semibold">{v.for}</dt>
            <dd>{c.title}</dd>
            <dt className="font-semibold">{v.issued}</dt>
            <dd>{date(c.issuedAt)}</dd>
            {c.cpdMinutes ? (
              <>
                <dt className="font-semibold">{v.hours}</dt>
                <dd>{hours(c.cpdMinutes)}</dd>
              </>
            ) : null}
          </dl>
          <p className="mt-4 font-mono text-sm text-slate-500">{c.code}</p>
        </Card>
      )}
      <p className="mt-4">
        <Link href="/verify">{v.check}</Link>
      </p>
    </div>
  );
}
