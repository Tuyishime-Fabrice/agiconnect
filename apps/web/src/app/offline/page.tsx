import { t } from '@/i18n';
import { Empty, LinkButton } from '@/components/ui';

export const dynamic = 'force-static';

export default function Offline() {
  return <Empty icon="info" title={t.common.offlineTitle} body={t.common.offlineBody} action={<LinkButton href="/">{t.common.retry}</LinkButton>} />;
}
