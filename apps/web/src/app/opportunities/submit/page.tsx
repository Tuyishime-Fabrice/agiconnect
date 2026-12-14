import { t } from '@/i18n';
import { getPillars, requireMember } from '@/lib/server-api';
import { PageHeader } from '@/components/ui';
import { SubmitForm } from './form';

export const metadata = { title: 'Share an opportunity' };

export default async function Submit() {
  await requireMember('/opportunities/submit');
  const pillars = await getPillars();
  return (
    <div className="max-w-2xl">
      <PageHeader title={t.member.submit.title} intro={t.member.submit.intro} />
      <SubmitForm pillars={pillars.map((p) => ({ id: p.id, name: p.name }))} />
    </div>
  );
}
