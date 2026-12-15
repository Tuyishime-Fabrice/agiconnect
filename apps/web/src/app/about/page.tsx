import { Prose } from '@/components/prose';
import { apiPage } from '@/lib/server-api';
import { PageHero } from '@/components/page-hero';
import { Asterisk } from '@/components/brand';
import { t } from '@/i18n';

export const metadata = { title: 'About' };

export default async function About() {
  const page = await apiPage<{ title: string; body: string }>('/pages/about');
  const words = t.pub.home.marquee;
  return (
    <>
      <PageHero
        eyebrow={t.pub.heroes.about.eyebrow}
        title={page.title}
        highlight="AGI Community"
        intro={t.common.tagline}
        asideOnPhones={false}
        aside={
          <ul className="space-y-3">
            {words.map((w, n) => (
              <li key={w} className={`display flex items-center gap-4 rounded-full px-6 py-5 text-lg ${n === 1 ? 'bg-gold-500 text-navy-900 lg:ml-10' : 'glass text-white'} ${n === 2 ? 'lg:ml-20' : ''}`}>
                <Asterisk className={`size-6 shrink-0 ${n === 1 ? 'text-navy-900' : 'text-gold-500'}`} />
                {w}
              </li>
            ))}
          </ul>
        }
      />
      <div className="mx-auto max-w-3xl rounded-[2rem] border border-navy-100/70 bg-white p-6 sm:p-12">
        <Prose html={page.body} />
      </div>
    </>
  );
}
