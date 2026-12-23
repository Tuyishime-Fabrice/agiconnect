'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { t } from '@/i18n';
import { cx } from '../ui';

const n = t.nav.admin;
/** Each entry shows only when the role holds the permission the API checks for that screen. */
export const ADMIN_NAV: { href: string; label: string; perm: string }[] = [
  { href: '/admin', label: n.today, perm: 'admin.access' },
  { href: '/admin/members', label: n.members, perm: 'members.read' },
  { href: '/admin/verifications', label: n.verifications, perm: 'verification.review' },
  { href: '/admin/opportunities', label: n.opportunities, perm: 'opportunities.review' },
  { href: '/admin/events', label: n.events, perm: 'events.checkin' },
  { href: '/admin/circles', label: n.circles, perm: 'circles.manage' },
  // AGI Learn: staff with library rights, and instructors for the courses they teach. "a|b" means either permission.
  { href: '/admin/courses', label: t.learn.admin.nav, perm: 'library.manage|courses.teach' },
  { href: '/admin/grading', label: t.learn.admin.gradingNav, perm: 'library.manage|courses.teach' },
  { href: '/admin/library', label: n.library, perm: 'library.manage' },
  { href: '/admin/organisations', label: n.organisations, perm: 'organisations.manage' },
  { href: '/admin/payments', label: n.payments, perm: 'payments.read' },
  { href: '/admin/tiers', label: n.tiers, perm: 'members.manage' },
  { href: '/admin/sessions', label: t.benefits.admin.sessionsNav, perm: 'members.read' },
  { href: '/admin/announcements', label: n.announcements, perm: 'announcements.send' },
  { href: '/admin/reports', label: n.reports, perm: 'reports.read' },
  { href: '/admin/content', label: n.pages, perm: 'pages.manage' },
  { href: '/admin/team', label: n.team, perm: 'pages.manage' },
  { href: '/admin/faq', label: n.faq, perm: 'pages.manage' },
  { href: '/admin/stories', label: t.community.admin.storiesNav, perm: 'pages.manage' },
  { href: '/admin/newsletter', label: n.newsletter, perm: 'announcements.send' },
  { href: '/admin/imports', label: n.imports, perm: 'imports.run' },
  { href: '/admin/pillars', label: n.pillars, perm: 'pillars.manage' },
  { href: '/admin/moderation', label: n.moderation, perm: 'moderation.act' },
  { href: '/admin/inbox', label: n.inbox, perm: 'admin.access' },
  { href: '/admin/privacy', label: n.privacy, perm: 'privacy.requests' },
  { href: '/admin/messages', label: n.messages, perm: 'settings.manage' },
  { href: '/admin/system', label: n.system, perm: 'settings.manage' },
  { href: '/admin/settings', label: n.settings, perm: 'settings.manage' },
  { href: '/admin/audit', label: n.audit, perm: 'audit.read' },
  { href: '/admin/design', label: n.design, perm: 'admin.access' },
];

/** Scrolling chip row on phones, sidebar on wide screens. */
export function AdminNav({ permissions }: { permissions: string[] }) {
  const path = usePathname();
  const items = ADMIN_NAV.filter((i) => i.perm.split('|').some((p) => permissions.includes(p)));
  return (
    <nav aria-label={n.title} className="-mx-4 mb-4 overflow-x-auto px-4 lg:mx-0 lg:mb-0 lg:overflow-visible lg:px-0">
      <ul className="flex gap-2 whitespace-nowrap lg:flex-col lg:gap-0.5">
        {items.map((i) => {
          const active = i.href === '/admin' ? path === '/admin' : path.startsWith(i.href);
          return (
            <li key={i.href}>
              <Link
                href={i.href}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'block rounded-full px-4 py-2 text-sm font-semibold no-underline transition-colors hover:no-underline',
                  active
                    ? 'bg-forest-500 text-white hover:text-white lg:bg-terracotta-500 lg:text-forest-900 lg:hover:text-forest-900'
                    : 'border border-forest-100 bg-white text-sage-700 hover:bg-paper lg:border-transparent lg:bg-transparent lg:text-white/80 lg:hover:bg-white/10 lg:hover:text-white',
                )}
              >
                {i.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
