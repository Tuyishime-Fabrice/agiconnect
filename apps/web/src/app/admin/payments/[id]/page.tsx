'use client';
import { use, useState } from 'react';
import Link from 'next/link';
import { t } from '@/i18n';
import { call, useApi } from '@/lib/client-api';
import { ActionButton, AdminHeader, Loading, SpecForm, Table } from '@/components/admin/kit';
import { Alert, Badge, Card, Section } from '@/components/ui';
import { dateTime, rwf } from '@/lib/format';

const s = t.admin.payments;
type Detail = {
  id: string;
  amountRwf: number;
  refundedAmountRwf: number;
  status: string;
  method: string;
  provider: string;
  purpose: string;
  providerRef: string | null;
  phone: string | null;
  createdAt: string;
  paidAt: string | null;
  failureReason: string | null;
  user: { email: string } | null;
  userId: string | null;
  receipt: { number: string } | null;
  events: { id: string; provider: string; providerEventId: string | null; signatureValid: boolean; processingResult: string | null; createdAt: string }[];
  refunds: { id: string; amountRwf: number; reason: string; status: string; createdAt: string }[];
};

type CheckResult = { outcome: string; providerStatus: string; status: string };
const tone = (o: string) => (o === 'completed' || o === 'matches' ? 'success' : o === 'mismatch' || o === 'amount_mismatch' ? 'error' : o === 'still_pending' ? 'info' : 'warn');

/** "Check with provider": asks the provider for the real status (runbook: "I paid but nothing happened"). */
function ProviderCheck({ id, reload }: { id: string; reload: () => void }) {
  const [result, setResult] = useState<CheckResult | null>(null);
  return (
    <Card>
      <p className="mb-3 text-sm text-sage-600">{s.checkIntro}</p>
      <ActionButton
        label={s.check}
        onClick={() =>
          call<CheckResult>('POST', `/admin/payments/${id}/check`).then((r) => {
            setResult(r);
            reload();
          })
        }
      />
      {/* Always rendered, so screen readers announce the result when it appears. */}
      <div className="mt-3 empty:hidden" aria-live="polite">
        {result && (
          <Alert tone={tone(result.outcome)} title={`${s.providerSays}: ${t.labels.paymentStatus[result.providerStatus] ?? result.providerStatus}`}>
            {s.checkResult[result.outcome] ?? result.outcome}
          </Alert>
        )}
      </div>
    </Card>
  );
}

export default function PaymentDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: p, error, reload } = useApi<Detail>(`/admin/payments/${id}`);
  if (!p) return <Loading error={error} />;
  const refundable = ['successful', 'partially_refunded'].includes(p.status) ? p.amountRwf - (p.refundedAmountRwf ?? 0) : 0;
  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/admin/payments">{s.title}</Link>
      </p>
      <AdminHeader title={rwf(p.amountRwf)} intro={`${p.purpose} · ${t.labels.method[p.method] ?? p.method}`} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Badge tone="forest">{t.labels.paymentStatus[p.status] ?? p.status}</Badge>
        {p.receipt && <Badge>{`${s.receipt} ${p.receipt.number}`}</Badge>}
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[10rem_1fr]">
            <dt className="font-semibold">{s.member}</dt>
            <dd className="break-all">{p.userId ? <Link href={`/admin/members/${p.userId}`}>{p.user?.email}</Link> : ''}</dd>
            <dt className="font-semibold">{s.provider}</dt>
            <dd className="break-all">{p.providerRef}</dd>
            <dt className="font-semibold">{t.admin.common.created}</dt>
            <dd>{dateTime(p.createdAt)}</dd>
            <dt className="font-semibold">{t.labels.paymentStatus.successful}</dt>
            <dd>{dateTime(p.paidAt)}</dd>
            {p.failureReason && (
              <>
                <dt className="font-semibold">{t.admin.messages.error}</dt>
                <dd>{p.failureReason}</dd>
              </>
            )}
          </dl>
        </Card>
        {p.provider !== 'none' && (
          <Section title={s.check}>
            <ProviderCheck id={id} reload={reload} />
          </Section>
        )}
        {refundable > 0 && (
          <Section title={s.refund}>
            <Card>
              <SpecForm
                fields={[
                  { name: 'amountRwf', label: s.amount, type: 'number', required: true, hint: rwf(refundable) },
                  { name: 'reason', label: t.admin.common.reason, required: true },
                ]}
                initial={{ amountRwf: refundable }}
                submitLabel={s.refund}
                onSubmit={(b) => call('POST', `/admin/payments/${id}/refund`, b).then(reload)}
              />
            </Card>
          </Section>
        )}
      </div>
      <Section title={s.refunds} className="mt-6">
        <Table rows={p.refunds} rowKey={(r) => r.id} columns={[{ label: s.amount, render: (r) => rwf(r.amountRwf) }, { label: t.admin.common.reason, render: (r) => r.reason }, { label: t.admin.common.status, render: (r) => r.status }, { label: t.admin.common.created, render: (r) => dateTime(r.createdAt) }]} />
      </Section>
      <Section title={s.webhooks} className="mt-6">
        <Table rows={p.events} rowKey={(r) => r.id} columns={[{ label: s.provider, render: (r) => `${r.provider} ${r.providerEventId ?? ''}` }, { label: t.admin.common.status, render: (r) => `${r.signatureValid ? s.signatureOk : s.signatureBad}${r.processingResult ? `: ${r.processingResult}` : ''}` }, { label: t.admin.audit.when, render: (r) => dateTime(r.createdAt) }]} />
      </Section>
    </>
  );
}
