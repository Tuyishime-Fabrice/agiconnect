import { t } from '@/i18n';
import { api, getPillars, requireMember } from '@/lib/server-api';
import { PageHeader } from '@/components/ui';
import { MentorForm, PhotoForm, ProfileForm, type Profile } from './forms';

export const metadata = { title: 'Profile' };

export default async function ProfilePage() {
  const me = await requireMember('/me/profile');
  const [p, pillars] = await Promise.all([api<Profile>('/me/profile'), getPillars()]);
  return (
    <div className="max-w-2xl">
      <PageHeader title={t.member.profile.title} intro={t.member.home.completeness(p.completeness)} actions={<a href={`/people/${me.id}`}>{t.member.profile.viewPublic}</a>} />
      <PhotoForm url={me.photoUrl} name={`${me.firstName} ${me.lastName}`} />
      <ProfileForm p={p} pillars={pillars.map((x) => ({ id: x.id, name: x.name }))} />
      {(p.careerStage === 'professional' || p.careerStage === 'senior' || p.mentorStatus !== 'none') && <MentorForm status={p.mentorStatus} topics={p.mentorTopics} cap={p.mentorMonthlyCap} listed={!!p.directoryVisible} />}
    </div>
  );
}
