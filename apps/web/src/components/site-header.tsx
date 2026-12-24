import type React from 'react';
import Link from 'next/link';
import { Icon, Mark } from './icons';
import { LowDataToggle, NavCloser, SignOutButton } from './client-bits';
import { Star } from './brand';
import { NewsletterForm } from './newsletter-form';
import { t } from '@/i18n';
import type { Me } from '@/lib/types';
import { learnUrl } from '@/lib/learn-urls';

type NavLink = { href: string; label: string };
type NavGroup = { label: string; links: NavLink[] };
const pub = t.nav.public;
const g = t.nav.groups;

/** Public navigation (owner's structure): a few top-level items, with the rest grouped under short menus. */
const topLinks: NavLink[] = [
  { href: '/about', label: pub.about },
  { href: '/membership', label: pub.membership },
];
const groups: NavGroup[] = [
  {
    label: pub.opportunities,
    links: [
      { href: '/opportunities/remote-jobs', label: g.opportunities.remoteJobs },
      { href: '/opportunities/internships', label: g.opportunities.internships },
      { href: '/opportunities/scholarships', label: g.opportunities.scholarships },
      { href: '/opportunities', label: g.opportunities.all },
    ],
  },
  {
    label: pub.events,
    links: [
      { href: '/events/webinars', label: g.events.webinars },
      { href: '/events/hackathons', label: g.events.hackathons },
      { href: '/events', label: g.events.all },
    ],
  },
  {
    label: t.nav.learn,
    links: [
      { href: learnUrl('/'), label: t.learn.courses.eyebrow },
      { href: '/library', label: pub.library },
      { href: '/circles', label: pub.circles },
      { href: '/mentorship', label: t.community.mentorship.eyebrow },
    ],
  },
  {
    label: t.nav.more,
    links: [
      { href: '/pillars', label: pub.pillars },
      { href: '/partners', label: pub.partners },
      { href: '/news', label: pub.insights },
      { href: '/stories', label: t.community.stories.eyebrow },
      { href: '/contact', label: pub.contact },
      { href: '/verify', label: pub.verify },
    ],
  },
];

const navLink =
  'inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-white/90 no-underline hover:bg-white/10 hover:text-white hover:no-underline';
const navLinkWide = navLink.replace('inline-flex ', 'hidden sm:inline-flex ');

function Logo({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2 rounded-full text-white no-underline hover:no-underline"
      aria-label={t.common.brand}
    >
      <Mark size={30} />
      <span className="font-display text-[15px] font-extrabold leading-none tracking-tight">
        AGI<span className="hidden font-semibold text-terracotta-400 min-[380px]:inline"> Community</span>
      </span>
    </Link>
  );
}

/** Floating rounded navigation bar. The logo starts on the same left edge as the page content (.wrap). */
export function SiteHeader({ me, lowData, unread }: { me: Me | null; lowData: boolean; unread: number }) {
  return (
    <header className="wrap sticky top-0 z-40 pt-2 sm:pt-3">
      <NavCloser />
      {/* The blur is dropped while a menu is open: a backdrop filter would trap the full-screen phone menu inside the bar. */}
      <div className="-mx-3 rounded-card border border-white/10 bg-ink/95 text-white shadow-[0_12px_40px_-18px_rgba(15,46,37,0.7)] backdrop-blur has-[details[open]]:[backdrop-filter:none]">
        {me ? <MemberBar me={me} lowData={lowData} unread={unread} /> : <PublicBar lowData={lowData} />}
      </div>
      {lowData && (
        <p className="mt-2 rounded-full bg-terracotta-500 px-4 py-1 text-center text-xs font-semibold text-forest-900">
          {t.common.lowDataOn}
        </p>
      )}
    </header>
  );
}

