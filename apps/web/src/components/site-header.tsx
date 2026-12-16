import Link from 'next/link';
import { Icon, Mark } from './icons';
import { LowDataToggle, SignOutButton } from './client-bits';
import { Star } from './brand';
import { t } from '@/i18n';
import type { Me } from '@/lib/types';

const leftLinks = [
  { href: '/about', label: t.nav.public.about },
  { href: '/membership', label: t.nav.public.membership },
  { href: '/pillars', label: t.nav.public.pillars },
];
const rightLinks = [
  { href: '/events', label: t.nav.public.events },
  { href: '/opportunities', label: t.nav.public.opportunities },
];
const moreLinks = [
  { href: '/partners', label: t.nav.public.partners },
  { href: '/news', label: t.nav.public.insights },
  { href: '/library', label: t.nav.public.library },
  { href: '/circles', label: t.nav.public.circles },
  { href: '/contact', label: t.nav.public.contact },
  { href: '/verify', label: t.nav.public.verify },
];
const allPublic = [...leftLinks, ...rightLinks, ...moreLinks];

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
      <Mark size={34} />
      <span className="font-display text-[15px] font-extrabold leading-none tracking-tight">
        AGI<span className="hidden font-semibold text-gold-400 min-[380px]:inline"> Community</span>
      </span>
    </Link>
  );
}

/** Floating rounded navigation bar. Public visitors get the logo in the centre with links on either side. */
export function SiteHeader({ me, lowData, unread }: { me: Me | null; lowData: boolean; unread: number }) {
  return (
    <header className="sticky top-0 z-40 px-2 pt-2 sm:px-4 sm:pt-3">
      {/* The blur is dropped while a menu is open: a backdrop filter would trap the full-screen phone menu inside the bar. */}
      <div className="mx-auto max-w-6xl rounded-full border border-white/10 bg-ink/95 text-white shadow-[0_12px_40px_-18px_rgba(11,17,31,0.7)] backdrop-blur has-[details[open]]:[backdrop-filter:none]">
        {me ? <MemberBar me={me} lowData={lowData} unread={unread} /> : <PublicBar lowData={lowData} />}
      </div>
      {lowData && (
        <p className="mx-auto mt-2 max-w-6xl rounded-full bg-gold-500 px-4 py-1 text-center text-xs font-semibold text-navy-900">
          {t.common.lowDataOn}
        </p>
      )}
    </header>
  );
}

function PublicBar({ lowData }: { lowData: boolean }) {
  return (
    <div className="relative grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 sm:px-3">
      {/* Left: links on wide screens */}
      <div className="flex items-center">
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-0.5">
            {leftLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={navLink}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <Logo href="/" />

      <div className="flex items-center justify-end gap-0.5">
        <nav aria-label="More" className="hidden lg:block">
          <ul className="flex items-center gap-0.5">
            {rightLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={navLink}>
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              {/* No-JavaScript dropdown */}
              <details className="group relative">
                <summary className={`${navLink} cursor-pointer list-none gap-1`}>
                  {t.nav.more}
                  <Icon
                    name="chevron"
                    size={16}
                    className="rotate-90 transition-transform group-open:-rotate-90"
                  />
                </summary>
                <ul className="absolute right-0 top-12 w-60 rounded-3xl border border-white/10 bg-ink p-2 shadow-2xl">
                  {moreLinks.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        className="block rounded-2xl px-4 py-3 text-sm font-semibold text-white/90 no-underline hover:bg-white/10 hover:text-white hover:no-underline"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                  <li className="mt-1 border-t border-white/10 pt-1">
                    <LowDataToggle on={lowData} variant="menu" />
                  </li>
                </ul>
              </details>
            </li>
          </ul>
        </nav>
        <Link href="/login" className={`${navLink} whitespace-nowrap`}>
          {t.common.signIn}
        </Link>
        <Link
          href="/join"
          className="btn-pill btn-gold hidden !min-h-10 whitespace-nowrap !px-4 text-sm lg:inline-flex"
        >
          {t.common.joinFree}
        </Link>
        <MobileMenu lowData={lowData} />
      </div>
    </div>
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
            {allPublic.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="font-display block py-2 text-2xl font-bold text-white no-underline hover:text-gold-300 hover:no-underline"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-8 grid gap-3">
          <Link href="/join" className="btn-pill btn-gold">
            {t.common.joinFree}
          </Link>
          <Link href="/login" className="btn-pill btn-outline-light">
            {t.common.signIn}
          </Link>
        </div>
        <div className="-mx-4 mt-6 border-t border-white/10 pt-4">
          <LowDataToggle on={lowData} variant="menu" />
        </div>
        <Star className="absolute right-8 top-44 size-8 text-gold-500" />
      </div>
    </details>
  );
}

function MemberBar({ me, lowData, unread }: { me: Me; lowData: boolean; unread: number }) {
  return (
    <div className="flex h-16 items-center gap-2 px-3">
      <Logo href="/home" />
      <div className="ml-auto flex items-center gap-1">
        <LowDataToggle on={lowData} />
        <Link
          href="/notifications"
          className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-white hover:bg-white/10"
          aria-label={unread ? `${t.member.notifications.title} (${unread})` : t.member.notifications.title}
        >
          <Icon name="bell" size={22} />
          {unread > 0 && (
            <span className="absolute right-1.5 top-1.5 min-w-5 rounded-full bg-gold-500 px-1 text-center text-[11px] font-bold text-navy-900">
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

/** Gold footer with a large curved top. Navy text on gold. */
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
    <footer className="on-gold relative z-10 mt-16">
      <div className="curve-t bg-gold-500 text-navy-900">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 pb-12 pt-14 md:grid-cols-[1.3fr_1fr_1fr_1fr] md:pt-20">
          <div>
            <div className="flex items-center gap-3">
              <Mark size={44} />
              <span className="font-display text-xl font-extrabold leading-tight">{t.common.brand}</span>
            </div>
            <p className="mt-4 max-w-xs text-sm font-semibold">{t.common.tagline}</p>
            <p className="mt-2 text-sm">{t.nav.footer.company}</p>
            {!signedIn && (
              <div className="mt-5 flex flex-wrap gap-2">
                <Link href="/join" className="btn-pill btn-navy !min-h-10 text-sm">
                  {t.common.joinFree}
                </Link>
                <Link href="/login" className="btn-pill btn-outline-navy !min-h-10 text-sm">
                  {t.common.signIn}
                </Link>
              </div>
            )}
          </div>
          {cols.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className="font-display text-sm font-extrabold uppercase tracking-wide text-navy-900">
                {c.title}
              </h2>
              <ul className="mt-3 space-y-2 text-sm">
                {c.links.map(([h, l]) => (
                  <li key={h}>
                    <Link href={h} className="font-medium text-navy-900 underline-offset-4 hover:underline">
                      {l}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="bg-ink px-6 py-4 text-center text-xs text-white/75">{t.nav.footer.rights(year)}</div>
    </footer>
  );
}
