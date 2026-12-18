import { t } from '@/i18n';
import { Icon } from '@/components/icons';
import { cx } from '@/components/ui';
import { siteUrl } from '@/lib/site-url';

/** A plain link that opens WhatsApp with the title and page address filled in. No script, no tracking. */
export function WhatsAppShare({ path, title, className, onDark }: { path: string; title: string; className?: string; onDark?: boolean }) {
  const href = `https://wa.me/?text=${encodeURIComponent(t.listings.share.text(title, `${siteUrl()}${path}`))}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.listings.share.whatsappLabel(title)}
      className={cx('inline-flex min-h-11 items-center gap-2 text-sm font-bold underline-offset-4 hover:underline', onDark ? 'text-white' : 'text-forest-500', className)}
    >
      <Icon name="chat" size={18} />
      {t.listings.share.whatsapp}
    </a>
  );
}
