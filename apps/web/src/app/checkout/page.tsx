import { redirect } from 'next/navigation';
import { t } from '@/i18n';
import { api, requireMember } from '@/lib/server-api';
import { Alert, LinkButton } from '@/components/ui';
import { Checkout } from './checkout';

export const metadata = { title: 'Checkout' };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ tier?: string }> }) {
  const { tier } = await searchParams;
  if (!tier) redirect('/membership');
  const me = await requireMember(`/checkout?tier=${tier}`);
  const plan = (await api<{ key: string; checkoutOpen: boolean }[]>('/tiers')).find((x) => x.key === tier);
  if (!plan) redirect('/membership');
  return (
    <div className="max-w-lg pt-2">
      <p className="eyebrow mb-2 text-center text-green-700">{t.pub.heroes.membership.eyebrow}</p>
      <h1 className="display mb-8 text-center text-3xl">{t.member.checkout.title}</h1>
      <div className="rounded-[2rem] border border-forest-100/70 bg-white p-5 sm:p-8">
        {plan.checkoutOpen ? (
          <Checkout tier={tier} phone={me.phone} />
        ) : (
          <Alert tone="info" title={t.pub.membership.opensSoon}>
            <p>{t.member.checkout.closed}</p>
            <LinkButton href="/membership#stay-informed" variant="secondary" className="mt-3">
              {t.member.checkout.notifyMe}
            </LinkButton>
          </Alert>
        )}
      </div>
    </div>
  );
}
