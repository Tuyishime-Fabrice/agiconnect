import { cookies } from 'next/headers';
import { t } from '@/i18n';
import { api, getPillars, requireMember } from '@/lib/server-api';
import { PageHeader } from '@/components/ui';
import { LowDataSetting, Preferences, WhatsApp } from './forms';
import { AlertsForm, type AlertsData } from './alerts';

export const metadata = { title: 'Notification settings' };

export default async function Settings() {
  const me = await requireMember('/me/settings');
  const prefs = await api<{ whatsappOptedIn: boolean; phoneVerified: boolean; items: { category: string; channel: string; enabled: boolean; locked: boolean }[] }>('/me/preferences');
  const [alerts, pillars] = await Promise.all([api<AlertsData>('/me/alerts'), getPillars()]);
  const low = (await cookies()).get('agi_lowdata')?.value === '1';
  return (
    <div className="max-w-3xl">
      <PageHeader title={t.member.settings.title} intro={t.member.settings.intro} />
      <AlertsForm initial={alerts} pillars={pillars} />
      <Preferences items={prefs.items} />
      <WhatsApp optedIn={prefs.whatsappOptedIn} phone={me.phone} phoneVerified={prefs.phoneVerified} />
      <LowDataSetting on={low} />
    </div>
  );
}
