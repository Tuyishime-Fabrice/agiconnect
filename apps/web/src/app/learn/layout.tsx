import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import { getMe } from '@/lib/server-api';
import { LearnTopBar } from '@/components/learn/learn-ui';
import { lms } from '@/i18n/en/lms';

export const metadata: Metadata = {
  title: { default: lms.name, template: `%s | ${lms.name}` },
  description: lms.metaDescription,
};

/** AGI Learn: its own calm top bar, no main-site header, footer or scroll motion (the root layout leaves them out). */
export default async function LearnLayout({ children }: { children: React.ReactNode }) {
  const [me, jar, h] = await Promise.all([getMe(), cookies(), headers()]);
  const pref = jar.get('agi_lowdata')?.value;
  const lowData = pref ? pref === '1' : !!me?.lowDataMode;
  const path = h.get('x-learn-path') ?? '/';
  const current = path === '/' ? 'browse' : path.startsWith('/my') ? 'my' : null;
  return (
    <div className="learn min-h-dvh bg-surface">
      <LearnTopBar me={me} lowData={lowData} current={current} />
      <main id="main">{children}</main>
    </div>
  );
}
