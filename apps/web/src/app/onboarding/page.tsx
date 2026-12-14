import { redirect } from 'next/navigation';
import { getMe, getPillars } from '@/lib/server-api';
import { Wizard } from './wizard';

export const metadata = { title: 'Welcome' };

export default async function Onboarding({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const me = await getMe();
  if (!me) redirect('/login?next=/onboarding');
  if (!me.emailVerified) redirect('/check-email');
  const dest = next && next.startsWith('/') && !next.startsWith('//') ? next : '/home';
  if (me.onboarded) redirect(dest);
  const pillars = await getPillars();
  return <Wizard pillars={pillars.map((p) => ({ id: p.id, name: p.name, description: p.description, icon: p.icon, colour: p.colour }))} next={dest} />;
}
