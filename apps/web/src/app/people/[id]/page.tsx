import { t } from '@/i18n';
import { ApiError, api, getPillars, requireMember } from '@/lib/server-api';
import { notFound } from 'next/navigation';
import { Badge, Card, PillarChips } from '@/components/ui';
import { Locked } from '@/components/locked';
import { Avatar } from '@/components/avatar';
import type { Person } from '@/lib/types';
import { PersonActions } from './actions';

interface Full extends Person {
  bio: string | null;
  languages: string[];
  goals: string[];
  education: string | null;
  mentorTopics: string[];
  introPending: boolean;
}

export default async function PersonPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ask?: string }> }) {
  const { id } = await params;
  const { ask } = await searchParams;
  const me = await requireMember(`/people/${id}`);
  let p: Full;
  try {
    p = await api<Full>(`/people/${id}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 403) return <Locked title={t.member.people.locked} body={t.member.people.lockedBody} />;
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  const pillars = await getPillars();
  const s = t.member.people;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div>
        <div className="flex items-center gap-4">
          <Avatar name={p.name} url={p.photoUrl} size={72} />
          <div>
            <h1 className="display text-2xl">{p.name}</h1>
            <p className="text-sage-600">{[p.headline ?? p.jobTitle, p.organisation].filter(Boolean).join(', ')}</p>
            <p className="text-sm text-sage-500">{[p.city, p.country].filter(Boolean).join(', ')}</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1">
          {p.mentor && <Badge tone="forest">{s.mentor}</Badge>}
          {p.openToIntros && <Badge tone="green">{s.open}</Badge>}
        </div>
        <div className="mt-3">
          <PillarChips ids={p.pillarIds} pillars={pillars} />
        </div>
        {p.bio && <p className="mt-6 whitespace-pre-line">{p.bio}</p>}
        {p.skills.length > 0 && (
          <p className="mt-4 flex flex-wrap gap-1">
            {p.skills.map((x) => (
              <Badge key={x}>{x}</Badge>
            ))}
          </p>
        )}
        {(p.introTopics.length > 0 || p.mentorTopics.length > 0) && (
          <p className="mt-4 text-sm">
            <span className="font-semibold">{s.topics}: </span>
            {[...new Set([...p.introTopics, ...p.mentorTopics])].join(', ')}
          </p>
        )}
      </div>
      {me.id !== p.id && (
        <aside>
          <Card>
            <PersonActions id={p.id} open={p.openToIntros} mentor={p.mentor} reason={ask} pending={p.introPending} canRequest={me.entitlements.includes('introductions.send')} />
          </Card>
        </aside>
      )}
    </div>
  );
}
