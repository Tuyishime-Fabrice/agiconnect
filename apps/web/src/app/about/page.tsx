import { Prose } from '@/components/prose';
import { apiPage } from '@/lib/server-api';
import { PageHeader } from '@/components/ui';

export const metadata = { title: 'About' };

export default async function About() {
  const page = await apiPage<{ title: string; body: string }>('/pages/about');
  return (
    <>
      <PageHeader title={page.title} />
      <Prose html={page.body} />
    </>
  );
}
