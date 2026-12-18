import type { Metadata } from 'next';
import { t } from '@/i18n';
import { og } from '@/lib/og';
import { ListingPage } from '@/components/listings';

export const metadata: Metadata = {
  title: t.listings.scholarships.metaTitle,
  description: t.listings.scholarships.metaDescription,
  openGraph: og(t.listings.scholarships.metaTitle, t.listings.scholarships.metaDescription, '/opportunities/scholarships'),
};

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return <ListingPage kind="scholarships" sp={await searchParams} />;
}
