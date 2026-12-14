import Link from 'next/link';
import { Icon, Mark } from './icons';
import { LowDataToggle, SignOutButton } from './client-bits';
import { t } from '@/i18n';
import type { Me } from '@/lib/types';

const publicLinks = [
  { href: '/about', label: t.nav.public.about },
  { href: '/membership', label: t.nav.public.membership },
  { href: '/pillars', label: t.nav.public.pillars },
  { href: '/events', label: t.nav.public.events },
  { href: '/opportunities', label: t.nav.public.opportunities },
  { href: '/partners', label: t.nav.public.partners },
  { href: '/news', label: t.nav.public.insights },
];

export function SiteHeader({ me, lowData, unread }: { me: Me | null; lowData: boolean; unread: number }) {
  return (
    <header className="sticky top-0 z-40 bg-navy-500 text-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
        <Link href={me ? '/home' : '/'} className="flex items-center gap-2 text-white no-underline hover:no-underline">
          <Mark size={36} />
          <span className="whitespace-nowrap text-lg font-bold leading-none">
            AGI <span className="hidden font-semibold text-blue-200 min-[400px]:inline">Community</span>
          </span>
        </Link>
        {!me && (
          <nav aria-label="Main" className="ml-6 hidden lg:block">
            <ul className="flex gap-1">
              {publicLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="rounded-md px-3 py-2 text-sm font-semibold text-white/90 no-underline hover:bg-white/10 hover:no-underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <div className="ml-auto flex items-center gap-1">
          <LowDataToggle on={lowData} />
          {me ? (
            <>
              <Link href="/notifications" className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-white hover:bg-white/10" aria-label={unread ? `${t.member.notifications.title} (${unread})` : t.member.notifications.title}>
                <Icon name="bell" size={22} />
                {unread > 0 && <span className="absolute right-1.5 top-1.5 min-w-5 rounded-full bg-gold-500 px-1 text-center text-[11px] font-bold text-navy-500">{unread > 9 ? '9+' : unread}</span>}
              </Link>
              {me.isStaff && (
                <Link href="/admin" className="hidden min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-white no-underline hover:bg-white/10 hover:no-underline sm:inline-flex">
                  {t.nav.admin.title}
                </Link>
              )}
              <SignOutButton className="hidden min-h-11 rounded-lg px-3 text-sm font-semibold text-white hover:bg-white/10 sm:inline-flex sm:items-center" />
            </>
          ) : (
            <>
              <Link href="/login" className="inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-3 text-sm font-semibold text-white no-underline hover:bg-white/10 hover:no-underline">
                {t.common.signIn}
              </Link>
              <Link href="/join" className="hidden min-h-11 items-center rounded-lg bg-blue-500 px-4 text-sm font-semibold text-white no-underline hover:bg-blue-600 hover:no-underline sm:inline-flex">
                {t.common.joinFree}
              </Link>
              {/* No-JavaScript menu for phones */}
              <details className="relative lg:hidden">
                <summary className="inline-flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center rounded-lg hover:bg-white/10" aria-label={t.common.menu}>
                  <Icon name="menu" size={24} />
                </summary>
                <nav aria-label="Main" className="absolute right-0 top-12 w-64 rounded-xl bg-white p-2 text-navy-500 shadow-xl">
                  <ul>
                    {[...publicLinks, { href: '/contact', label: t.nav.public.contact }, { href: '/join', label: t.common.joinFree }].map((l) => (
                      <li key={l.href}>
                        <Link href={l.href} className="block rounded-lg px-3 py-3 font-semibold text-navy-500 no-underline hover:bg-slate-50 hover:no-underline">
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              </details>
            </>
          )}
        </div>
      </div>
      {lowData && <p className="bg-gold-500 px-4 py-1 text-center text-xs font-semibold text-navy-500">{t.common.lowDataOn}</p>}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 bg-navy-500 text-white/85">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div>
          <div className="flex items-center gap-2">
            <Mark size={32} />
            <span className="font-bold text-white">{t.common.brand}</span>
          </div>
          <p className="mt-3 text-sm italic text-green-200">{t.common.tagline}</p>
          <p className="mt-2 text-sm">{t.nav.footer.company}</p>
        </div>
        <nav aria-label="Footer">
          <ul className="space-y-2 text-sm">
            {[
              ['/about', t.nav.public.about],
              ['/membership', t.nav.public.membership],
              ['/library', t.nav.public.library],
              ['/circles', t.nav.public.circles],
              ['/contact', t.nav.public.contact],
              ['/verify', t.nav.public.verify],
            ].map(([h, l]) => (
              <li key={h}>
                <Link href={h} className="text-white/85">
                  {l}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label={t.nav.footer.legal}>
          <ul className="space-y-2 text-sm">
            {[
              ['/legal/terms', t.nav.footer.terms],
              ['/legal/privacy', t.nav.footer.privacy],
              ['/legal/code-of-conduct', t.nav.footer.conduct],
              ['/legal/refunds', t.nav.footer.refunds],
            ].map(([h, l]) => (
              <li key={h}>
                <Link href={h} className="text-white/85">
                  {l}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
