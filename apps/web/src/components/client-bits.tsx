'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Icon } from './icons';
import { cx } from './ui';
import { t } from '@/i18n';
import { call } from '@/lib/client-api';

function setCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
}

/** Header toggle for low-data mode. Also switches it on for slow connections or Data Saver the first time. */
export function LowDataToggle({ on }: { on: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (document.cookie.includes('agi_lowdata=')) return;
    const c = (navigator as Navigator & { connection?: { effectiveType?: string; saveData?: boolean } }).connection;
    if (c && (c.saveData || ['slow-2g', '2g'].includes(c.effectiveType ?? ''))) {
      setCookie('agi_lowdata', '1');
      router.refresh();
    }
  }, [router]);
  return (
    <button
      type="button"
      onClick={() => {
        setCookie('agi_lowdata', on ? '0' : '1');
        router.refresh();
      }}
      aria-pressed={on}
      title={t.common.lowDataToggle(on)}
      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg hover:bg-white/10"
    >
      <span className="sr-only">{t.common.lowDataToggle(on)}</span>
      <span aria-hidden="true" className={cx('rounded-full border px-2 py-0.5 text-[11px] font-bold', on ? 'border-gold-500 bg-gold-500 text-navy-500' : 'border-white/40 text-white/85')}>
        {t.common.lowDataShort}
      </span>
    </button>
  );
}

const memberItems = [
  { href: '/home', label: t.nav.member.home, icon: 'home' },
  { href: '/opportunities', label: t.nav.member.opportunities, icon: 'briefcase' },
  { href: '/events', label: t.nav.member.events, icon: 'calendar' },
  { href: '/people', label: t.nav.member.people, icon: 'users' },
  { href: '/me', label: t.nav.member.me, icon: 'user' },
];

/** Five-item navigation: bottom bar on phones, left rail on wide screens (build prompt 3.2). */
export function MemberNav() {
  const path = usePathname();
  if (path.startsWith('/admin')) return null;
  return (
    <nav aria-label="Member" className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:inset-y-0 lg:left-0 lg:right-auto lg:top-16 lg:w-20 lg:border-r lg:border-t-0">
      <ul className="grid grid-cols-5 lg:grid-cols-1 lg:gap-2 lg:pt-4">
        {memberItems.map((i) => {
          const active = path === i.href || (i.href !== '/home' && path.startsWith(i.href));
          return (
            <li key={i.href}>
              <Link href={i.href} aria-current={active ? 'page' : undefined} className={cx('flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold no-underline hover:no-underline', active ? 'text-blue-600' : 'text-slate-500 hover:text-navy-500')}>
                <Icon name={i.icon} size={22} />
                {i.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SignOutButton({ className }: { className?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={className}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await call('POST', '/auth/logout');
        } finally {
          window.location.href = '/';
        }
      }}
    >
      {t.common.signOut}
    </button>
  );
}

export function ServiceWorker() {
  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
  }, []);
  return null;
}
