'use client';
import { t } from '@/i18n';
import { useApi } from '@/lib/client-api';
import { Crud, UploadButton } from '@/components/admin/kit';
import { storyFields } from '@/components/admin/specs';
import { Badge } from '@/components/ui';
import { date } from '@/lib/format';

const a = t.community.admin;

type S = {
  id: string;
  slug: string;
  name: string;
  role: string | null;
  outcome: string;
  quote: string;
  body: string;
  pillarIds: string[];
  status: string;
  featured: boolean;
  reviewNote: string | null;
  consentSource: string;
  consentAt: string;
  consentNote: string | null;
  consentWithdrawnAt: string | null;
  useProfilePhoto: boolean;
  photoUrl: string | null;
  createdAt: string;
};

const tone = (s: string) => (s === 'published' ? 'green' : s === 'submitted' ? 'terracotta' : s === 'withdrawn' ? 'bad' : 'neutral') as 'green' | 'terracotta' | 'bad' | 'neutral';

export default function AdminStories() {
  const pillars = useApi<{ id: string; name: string }[]>('/pillars').data ?? [];
  return (
    <Crud<S>
      title={a.storiesTitle}
      intro={a.storiesIntro}
      listPath="/admin/stories"
      createPath="/admin/stories"
      updatePath={(r) => `/admin/stories/${r.id}`}
      fields={storyFields(pillars, false)}
      createFields={storyFields(pillars, true)}
      columns={[
        {
          label: a.photo,
          render: (r) => (r.photoUrl ? <img src={r.photoUrl} alt="" className="keep size-12 rounded-full object-cover" /> : <span className="text-sm text-sage-500">{a.noPhoto}</span>),
        },
        {
          label: a.name,
          render: (r) => (
            <span>
              <strong>{r.name}</strong>
              <span className="block text-xs text-sage-500">{t.community.stories.outcomes[r.outcome] ?? r.outcome}</span>
            </span>
          ),
        },
        { label: a.quote, render: (r) => <span className="line-clamp-2 max-w-xs">{r.quote}</span> },
        {
          label: a.consent,
          render: (r) =>
            r.consentWithdrawnAt ? (
              <Badge tone="bad">{a.withdrawn}</Badge>
            ) : (
              <span>
                {r.consentSource === 'member_form' ? a.consentMember : a.consentStaff}
                <span className="block text-xs text-sage-500">{date(r.consentAt)}</span>
              </span>
            ),
        },
        {
          label: a.status,
          render: (r) => (
            <span className="flex flex-wrap gap-1">
              <Badge tone={tone(r.status)}>{a.statuses[r.status] ?? r.status}</Badge>
              {r.featured && <Badge tone="forest">{a.featured}</Badge>}
            </span>
          ),
        },
      ]}
      extra={(r, reload) =>
        r.consentWithdrawnAt ? null : (
          <div className="flex flex-wrap items-center gap-3">
            <UploadButton path={`/admin/stories/${r.id}/photo`} label={a.upload} accept="image/jpeg,image/png,image/webp" onDone={reload} />
            {r.useProfilePhoto && <span className="text-sm text-sage-600">{a.profilePhoto}</span>}
            {r.consentNote && <p className="w-full text-xs text-sage-600">{r.consentNote}</p>}
          </div>
        )
      }
    />
  );
}