function PublicBar({ lowData }: { lowData: boolean }) {
  return (
    <div className="flex h-16 items-center gap-1 px-[calc(0.75rem-1px)]">
      <Logo href="/" />
      <nav aria-label="Main" className="ml-4 hidden lg:block">
        <ul className="flex items-center gap-0.5">
          {topLinks.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className={navLink}>
                {l.label}
              </Link>
            </li>
          ))}
          {groups.map((grp, i) => (
            <li key={grp.label}>
              <NavMenu group={grp} alignRight={i === groups.length - 1}>
                {i === groups.length - 1 && (
                  <li className="mt-1 border-t border-white/10 pt-1">
                    <LowDataToggle on={lowData} variant="menu" />
                  </li>
                )}
              </NavMenu>
            </li>
          ))}
        </ul>
      </nav>
      <div className="ml-auto flex items-center gap-0.5">
        <Link href="/search" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-white hover:bg-white/10">
          <span className="sr-only">{t.community.search.open}</span>
          <Icon name="search" size={20} />
        </Link>
        <Link href="/login" className={`${navLink} whitespace-nowrap`}>
          {t.common.signIn}
        </Link>
        <Link href="/join" className="btn-pill btn-primary on-dark hidden !min-h-10 whitespace-nowrap !px-4 text-sm lg:inline-flex">
          {t.common.joinFree}
        </Link>
        <MobileMenu lowData={lowData} />
      </div>
    </div>
  );
}

/** A no-JavaScript dropdown (details/summary). NavCloser closes it on Escape or a click elsewhere. */
function NavMenu({ group, alignRight, children }: { group: NavGroup; alignRight?: boolean; children?: React.ReactNode }) {
  return (
    <details className="group relative" data-nav-menu>
      <summary className={`${navLink} cursor-pointer list-none gap-1`}>
        {group.label}
        <Icon name="chevron" size={16} className="rotate-90 transition-transform group-open:-rotate-90" />
      </summary>
      <ul className={`absolute top-12 w-60 rounded-3xl border border-white/10 bg-ink p-2 shadow-2xl ${alignRight ? 'right-0' : 'left-0'}`}>
        {group.links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="block rounded-2xl px-4 py-3 text-sm font-semibold text-white/90 no-underline hover:bg-white/10 hover:text-white hover:no-underline">
              {l.label}
            </Link>
          </li>
        ))}
        {children}
      </ul>
    </details>
  );
}

