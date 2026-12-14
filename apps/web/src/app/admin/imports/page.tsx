'use client';
import { useState } from 'react';
import { t } from '@/i18n';
import { call, useApi, useSubmit } from '@/lib/client-api';
import { AdminHeader, Loading, Table } from '@/components/admin/kit';
import { Alert, Button, Card, Section, Select } from '@/components/ui';
import { dateTime } from '@/lib/format';

const s = t.admin.imports;
type Job = { id: string; kind: string; dryRun: boolean; fileName: string; status: string; created: number; updated: number; rejected: number; report: { row: number; status: string; message?: string }[]; createdAt: string };

export default function Imports() {
  const { data, error, reload } = useApi<Job[]>('/admin/imports');
  const [kind, setKind] = useState('members');
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<Job | null>(null);
  const sub = useSubmit();
  const go = (dryRun: boolean) =>
    sub.run(async () => {
      if (!file) return;
      const fd = new FormData();
      fd.append('file', file);
      setResult(await call<Job>('POST', `/admin/imports?kind=${kind}&dryRun=${dryRun}`, fd));
      await reload();
    });
  return (
    <>
      <AdminHeader title={s.title} intro={s.intro} />
      <Card className="mb-6">
        {sub.error && <Alert tone="error">{sub.error}</Alert>}
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Select name="kind" label={s.kind} value={kind} onChange={(e) => setKind(e.target.value)} options={s.kinds} />
          <div className="mb-4">
            <label htmlFor="csv" className="mb-1 block text-sm font-semibold">
              {s.file}
            </label>
            <input id="csv" type="file" accept=".csv,text/csv" className="block min-h-11 w-full text-sm" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button busy={sub.busy} disabled={!file} onClick={() => go(true)}>
            {s.dryRun}
          </Button>
          <Button variant="danger" busy={sub.busy} disabled={!file || !result?.dryRun} onClick={() => go(false)}>
            {s.run}
          </Button>
        </div>
        {result && (
          <div className="mt-4">
            <Alert tone={result.rejected ? 'warn' : 'success'} title={s.result}>
              {s.summary(result.created, result.updated, result.rejected, result.dryRun)}
            </Alert>
            <ul className="mt-2 max-h-64 list-disc overflow-auto pl-5 text-sm">
              {result.report
                .filter((r) => r.status === 'rejected')
                .slice(0, 200)
                .map((r) => (
                  <li key={r.row}>{`${s.row} ${r.row}: ${r.message ?? ''}`}</li>
                ))}
            </ul>
          </div>
        )}
      </Card>
      <Section title={s.history}>
        {!data ? (
          <Loading error={error} />
        ) : (
          <Table rows={data} rowKey={(r) => r.id} columns={[{ label: t.admin.common.created, render: (r) => dateTime(r.createdAt) }, { label: s.kind, render: (r) => r.kind }, { label: s.file, render: (r) => r.fileName }, { label: s.result, render: (r) => s.summary(r.created, r.updated, r.rejected, r.dryRun) }]} />
        )}
      </Section>
    </>
  );
}
