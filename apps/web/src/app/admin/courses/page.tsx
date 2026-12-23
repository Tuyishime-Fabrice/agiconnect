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
import { builder as b } from '@/i18n/en/learn-builder';

const s = t.learn.admin;
type Row = { id: string; title: string; slug: string; status: string; isDemo: boolean; accessLevel: string; lessons: number; questions: number; learners: number; passed: number };
type Overview = { id: string; enrolled: number; completionRate: number | null; averageBestScore: number | null; toReview: number };
type Video = { id: string; title: string; youtubeId: string; videoStatus: string | null; videoCheckedAt: string | null; course: { id: string; title: string } };

export default function AdminCourses() {
  const router = useRouter();
  const { data, error, reload } = useApi<Row[]>('/admin/courses');
  // Instructors see only their own courses: the video check, the demo course and plan settings are for library staff.
  const me = useApi<{ user: { permissions: string[] } }>('/auth/me').data?.user;
  const staff = !me || me.permissions.includes('library.manage');
  const videos = useApi<Video[]>(me && staff ? '/admin/learn/videos' : null);
  const overview = useApi<Overview[]>('/admin/learn/overview').data ?? [];
  const ov = (id: string) => overview.find((o) => o.id === id);
  const [note, setNote] = useState<string | null>(null);
  const pillars = useApi<Pillar[]>('/pillars').data ?? [];
  const [creating, setCreating] = useState(false);
  return (
    <>
      <AdminHeader title={staff ? s.title : b.listMine} intro={staff ? s.intro : b.listIntroInstructor} actions={!creating && <Button onClick={() => setCreating(true)}>{t.admin.common.new}</Button>} />
      {creating && (
        <Card className="mb-6">
          <SpecForm
            fields={courseFields(pillars).filter((f) => f.name !== 'status' && (staff || !['accessLevel', 'cpdMinutes'].includes(f.name)))}
            keep={['status', 'accessLevel', 'cpdMinutes']}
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
          empty={staff ? undefined : b.listEmptyInstructor}
          columns={[
            { label: t.admin.f.title, render: (r) => <><Link href={`/admin/courses/${r.id}`} className="font-bold">{r.title}</Link>{r.isDemo && <> <Badge tone="terracotta">{s.demo}</Badge></>}</> },
            { label: t.admin.common.status, render: (r) => <Badge tone={r.status === 'published' ? 'green' : r.status === 'review' ? 'terracotta' : 'neutral'}>{s.f.statuses[r.status] ?? r.status}</Badge> },
            { label: s.cols.access, render: (r) => s.f.accessOpts[r.accessLevel] ?? r.accessLevel },
            { label: s.cols.lessons, render: (r) => r.lessons },
            { label: b.overviewCols.enrolled, render: (r) => ov(r.id)?.enrolled ?? 0, className: 'tabular-nums' },
            { label: b.overviewCols.completion, render: (r) => (ov(r.id)?.completionRate == null ? '-' : `${ov(r.id)!.completionRate}%`), className: 'tabular-nums' },
            { label: b.overviewCols.average, render: (r) => (ov(r.id)?.averageBestScore == null ? '-' : `${ov(r.id)!.averageBestScore}%`), className: 'tabular-nums' },
            { label: b.overviewCols.toReview, render: (r) => (ov(r.id)?.toReview ? <Link href="/admin/grading" className="font-bold">{ov(r.id)!.toReview}</Link> : 0), className: 'tabular-nums' },
          ]}
        />
      )}

      {staff && (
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
      )}

      {staff && (
      <Section title={s.demo} className="mt-10">
        <p className="mb-3 max-w-3xl text-sm text-sage-700">{s.demoHint}</p>
        {note && <div className="mb-3"><Alert tone="success">{note}</Alert></div>}
        <ActionButton label={s.demoCreate} onClick={async () => { const r = await call<{ id: string }>('POST', '/admin/learn/demo-course'); setNote(s.demoCreated); await reload(); router.push(`/admin/courses/${r.id}`); }} />
      </Section>
      )}
    </>
  );
}
