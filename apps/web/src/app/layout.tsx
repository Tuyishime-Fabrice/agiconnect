import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import './globals.css';
import { SiteFooter, SiteHeader } from '@/components/site-header';
import { MemberNav, ServiceWorker } from '@/components/client-bits';
import { getMe, apiOrNull } from '@/lib/server-api';
import { t } from '@/i18n';

export const metadata: Metadata = {
  title: { default: t.common.brand, template: `%s | ${t.common.brand}` },
  description: t.pub.home.heroBody,
  applicationName: t.common.brandShort,
  manifest: '/manifest.webmanifest',
  icons: { icon: '/mark.svg', apple: '/apple-touch-icon.png' },
};

export const viewport: Viewport = { themeColor: '#16213E', width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const me = await getMe();
  const pref = jar.get('agi_lowdata')?.value;
  const lowData = pref ? pref === '1' : !!me?.lowDataMode;
  const unread = me ? ((await apiOrNull<{ unread: number }>('/me/notifications/unread'))?.unread ?? 0) : 0;
  const memberShell = !!me && me.onboarded;
  return (
    <html lang="en" className={lowData ? 'low-data' : undefined}>
      <body className={memberShell ? 'pb-20 lg:pb-0 lg:pl-20' : undefined}>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-3">
          {t.common.skipToContent}
        </a>
        <SiteHeader me={me} lowData={lowData} unread={unread} />
        <main id="main" className="mx-auto min-h-[60vh] max-w-6xl px-4 py-6 sm:py-8">
          {children}
        </main>
        <SiteFooter />
        {memberShell && <MemberNav />}
        <ServiceWorker />
      </body>
    </html>
  );
}
