import { redirect } from 'next/navigation';

/** Card payments come back here from the provider; the waiting screen then confirms the status with the server. */
export default async function Return({ searchParams }: { searchParams: Promise<{ payment?: string }> }) {
  const { payment } = await searchParams;
  redirect(payment ? `/pay/${encodeURIComponent(payment)}` : '/me/membership');
}
