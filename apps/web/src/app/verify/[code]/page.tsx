import Link from 'next/link';
import { t } from '@/i18n';
import { apiOrNull } from '@/lib/server-api';
import { Alert } from '@/components/ui';
import { Star } from '@/components/brand';
import { Icon } from '@/components/icons';
import { date, hours } from '@/lib/format';

export const metadata = { title: 'Certificate check', robots: { index: false } };

export default async function VerifyCode({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const c = await apiOrNull<{ code: string; recipientName: string; title: string; kind: string; issuedAt: string; cpdMinutes: number | null; valid: boolean; revokedReason: string | null }>(`/verify/${encodeURIComponent(code)}`);
  const v = t.pub.verify;
  return (
    <div className="mx-auto max-w-2xl pt-4">
      <p className="eyebrow text-center text-teal-700">{t.pub.heroes.verify.eyebrow}</p>
      <h1 className="display mb-8 mt-2 text-center text-3xl">{v.title}</h1>
      {!c ? (
        <Alert tone="error">{v.notFound}</Alert>
      ) : (
        <div className={`relative overflow-hidden rounded-[2rem] border-[6px] bg-white p-6 sm:p-10 ${c.valid ? 'border-gold-500' : 'border-terracotta-600'}`}>
          <div className="flex flex-wrap items-center gap-4">
            <span className={`inline-flex size-16 shrink-0 items-center justify-center rounded-full ${c.valid ? 'bg-green-500 text-white' : 'bg-terracotta-700 text-white'}`} aria-hidden="true">
              <Icon name={c.valid ? 'shield' : 'alert'} size={32} />
            </span>
            <p className={`display text-xl sm:text-2xl ${c.valid ? 'text-green-700' : 'text-terracotta-700'}`}>{c.valid ? v.valid : v.revoked}</p>
          </div>
          <dl className="mt-8 grid gap-x-6 gap-y-4 border-t border-dashed border-navy-200 pt-6 sm:grid-cols-2">
            <div>
              <dt className="eyebrow text-slate-500">{v.issuedTo}</dt>
              <dd className="display mt-1 text-lg">{c.recipientName}</dd>
            </div>
            <div>
              <dt className="eyebrow text-slate-500">{v.for}</dt>
              <dd className="mt-1 font-bold">{c.title}</dd>
            </div>
            <div>
              <dt className="eyebrow text-slate-500">{v.issued}</dt>
              <dd className="mt-1 font-semibold">{date(c.issuedAt)}</dd>
            </div>
            {c.cpdMinutes ? (
              <div>
                <dt className="eyebrow text-slate-500">{v.hours}</dt>
                <dd className="mt-1 font-semibold">{hours(c.cpdMinutes)}</dd>
              </div>
            ) : null}
          </dl>
          <p className="mt-6 font-mono text-sm tracking-widest text-slate-500">{c.code}</p>
          <Star className="absolute right-6 top-6 size-8 text-gold-500" />
        </div>
      )}
      <p className="mt-6 text-center">
        <Link href="/verify">{v.check}</Link>
      </p>
    </div>
  );
}
