import { redirect } from 'next/navigation';
import { t } from '@/i18n';
import { requireMember } from '@/lib/server-api';
import { Checkout } from './checkout';

export const metadata = { title: 'Checkout' };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ tier?: string }> }) {
  const { tier } = await searchParams;
  if (!tier) redirect('/membership');
  const me = await requireMember(`/checkout?tier=${tier}`);
  return (
    <div className="mx-auto max-w-lg pt-2">
      <p className="eyebrow mb-2 text-center text-teal-700">{t.pub.heroes.membership.eyebrow}</p>
      <h1 className="display mb-8 text-center text-3xl">{t.member.checkout.title}</h1>
      <div className="rounded-[2rem] border border-navy-100/70 bg-white p-5 sm:p-8">
        <Checkout tier={tier} phone={me.phone} />
      </div>
    </div>
  );
}
