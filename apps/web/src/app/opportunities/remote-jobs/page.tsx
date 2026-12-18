import type { Metadata } from 'next';
import { t } from '@/i18n';
import { og } from '@/lib/og';
import { ListingPage } from '@/components/listings';

export const metadata: Metadata = {
  title: t.listings.remoteJobs.metaTitle,
  description: t.listings.remoteJobs.metaDescription,
  openGraph: og(t.listings.remoteJobs.metaTitle, t.listings.remoteJobs.metaDescription, '/opportunities/remote-jobs'),
};

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return <ListingPage kind="remoteJobs" sp={await searchParams} />;
}
