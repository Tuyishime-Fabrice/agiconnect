import { t } from '@/i18n';
import { Empty, LinkButton } from '@/components/ui';

export default function NotFound() {
  return <Empty icon="search" title={t.common.notFoundTitle} body={t.common.notFoundBody} action={<LinkButton href="/">{t.common.goHome}</LinkButton>} />;
}
