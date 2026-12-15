import { apiPage, requireMember } from '@/lib/server-api';
import { PaymentStatus } from '@/components/pay';
import type { PaymentView } from '@/lib/types';

export const metadata = { title: 'Payment', robots: { index: false } };

export default async function Pay({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireMember(`/pay/${id}`);
  const p = await apiPage<PaymentView & { eventSlug: string | null; tierKey: string | null }>(`/payments/${id}`);
  const retry = p.purpose === 'event' ? (p.eventSlug ? `/events/${p.eventSlug}` : '/me/events') : p.tierKey ? `/checkout?tier=${p.tierKey}` : '/membership';
  const done = p.purpose === 'event' ? (p.eventSlug ? `/events/${p.eventSlug}` : '/me/events') : '/home';
  return (
    <div className="mx-auto max-w-xl rounded-[2rem] border border-navy-100/70 bg-white px-5 py-10 sm:px-10">
      <PaymentStatus initial={p} retryHref={retry} doneHref={done} />
    </div>
  );
}
