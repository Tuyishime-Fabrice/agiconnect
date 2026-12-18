import type { Metadata } from 'next';
import { t } from '@/i18n';
import { og } from '@/lib/og';
import { ListingPage } from '@/components/listings';

export const metadata: Metadata = {
  title: t.listings.internships.metaTitle,
  description: t.listings.internships.metaDescription,
  openGraph: og(t.listings.internships.metaTitle, t.listings.internships.metaDescription, '/opportunities/internships'),
};

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return <ListingPage kind="internships" sp={await searchParams} />;
}
