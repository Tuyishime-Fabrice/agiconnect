'use client';
import { use, useState } from 'react';
import Link from 'next/link';
import { t } from '@/i18n';
import { call, useApi, useSubmit } from '@/lib/client-api';
import { ActionButton, AdminHeader, Loading, ReasonAction, SpecForm, Table, UploadButton } from '@/components/admin/kit';
import { eventFields } from '@/components/admin/specs';
import { SpeakersEditor, type SpeakerRecord } from '@/components/admin/speakers-editor';
import { Alert, Badge, Button, Card, Input, Section, TextArea } from '@/components/ui';
import { dateTime } from '@/lib/format';
import type { Pillar } from '@/lib/types';

const s = t.admin.events;
type Ev = Record<string, unknown> & { id: string; slug: string; title: string; status: string; recordingUrl: string | null; slidesUrl: string | null; recap: string | null; attendanceFinalisedAt: string | null; startsAt: string; speakers: SpeakerRecord[] };
type Reg = { id: string; userId: string; status: string; checkedInAt: string | null; teamName: string | null; projectUrl: string | null; submittedAt: string | null; user: { email: string; profile: { firstName: string; lastName: string; organisation: string | null } | null } };

function CheckIn({ id, onDone }: { id: string; onDone: () => void }) {
  const [token, setToken] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const { busy, error, run } = useSubmit();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setMsg(null);
        void run(async () => {
          const r = await call<{ message: string; name: string }>('POST', `/admin/events/${id}/checkin`, { token: token.trim() });
          setMsg(`${r.name}: ${r.message}`);
          setToken('');
          onDone();
        });
      }}
    >
      {msg && <Alert tone="success">{msg}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}
      <Input name="token" label={s.checkinToken} value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" required />
      <Button type="submit" busy={busy}>
        {s.checkin}
      </Button>
    </form>
  );
}

function Attendance({ id, onDone }: { id: string; onDone: () => void }) {
  const [text, setText] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const { busy, error, run } = useSubmit();
  return (
    <div>
      {result && <Alert tone="success">{result}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}
      <TextArea name="emails" label={s.attendance} rows={4} value={text} onChange={(e) => setText(e.target.value)} />
      <Button
        variant="secondary"
        busy={busy}
        onClick={() =>
          run(async () => {
            const emails = text.split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean);
            const r = await call<{ matched: number; marked: number; unmatched: number }>('POST', `/admin/events/${id}/attendance`, { emails });
            setResult(t.admin.misc.attendanceResult(r.matched, r.marked, r.unmatched));
            onDone();
          })
        }
      >
        {s.importAttendance}
      </Button>
    </div>
  );
}

