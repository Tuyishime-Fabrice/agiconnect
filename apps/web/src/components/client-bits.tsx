'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Icon } from './icons';
import { cx } from './ui';
import { t } from '@/i18n';
import { call } from '@/lib/client-api';

/** On www.example.com or learn.example.com, a preference is shared by both (AGI Learn has its own subdomain). */
export function sharedCookieDomain(): string {
  const m = window.location.hostname.match(/^(?:www|learn)\.(.+\..+)$/);
  return m ? `; domain=.${m[1]}` : '';
}

export function setCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax${sharedCookieDomain()}`;
}

/**
 * Low-data mode switch. Also switches it on for slow connections or Data Saver the first time.
 * "pill" is the compact header button (member bar); "menu" is a full-width row for the public menus.
 */
export function LowDataToggle({ on, variant = 'pill' }: { on: boolean; variant?: 'pill' | 'menu' | 'light' }) {
  const router = useRouter();
  useEffect(() => {
    if (document.cookie.includes('agi_lowdata=')) return;
    const c = (navigator as Navigator & { connection?: { effectiveType?: string; saveData?: boolean } }).connection;
    if (c && (c.saveData || ['slow-2g', '2g'].includes(c.effectiveType ?? ''))) {
      setCookie('agi_lowdata', '1');
      router.refresh();
    }
  }, [router]);
  const toggle = () => {
    setCookie('agi_lowdata', on ? '0' : '1');
    // A full reload: a refresh keeps the root layout (and the images and motion already loaded) as they were.
    window.location.reload();
  };
  if (variant === 'light') {
    // AGI Learn's profile menu: forest text on white.
    return (
      <button type="button" onClick={toggle} aria-pressed={on} className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm font-semibold text-forest-500 hover:bg-forest-50">
        <span>
          <span className="block">{t.common.lowData}</span>
          <span className="block text-xs font-medium text-sage-600">{t.common.lowDataHint}</span>
        </span>
        <span aria-hidden="true" className={cx('shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-bold', on ? 'border-green-600 bg-green-600 text-white' : 'border-forest-200 text-sage-700')}>
          {on ? t.common.on : t.common.off}
        </span>
      </button>
    );
  }
  if (variant === 'menu') {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-pressed={on}
        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left text-sm font-semibold text-white/90 hover:bg-white/10 hover:text-white"
      >
        <span>
          <span className="block">{t.common.lowData}</span>
          <span className="block text-xs font-medium text-white/75">{t.common.lowDataHint}</span>
        </span>
        <span aria-hidden="true" className={cx('shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-bold', on ? 'border-terracotta-500 bg-terracotta-500 text-forest-500' : 'border-white/40 text-white/85')}>
          {on ? t.common.on : t.common.off}
        </span>
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      title={t.common.lowDataToggle(on)}
      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg hover:bg-white/10"
    >
      <span className="sr-only">{t.common.lowDataToggle(on)}</span>
      <span aria-hidden="true" className={cx('rounded-full border px-2 py-0.5 text-[11px] font-bold', on ? 'border-terracotta-500 bg-terracotta-500 text-forest-500' : 'border-white/40 text-white/85')}>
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
    <nav aria-label="Member" className="fixed inset-x-2 bottom-2 z-30 rounded-[1.75rem] border border-white/10 bg-ink/95 p-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] shadow-[0_18px_40px_-18px_rgba(15,46,37,0.7)] backdrop-blur lg:bottom-auto lg:left-2 lg:right-auto lg:top-24 lg:w-[4.75rem] lg:pb-1">
      <ul className="grid grid-cols-5 gap-1 lg:grid-cols-1">
        {memberItems.map((i) => {
          const active = path === i.href || (i.href !== '/home' && path.startsWith(i.href));
          return (
            <li key={i.href}>
              <Link href={i.href} aria-current={active ? 'page' : undefined} className={cx('flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-3xl text-[10px] font-semibold no-underline transition-colors hover:no-underline', active ? 'bg-terracotta-500 text-forest-900 hover:text-forest-900' : 'text-white/75 hover:bg-white/10 hover:text-white')}>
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

/** Closes the header dropdowns on Escape, on a click outside them, or when another one opens. */
export function NavCloser() {
  useEffect(() => {
    const menus = () => [...document.querySelectorAll<HTMLDetailsElement>('details[data-nav-menu][open]')];
    const onClick = (e: MouseEvent) => menus().forEach((d) => !d.contains(e.target as Node) && d.removeAttribute('open'));
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const open = menus();
      open.forEach((d) => d.removeAttribute('open'));
      open[0]?.querySelector('summary')?.focus();
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);
  return null;
}
