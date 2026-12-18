import { t } from '@/i18n';
import { StateScreen } from '@/components/state-screen';

// Rendered per request like every page, so its scripts carry the Content-Security-Policy nonce.
// The service worker stores the page together with its headers, so the two still match offline.

export default function Offline() {
  return (
    <StateScreen
      icon="info"
      title={t.common.offlineTitle}
      body={t.common.offlineBody}
      actions={
        <a href="/" className="btn-pill btn-primary">
          {t.common.retry}
        </a>
      }
    />
  );
}
