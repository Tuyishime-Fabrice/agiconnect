import { t } from '@/i18n';
import { Empty, LinkButton } from './ui';

export function Locked({ title, body }: { title?: string; body?: string }) {
  return <Empty icon="lock" title={title ?? t.member.upgrade.title} body={body ?? t.member.upgrade.body} action={<LinkButton href="/membership">{t.member.upgrade.cta}</LinkButton>} />;
}
