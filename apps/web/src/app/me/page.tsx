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
  { items: [['certificates', '/me/certificates', 'award'], ['points', '/me/points', 'chart'], ['saved', '/me/saved', 'bookmark'], ['submissions', '/me/submissions', 'briefcase'], ['events', '/me/events', 'calendar'], ['circles', '/me/circles', 'circle'], ['introductions', '/me/introductions', 'users']] },
  { items: [['notifications', '/notifications', 'bell'], ['settings', '/me/settings', 'settings'], ['security', '/me/settings/security', 'lock'], ['privacy', '/me/privacy', 'shield']] },
];

export default async function Me() {
  const me = await requireMember('/me');
  const tiers = await api<{ key: string; name: string }[]>('/tiers');
  const tier = tiers.find((x) => x.key === me.tierKey);
  const m = t.member.me;
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 flex items-center gap-4">
        <Avatar name={`${me.firstName} ${me.lastName}`} url={me.photoUrl} size={64} />
        <div>
          <h1 className="text-2xl font-bold">
            {me.firstName} {me.lastName}
          </h1>
          <p className="text-sm text-slate-600">{me.email}</p>
          {tier && <Badge tone={me.isPaid ? 'green' : 'neutral'}>{m.plan(tier.name)}</Badge>}
        </div>
      </div>
      {me.isStaff && (
        <LinkButton href="/admin" variant="navy" className="mb-6 w-full">
          {m.admin}
        </LinkButton>
      )}
      {groups.map((g, i) => (
        <ul key={i} className="mb-4 divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-100 bg-white">
          {g.items.map(([key, href, icon]) => (
            <li key={key}>
              <Link href={href} className="flex min-h-14 items-center gap-3 px-4 font-semibold text-navy-500 no-underline hover:bg-slate-50 hover:no-underline">
                <Icon name={icon} className="text-teal-600" />
                {m.sections[key]}
                <Icon name="chevron" size={18} className="ml-auto text-slate-400" />
              </Link>
            </li>
          ))}
        </ul>
      ))}
      <SignOutButton className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-slate-200 bg-white font-semibold text-terracotta-700" />
    </div>
  );
}
