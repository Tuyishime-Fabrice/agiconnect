import { t } from '@/i18n';
import { api, getPillars, requireMember } from '@/lib/server-api';
import { PageHeader } from '@/components/ui';
import { MyStories, StoryForm, type MyStory } from './forms';

export const metadata = { title: t.community.stories.mine.title };

export default async function MyStoriesPage() {
  const me = await requireMember('/me/stories');
  const [data, pillars] = await Promise.all([api<{ consentText: string; items: MyStory[] }>('/me/stories'), getPillars()]);
  const m = t.community.stories.mine;
  return (
    <div className="grid max-w-2xl gap-8">
      <PageHeader title={m.title} intro={m.intro} />
      <StoryForm defaultName={`${me.firstName} ${me.lastName}`} consentText={data.consentText} pillars={pillars.map((p) => ({ id: p.id, name: p.name }))} hasPhoto={!!me.photoUrl} />
      <section aria-labelledby="my-stories">
        <h2 id="my-stories" className="display mb-4 text-xl">
          {m.yours}
        </h2>
        <MyStories items={data.items} />
      </section>
    </div>
  );
}
