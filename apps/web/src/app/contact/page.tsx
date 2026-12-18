import { t } from '@/i18n';
import { Asterisk, Star } from '@/components/brand';
import { Icon } from '@/components/icons';
import { ContactForm } from './form';

export const metadata = { title: 'Contact' };

export default async function Contact({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams;
  const c = t.pub.contact;
  const h = t.pub.heroes.contact;
  return (
    <div className="grid max-w-5xl overflow-hidden rounded-[2rem] border border-forest-100/70 bg-white lg:grid-cols-[1fr_1.3fr]">
      <div className="dark-section glow relative overflow-hidden p-8 sm:p-10">
        <p className="eyebrow text-terracotta-300">{h.eyebrow}</p>
        <h1 className="display mt-3 text-3xl text-white sm:text-4xl">
          {c.title.split(' ').slice(0, -1).join(' ')} <span className="hl">{c.title.split(' ').slice(-1)}</span>
        </h1>
        <p className="mt-4 text-white/80">{c.intro}</p>
        <ul className="mt-8 space-y-3 text-sm">
          {c.topics.map((x) => (
            <li key={x.value} className="flex items-center gap-3 text-white/85">
              <span className="inline-flex size-6 items-center justify-center rounded-full bg-terracotta-500 text-forest-900">
                <Icon name="check" size={13} />
              </span>
              {x.label}
            </li>
          ))}
        </ul>
        <p className="mt-8 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white">
          <Icon name="clock" size={16} />
          {h.reply}
        </p>
        <Asterisk className="absolute -bottom-6 -right-6 size-28 text-terracotta-500/80" />
        <Star className="absolute right-10 top-10 size-5 text-terracotta-300" />
      </div>
      <div className="p-6 sm:p-10">
        <ContactForm topic={topic} />
      </div>
    </div>
  );
}
