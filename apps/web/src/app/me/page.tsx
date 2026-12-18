import Link from 'next/link';
import { t } from '@/i18n';
import { api, requireMember } from '@/lib/server-api';
import { Badge, LinkButton } from '@/components/ui';
import { Icon } from '@/components/icons';
import { SignOutButton } from '@/components/client-bits';
import { Avatar } from '@/components/avatar';

export const metadata = { title: 'Me' };

const groups: { items: [string, string, string][] }[] = [
  { items: [['profile', '/me/profile', 'user'], ['membership', '/me/membership', 'award'], ['receipts', '/me/receipts', 'receipt'], ['verification', '/me/verification', 'graduation']] },
  { items: [['certificates', '/me/certificates', 'award'], ['points', '/me/points', 'chart'], ['saved', '/me/saved', 'bookmark'], ['submissions', '/me/submissions', 'briefcase'], ['events', '/me/events', 'calendar'], ['circles', '/me/circles', 'circle'], ['introductions', '/me/introductions', 'users'], ['stories', '/me/stories', 'heart']] },
  { items: [['notifications', '/notifications', 'bell'], ['settings', '/me/settings', 'settings'], ['security', '/me/settings/security', 'lock'], ['privacy', '/me/privacy', 'shield']] },
];

export default async function Me() {
  const me = await requireMember('/me');
  const tiers = await api<{ key: string; name: string }[]>('/tiers');
  const tier = tiers.find((x) => x.key === me.tierKey);
  const m = t.member.me;
  return (
    <div className="max-w-2xl">
      <div className="dark-section glow curve relative mb-6 flex items-center gap-4 overflow-hidden p-6 sm:p-8">
        <span className="rounded-full bg-terracotta-500 p-1">
          <Avatar name={`${me.firstName} ${me.lastName}`} url={me.photoUrl} size={72} />
        </span>
        <div className="min-w-0">
          <h1 className="display truncate text-xl text-white sm:text-2xl">
            {me.firstName} {me.lastName}
          </h1>
          <p className="mb-2 truncate text-sm text-white/75">{me.email}</p>
          {tier && <Badge tone={me.isPaid ? 'green' : 'neutral'}>{m.plan(tier.name)}</Badge>}
        </div>
      </div>
      {me.isStaff && (
        <LinkButton href="/admin" variant="forest" className="mb-6 w-full">
          {m.admin}
        </LinkButton>
      )}
      {groups.map((g, i) => (
        <ul key={i} className="mb-4 divide-y divide-forest-100/70 overflow-hidden rounded-3xl border border-forest-100/70 bg-white">
          {g.items.map(([key, href, icon]) => (
            <li key={key}>
              <Link href={href} className="group flex min-h-14 items-center gap-3 px-5 font-semibold text-forest-500 no-underline transition-colors hover:bg-paper hover:no-underline">
                <span className="inline-flex size-9 items-center justify-center rounded-full bg-forest-50 text-green-700 transition-colors group-hover:bg-terracotta-500 group-hover:text-forest-900">
                  <Icon name={icon} size={18} />
                </span>
                {m.sections[key]}
                <Icon name="chevron" size={18} className="ml-auto text-sage-500" />
              </Link>
            </li>
          ))}
        </ul>
      ))}
      <SignOutButton className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-forest-100 bg-white font-bold text-red-700 hover:border-red-600" />
    </div>
  );
}
