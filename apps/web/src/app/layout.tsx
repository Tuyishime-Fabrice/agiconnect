import { BRAND } from '@agi/shared';
import type { Metadata, Viewport } from 'next';
import { cookies, headers } from 'next/headers';
import './globals.css';
import { body, display } from './fonts';
import { SiteFooter, SiteHeader } from '@/components/site-header';
import { MemberNav, ServiceWorker } from '@/components/client-bits';
import { Motion } from '@/components/motion';
import { getMe, apiOrNull } from '@/lib/server-api';
import { t } from '@/i18n';
import { siteUrl } from '@/lib/site-url';

export const metadata: Metadata = {
  // Link previews (WhatsApp, LinkedIn, X): absolute addresses, the brand image from opengraph-image.png.
  metadataBase: new URL(siteUrl()),
  title: { default: t.common.brand, template: `%s | ${t.common.brand}` },
  description: t.pub.home.heroBody,
  openGraph: { siteName: t.common.brand, type: 'website', locale: 'en_GB', title: t.common.brand, description: t.pub.home.heroBody },
  twitter: { card: 'summary_large_image' },
  applicationName: t.common.brandShort,
  manifest: '/manifest.webmanifest',
  icons: { icon: '/mark.svg', apple: '/apple-touch-icon.png' },
};

export const viewport: Viewport = { themeColor: BRAND.forest, width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const me = await getMe();
  const pref = jar.get('agi_lowdata')?.value;
  const lowData = pref ? pref === '1' : !!me?.lowDataMode;
  // AGI Learn (set by the middleware) has its own calm top bar, from app/learn/layout.tsx, and no scroll motion.
  const learn = (await headers()).get('x-agi-space') === 'learn';
  const unread = me && !learn ? ((await apiOrNull<{ unread: number }>('/me/notifications/unread'))?.unread ?? 0) : 0;
  const memberShell = !!me && me.onboarded && !learn;
  return (
    <html lang="en" className={[display.variable, body.variable, lowData ? 'low-data' : ''].filter(Boolean).join(' ')}>
      <body className={memberShell ? 'has-rail pb-24 lg:pb-0 lg:pl-24' : undefined}>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-3">
          {t.common.skipToContent}
        </a>
        {/* DEMO_MODE (a public demo, for example on Vercel): say so on every page, so nobody mistakes it for the real service. */}
        {process.env.DEMO_MODE === 'true' && (
          <p className="border-b border-terracotta-200 bg-terracotta-100 px-4 py-2 text-center text-sm font-semibold text-forest-500">{t.common.demoBanner}</p>
        )}
        {learn ? (
          children
        ) : (
          <>
            <SiteHeader me={me} lowData={lowData} unread={unread} />
            <main id="main" className="wrap min-h-[60vh] py-6 sm:py-8">
              {children}
            </main>
            <SiteFooter signedIn={!!me} />
          </>
        )}
        {memberShell && <MemberNav />}
        <ServiceWorker />
        {/* Scroll motion. Never in Lite mode, and never in AGI Learn: no animation code is downloaded there. */}
        {!lowData && !learn && <Motion />}
      </body>
    </html>
  );
}
