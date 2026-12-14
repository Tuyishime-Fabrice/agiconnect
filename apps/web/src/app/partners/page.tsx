import { t } from '@/i18n';
import { api } from '@/lib/server-api';
import { Card, Empty, LinkButton, PageHeader } from '@/components/ui';

export const metadata = { title: 'Partners' };

export default async function Partners() {
  const list = await api<{ name: string; slug: string; types: string[]; website: string | null; logoUrl: string | null }[]>('/partners');
  const p = t.pub.partners;
  return (
    <>
      <PageHeader title={p.title} intro={p.intro} actions={<LinkButton href="/contact?topic=partnership" variant="secondary">{p.become}</LinkButton>} />
      {list.length ? (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {list.map((o) => (
            <Card as="li" key={o.slug} className="flex flex-col items-center justify-center gap-2 text-center">
              {o.logoUrl && <img src={o.logoUrl} alt="" className="keep h-12 w-auto" loading="lazy" />}
              {o.website ? (
                <a href={o.website} rel="noopener noreferrer" className="font-semibold">
                  {o.name}
                </a>
              ) : (
                <span className="font-semibold">{o.name}</span>
              )}
            </Card>
          ))}
        </ul>
      ) : (
        <Empty title={p.empty} />
      )}
    </>
  );
}
