import { t } from '@/i18n';
import { api } from '@/lib/server-api';
import { Card, Empty, LinkButton } from '@/components/ui';
import { PageHero } from '@/components/page-hero';

export const metadata = { title: 'Partners' };

export default async function Partners() {
  const list = await api<{ name: string; slug: string; types: string[]; website: string | null; logoUrl: string | null }[]>('/partners');
  const p = t.pub.partners;
  return (
    <>
      <PageHero
        tone="terracotta"
        eyebrow={t.pub.heroes.partners.eyebrow}
        title={t.pub.heroes.partners.title}
        highlight={t.pub.heroes.partners.highlight}
        intro={p.intro}
        size="sm"
        actions={
          <LinkButton href="/contact?topic=partnership" variant="forest">
            {p.become}
          </LinkButton>
        }
      />
      {list.length ? (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-4" data-stagger>
          {list.map((o) => (
            <Card as="li" key={o.slug} className="lift flex min-h-36 flex-col items-center justify-center gap-3 text-center">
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
