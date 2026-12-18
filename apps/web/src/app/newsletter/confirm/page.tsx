import { t } from '@/i18n';
import { TokenAction } from '../token-action';

export const metadata = { title: t.site.newsletter.confirmTitle, robots: { index: false } };

export default async function NewsletterConfirm({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const n = t.site.newsletter;
  return (
    <div className="max-w-xl rounded-[2rem] border border-forest-100/70 bg-white p-6 sm:p-10">
      <p className="eyebrow text-green-700">{n.eyebrow}</p>
      <h1 className="display mt-2 text-3xl">{n.confirmTitle}</h1>
      <p className="mt-3 text-sage-600">{n.confirmBody}</p>
      <div className="mt-6">
        <TokenAction kind="confirm" token={token ?? ''} />
      </div>
    </div>
  );
}
