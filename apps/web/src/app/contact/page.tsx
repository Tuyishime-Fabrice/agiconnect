import { t } from '@/i18n';
import { PageHeader } from '@/components/ui';
import { ContactForm } from './form';

export const metadata = { title: 'Contact' };

export default async function Contact({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams;
  return (
    <div className="max-w-xl">
      <PageHeader title={t.pub.contact.title} intro={t.pub.contact.intro} />
      <ContactForm topic={topic} />
    </div>
  );
}
