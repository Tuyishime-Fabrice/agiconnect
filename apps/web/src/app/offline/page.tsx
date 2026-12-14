import { t } from '@/i18n';
import { Empty, LinkButton } from '@/components/ui';

// Rendered per request like every page, so its scripts carry the Content-Security-Policy nonce.
// The service worker stores the page together with its headers, so the two still match offline.

export default function Offline() {
  return <Empty icon="info" title={t.common.offlineTitle} body={t.common.offlineBody} action={<LinkButton href="/">{t.common.retry}</LinkButton>} />;
}
