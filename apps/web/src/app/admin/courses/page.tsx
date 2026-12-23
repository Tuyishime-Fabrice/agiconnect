'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { t } from '@/i18n';
import { call, useApi } from '@/lib/client-api';
import { AdminHeader, Loading, SpecForm, Table } from '@/components/admin/kit';
import { courseFields } from '@/components/admin/course-specs';
import { Alert, Badge, Button, Card, Section } from '@/components/ui';
import { ActionButton } from '@/components/admin/kit';
import { dateTime } from '@/lib/format';
import type { Pillar } from '@/lib/types';

const s = t.learn.admin;
type Row = { id: string; title: string; slug: string; status: string; isDemo: boolean; accessLevel: string; lessons: number; questions: number; learners: number; passed: number };
type Video = { id: string; title: string; youtubeId: string; videoStatus: string | null; videoCheckedAt: string | null; course: { id: string; title: string } };

export default function AdminCourses() {
  const router = useRouter();
  const { data, error, reload } = useApi<Row[]>('/admin/courses');
  const videos = useApi<Video[]>('/admin/learn/videos');
  const [note, setNote] = useState<string | null>(null);
  const pillars = useApi<Pillar[]>('/pillars').data ?? [];
  const [creating, setCreating] = useState(false);
  return (
    <>
      <AdminHeader title={s.title} intro={s.intro} actions={!creating && <Button onClick={() => setCreating(true)}>{t.admin.common.new}</Button>} />
      {creating && (
        <Card className="mb-6">
          <SpecForm
            fields={courseFields(pillars)}
            initial={{ status: 'draft', level: 'beginner', accessLevel: 'explorer', estimatedMinutes: 30, cpdMinutes: 0, passMark: 70, certificateEnabled: true }}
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
            { label: t.admin.f.title, render: (r) => <><Link href={`/admin/courses/${r.id}`} className="font-bold">{r.title}</Link>{r.isDemo && <> <Badge tone="terracotta">{s.demo}</Badge></>}</> },
            { label: t.admin.common.status, render: (r) => <Badge tone={r.status === 'published' ? 'green' : 'neutral'}>{s.f.statuses[r.status] ?? r.status}</Badge> },
            { label: s.cols.access, render: (r) => s.f.accessOpts[r.accessLevel] ?? r.accessLevel },
            { label: s.cols.lessons, render: (r) => r.lessons },
            { label: s.cols.questions, render: (r) => r.questions },
            { label: s.cols.learners, render: (r) => r.learners },
            { label: s.cols.passed, render: (r) => r.passed },
          ]}
        />
      )}

      <Section title={s.videos} className="mt-10" action={<ActionButton label={s.videosCheck} onClick={async () => { await call('POST', '/admin/learn/videos/check'); await videos.reload(); }} />}>
        <p className="mb-4 max-w-3xl text-sm text-sage-700">{s.videosIntro}</p>
        {!videos.data ? (
          <Loading error={videos.error} />
        ) : (
          <Table
            rows={videos.data}
            rowKey={(r) => r.id}
            label={s.videos}
            empty={s.videosNone}
            columns={[
              { label: t.admin.f.title, render: (r) => <><Link href={`/admin/courses/${r.course.id}`} className="font-bold">{r.title}</Link><span className="block text-xs text-sage-600">{r.course.title}</span></> },
              { label: 'YouTube', render: (r) => <a href={`https://www.youtube.com/watch?v=${r.youtubeId}`} target="_blank" rel="noopener noreferrer">{r.youtubeId}</a> },
              { label: t.admin.common.status, render: (r) => (r.videoStatus ? <Badge tone={r.videoStatus === 'ok' ? 'green' : r.videoStatus === 'unavailable' ? 'terracotta' : 'neutral'}>{s.videoStatus[r.videoStatus] ?? r.videoStatus}</Badge> : s.videoNotChecked) },
              { label: s.cols.checked, render: (r) => (r.videoCheckedAt ? dateTime(r.videoCheckedAt) : '') },
            ]}
          />
        )}
      </Section>

      <Section title={s.demo} className="mt-10">
        <p className="mb-3 max-w-3xl text-sm text-sage-700">{s.demoHint}</p>
        {note && <div className="mb-3"><Alert tone="success">{note}</Alert></div>}
        <ActionButton label={s.demoCreate} onClick={async () => { const r = await call<{ id: string }>('POST', '/admin/learn/demo-course'); setNote(s.demoCreated); await reload(); router.push(`/admin/courses/${r.id}`); }} />
      </Section>
    </>
  );
}
