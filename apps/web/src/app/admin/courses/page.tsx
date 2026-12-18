'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { t } from '@/i18n';
import { call, useApi } from '@/lib/client-api';
import { AdminHeader, Loading, SpecForm, Table } from '@/components/admin/kit';
import { courseFields } from '@/components/admin/specs';
import { Badge, Button, Card } from '@/components/ui';
import type { Pillar } from '@/lib/types';

const s = t.learn.admin;
type Row = { id: string; title: string; slug: string; status: string; accessLevel: string; lessons: number; questions: number; learners: number; passed: number };

export default function AdminCourses() {
  const router = useRouter();
  const { data, error } = useApi<Row[]>('/admin/courses');
  const pillars = useApi<Pillar[]>('/pillars').data ?? [];
  const [creating, setCreating] = useState(false);
  return (
    <>
      <AdminHeader title={s.title} intro={s.intro} actions={!creating && <Button onClick={() => setCreating(true)}>{t.admin.common.new}</Button>} />
      {creating && (
        <Card className="mb-6">
          <SpecForm
            fields={courseFields(pillars)}
            initial={{ status: 'draft', level: 'beginner', accessLevel: 'explorer', estimatedMinutes: 30, cpdMinutes: 0, passMark: 70 }}
            submitLabel={t.admin.common.create}
            onCancel={() => setCreating(false)}
            onSubmit={async (b) => {
              const c = await call<{ id: string }>('POST', '/admin/courses', b);
              router.push(`/admin/courses/${c.id}?created=1`);
            }}
          />
        </Card>
      )}
      {!data ? (
        <Loading error={error} />
      ) : (
        <Table
          rows={data}
          rowKey={(r) => r.id}
          label={s.title}
          columns={[
            { label: t.admin.f.title, render: (r) => <Link href={`/admin/courses/${r.id}`} className="font-bold">{r.title}</Link> },
            { label: t.admin.common.status, render: (r) => <Badge tone={r.status === 'published' ? 'green' : 'neutral'}>{s.f.statuses[r.status] ?? r.status}</Badge> },
            { label: s.cols.access, render: (r) => s.f.accessOpts[r.accessLevel] ?? r.accessLevel },
            { label: s.cols.lessons, render: (r) => r.lessons },
            { label: s.cols.questions, render: (r) => r.questions },
            { label: s.cols.learners, render: (r) => r.learners },
            { label: s.cols.passed, render: (r) => r.passed },
          ]}
        />
      )}
    </>
  );
}