/** Full-screen menu on phones. Built on details/summary so it works before (and without) JavaScript. */
function MobileMenu({ lowData }: { lowData: boolean }) {
  return (
    <details className="group lg:hidden">
      <summary className="relative z-[60] inline-flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center rounded-full text-white hover:bg-white/10">
        <span className="sr-only group-open:hidden">{t.nav.menuOpen}</span>
        <span className="sr-only hidden group-open:inline">{t.nav.menuClose}</span>
        <span className="group-open:hidden">
          <Icon name="menu" size={24} />
        </span>
        <span className="hidden group-open:inline">
          <Icon name="x" size={24} />
        </span>
      </summary>
      <div className="dark-section glow fixed inset-0 z-50 overflow-y-auto px-6 pb-10 pt-24">
        <nav aria-label="Main">
          <ul className="space-y-1">
            {topLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="font-display block py-2 text-2xl font-bold text-white no-underline hover:text-terracotta-300 hover:no-underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          {groups.map((grp) => (
            <div key={grp.label} className="mt-6">
              <p className="eyebrow text-terracotta-300">{grp.label}</p>
              <ul className="mt-1">
                {grp.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="block py-2 text-lg font-semibold text-white no-underline hover:text-terracotta-300 hover:no-underline">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="mt-8 grid gap-3">
          <Link href="/join" className="btn-pill btn-primary">
            {t.common.joinFree}
          </Link>
          <Link href="/login" className="btn-pill btn-outline-light">
            {t.common.signIn}
          </Link>
        </div>
        <div className="-mx-4 mt-6 border-t border-white/10 pt-4">
          <LowDataToggle on={lowData} variant="menu" />
        </div>
        <Star className="absolute right-8 top-44 size-8 text-terracotta-500" />
      </div>
    </details>
  );
}

function MemberBar({ me, lowData, unread }: { me: Me; lowData: boolean; unread: number }) {
  return (
    <div className="flex h-16 items-center gap-2 px-[calc(0.75rem-1px)]">
      <Logo href="/home" />
      <div className="ml-auto flex items-center gap-1">
        <LowDataToggle on={lowData} />
        <Link href="/search" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-white hover:bg-white/10">
          <span className="sr-only">{t.community.search.open}</span>
          <Icon name="search" size={22} />
        </Link>
        <Link
          href="/notifications"
          className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-white hover:bg-white/10"
        >
          <span className="sr-only">{unread ? `${t.member.notifications.title} (${unread})` : t.member.notifications.title}</span>
          <Icon name="bell" size={22} />
          {unread > 0 && (
            <span aria-hidden="true" className="absolute right-1.5 top-1.5 min-w-5 rounded-full bg-terracotta-500 px-1 text-center text-[11px] font-bold text-forest-900">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </Link>
        {me.isStaff && (
          <Link href="/admin" className={navLinkWide}>
            {t.nav.admin.title}
          </Link>
        )}
        <SignOutButton className={navLinkWide} />
      </div>
    </div>
  );
}

/** Terracotta footer with a large curved top. Forest text on terracotta (never white). */
export function SiteFooter({ signedIn = false }: { signedIn?: boolean }) {
  const year = new Date().getFullYear();
  const cols: { title: string; links: [string, string][] }[] = [
    {
      title: t.nav.footer.explore,
      links: [
        ['/about', t.nav.public.about],
        ['/membership', t.nav.public.membership],
        ['/pillars', t.nav.public.pillars],
        ['/events', t.nav.public.events],
        ['/opportunities', t.nav.public.opportunities],
      ],
    },
    {
      title: t.nav.footer.community,
      links: [
        ['/partners', t.nav.public.partners],
        ['/news', t.nav.public.insights],
        [learnUrl('/'), t.learn.courses.eyebrow],
        ['/library', t.nav.public.library],
        ['/circles', t.nav.public.circles],
        ['/contact', t.nav.public.contact],
        ['/verify', t.nav.public.verify],
      ],
    },
    {
      title: t.nav.footer.legal,
      links: [
        ['/legal/terms', t.nav.footer.terms],
        ['/legal/privacy', t.nav.footer.privacy],
        ['/legal/code-of-conduct', t.nav.footer.conduct],
        ['/legal/refunds', t.nav.footer.refunds],
      ],
    },
  ];
  return (
    <footer className="on-terracotta relative z-10 mt-16">
      <div className="curve-t bg-terracotta-500 text-forest-900">
        {/* "Paid plans open soon" buttons link here, so visitors can ask to hear when they open. */}
        <div id="stay-informed" className="wrap grid scroll-mt-24 gap-6 border-b border-forest-900/15 pb-10 pt-14 md:pt-20 lg:grid-cols-[1fr_1.6fr] lg:gap-12">
          <div>
            <h2 className="font-display text-2xl font-extrabold">{t.site.newsletter.footerTitle}</h2>
            <p className="mt-2 max-w-sm text-sm">{t.site.newsletter.body}</p>
          </div>
          <NewsletterForm tone="terracotta" source="footer" />
        </div>
        <div className="wrap grid gap-10 pb-12 pt-10 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-3">
              <Mark size={40} tone="terracotta" />
              <span className="font-display text-xl font-extrabold leading-tight">{t.common.brand}</span>
            </div>
            <p className="mt-4 max-w-xs text-sm font-semibold">{t.common.tagline}</p>
            <p className="mt-2 text-sm">{t.nav.footer.company}</p>
            {!signedIn && (
              <div className="mt-5 flex flex-wrap gap-2">
                <Link href="/join" className="btn-pill btn-forest !min-h-10 text-sm">
                  {t.common.joinFree}
                </Link>
                <Link href="/login" className="btn-pill btn-outline-forest !min-h-10 text-sm">
                  {t.common.signIn}
                </Link>
              </div>
            )}
          </div>
          {cols.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className="font-display text-sm font-extrabold uppercase tracking-wide text-forest-900">
                {c.title}
              </h2>
              <ul className="mt-3 space-y-2 text-sm">
                {c.links.map(([h, l]) => (
                  <li key={h}>
                    <Link href={h} className="font-medium text-forest-900 underline-offset-4 hover:underline">
                      {l}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="bg-ink px-4 py-4 text-center text-xs text-white/75">{t.nav.footer.rights(year)}</div>
    </footer>
  );
}