export default function AdminEvent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: ev, error, reload } = useApi<Ev>(`/admin/events/${id}`);
  const regs = useApi<Reg[]>(`/admin/events/${id}/registrations`);
  const pillars = useApi<Pillar[]>('/pillars').data ?? [];
  const [q, setQ] = useState('');
  const [saved, setSaved] = useState(false);
  if (!ev) return <Loading error={error} />;
  const rows = (regs.data ?? []).filter((r) => !q || `${r.user.email} ${r.user.profile?.firstName} ${r.user.profile?.lastName}`.toLowerCase().includes(q.toLowerCase()));
  const counts = (regs.data ?? []).reduce<Record<string, number>>((a, r) => ({ ...a, [r.status]: (a[r.status] ?? 0) + 1 }), {});
  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/admin/events">{s.title}</Link>
      </p>
      <AdminHeader title={ev.title} intro={dateTime(ev.startsAt)} actions={<Link href={`/events/${ev.slug}`}>{t.admin.common.view}</Link>} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Badge tone="forest">{t.labels.contentStatus[ev.status] ?? ev.status}</Badge>
        {Object.entries(counts).map(([k, v]) => (
          <Badge key={k}>{`${t.labels.regStatus[k] ?? k}: ${v}`}</Badge>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <Section title={s.registrations}>
          <Input name="q" label={t.admin.common.search} value={q} onChange={(e) => setQ(e.target.value)} />
          {!regs.data ? (
            <Loading error={regs.error} />
          ) : (
            <Table
              rows={rows}
              rowKey={(r) => r.id}
              columns={[
                { label: t.admin.members.name, render: (r) => <span><strong>{r.user.profile ? `${r.user.profile.firstName} ${r.user.profile.lastName}` : r.user.email}</strong><span className="block text-xs text-sage-500">{r.user.profile?.organisation}</span></span> },
                { label: t.admin.common.status, render: (r) => t.labels.regStatus[r.status] ?? r.status },
                ...(ev.type === 'hackathon'
                  ? [
                      {
                        label: t.community.admin.project,
                        render: (r: Reg) =>
                          r.projectUrl ? (
                            <span>
                              {r.teamName && <strong className="block">{r.teamName}</strong>}
                              <a href={r.projectUrl} target="_blank" rel="noopener noreferrer nofollow" className="break-all">
                                {r.projectUrl}
                              </a>
                              {r.submittedAt && <span className="block text-xs text-sage-500">{t.community.admin.submitted} {dateTime(r.submittedAt)}</span>}
                            </span>
                          ) : (
                            <span className="text-sage-500">{t.community.admin.noProject}</span>
                          ),
                      },
                    ]
                  : []),
                {
                  label: s.checkin,
                  render: (r) => (r.checkedInAt ? dateTime(r.checkedInAt) : ['registered', 'waitlisted'].includes(r.status) && <ActionButton label={s.checkin} onClick={() => call('POST', `/admin/events/${id}/checkin`, { userId: r.userId }).then(regs.reload)} />),
                },
              ]}
            />
          )}
        </Section>
        <div className="grid content-start gap-4">
          <Card>
            <CheckIn id={id} onDone={regs.reload} />
          </Card>
          <Card>
            <Attendance id={id} onDone={regs.reload} />
          </Card>
          <Card>
            <p className="mb-2 text-sm text-sage-600">{s.finaliseNote}</p>
            {ev.attendanceFinalisedAt ? <Badge tone="green">{dateTime(ev.attendanceFinalisedAt)}</Badge> : <ActionButton label={s.finalise} variant="primary" onClick={() => call('POST', `/admin/events/${id}/finalise`).then(() => Promise.all([reload(), regs.reload()]))} />}
          </Card>
          <Card>
            <h2 className="mb-2 font-semibold">{s.materials}</h2>
            <SpecForm
              fields={[
                { name: 'recordingUrl', label: s.recordingUrl, type: 'url', nullable: true },
                { name: 'slidesUrl', label: s.slidesUrl, type: 'url', nullable: true },
                { name: 'recap', label: t.benefits.admin.recap, type: 'textarea', nullable: true },
              ]}
              initial={ev}
              onSubmit={(b) => call('PUT', `/admin/events/${id}/materials`, b).then(reload)}
            />
          </Card>
          <Card>
            <UploadButton path={`/admin/events/${id}/cover`} label={s.cover} accept="image/jpeg,image/png,image/webp" onDone={reload} />
          </Card>
          {!['cancelled', 'completed'].includes(ev.status) && (
            <Card>
              <ReasonAction label={s.cancel} variant="danger" optional onConfirm={() => call('POST', `/admin/events/${id}/cancel`).then(reload)} />
            </Card>
          )}
        </div>
      </div>

      <Section title={t.benefits.admin.speakers} className="mt-8">
        <Card>
          <SpeakersEditor key={ev.speakers.map((x) => `${x.id}${x.photoUrl ? 1 : 0}`).join()} eventId={id} initial={ev.speakers} onSaved={reload} />
        </Card>
      </Section>

      <Section title={t.admin.common.edit} className="mt-8">
        {saved && <Alert tone="success">{t.admin.common.saved}</Alert>}
        <Card>
          <SpecForm
            key={String(ev.updatedAt)}
            fields={eventFields(pillars)}
            initial={ev}
            keep={['audienceTierKeys', 'sponsorOrganisationId', 'circleId', 'linkRevealMinutes', 'timeZone']}
            onSubmit={async (b) => {
              await call('PUT', `/admin/events/${id}`, b);
              setSaved(true);
              await reload();
            }}
          />
        </Card>
      </Section>
    </>
  );
}
