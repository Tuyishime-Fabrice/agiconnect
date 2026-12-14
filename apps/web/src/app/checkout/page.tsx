import { redirect } from 'next/navigation';
import { t } from '@/i18n';
import { requireMember } from '@/lib/server-api';
import { PageHeader } from '@/components/ui';
import { Checkout } from './checkout';

export const metadata = { title: 'Checkout' };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ tier?: string }> }) {
  const { tier } = await searchParams;
  if (!tier) redirect('/membership');
  const me = await requireMember(`/checkout?tier=${tier}`);
  return (
    <div className="mx-auto max-w-md">
      <PageHeader title={t.member.checkout.title} />
      <Checkout tier={tier} phone={me.phone} />
    </div>
  );
}
