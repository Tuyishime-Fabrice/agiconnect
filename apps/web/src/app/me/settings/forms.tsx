'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { t } from '@/i18n';
import { Alert, Button, Card, Check, Input } from '@/components/ui';
import { call, useSubmit } from '@/lib/client-api';
import { setCookie } from '@/components/client-bits';

type Item = { category: string; channel: string; enabled: boolean; locked: boolean };
const CHANNELS = ['in_app', 'email', 'sms', 'whatsapp'];

export function Preferences({ items }: { items: Item[] }) {
  const s = t.member.settings;
  const [state, setState] = useState(items);
  const [ok, setOk] = useState(false);
  const { busy, error, run } = useSubmit();
  const cats = [...new Set(state.map((i) => i.category))];
  const get = (c: string, ch: string) => state.find((i) => i.category === c && i.channel === ch);
  return (
    <Card className="mb-6">
      <div className="-mx-4 overflow-x-auto px-4">
        <table className="w-full min-w-[480px] text-sm">
          <thead>
            <tr className="text-left">
              <th className="py-2 pr-2">
                <span className="sr-only">{t.labels.category.account}</span>
              </th>
              {CHANNELS.map((ch) => (
                <th key={ch} className="px-2 py-2 text-center font-semibold">
                  {t.labels.channel[ch]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-forest-100/70">
            {cats.map((c) => (
              <tr key={c}>
                <th scope="row" className="py-2 pr-2 text-left font-semibold">
                  {t.labels.category[c] ?? c}
                </th>
                {CHANNELS.map((ch) => {
                  const i = get(c, ch);
                  if (!i) return <td key={ch} />;
                  return (
                    <td key={ch} className="px-2 py-2 text-center">
                      <input
                        type="checkbox"
                        className="size-6 accent-forest-500"
                        checked={i.enabled}
                        disabled={i.locked}
                        title={i.locked ? s.locked : undefined}
                        aria-label={`${t.labels.category[c] ?? c}: ${t.labels.channel[ch]}${i.locked ? ` (${s.locked})` : ''}`}
                        onChange={(e) => {
                          setOk(false);
                          setState(state.map((x) => (x === i ? { ...x, enabled: e.target.checked } : x)));
                        }}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-sage-500">{s.quietHours}</p>
      {error && <Alert tone="error">{error}</Alert>}
      {ok && <Alert tone="success">{s.saved}</Alert>}
      <Button
        className="mt-3"
        busy={busy}
        onClick={() =>
          run(async () => {
            await call('PUT', '/me/preferences', { items: state.filter((i) => !i.locked).map(({ category, channel, enabled }) => ({ category, channel, enabled })) });
            setOk(true);
          })
        }
      >
        {t.common.save}
      </Button>
    </Card>
  );
}

export function WhatsApp({ optedIn, phone, phoneVerified }: { optedIn: boolean; phone: string | null; phoneVerified: boolean }) {
  const s = t.member.settings;
  const router = useRouter();
  const [num, setNum] = useState(phone ? '0' + phone.slice(3) : '');
  const { busy, error, run } = useSubmit();
  const set = (granted: boolean) =>
    run(async () => {
      await call('PUT', '/me/whatsapp', { granted, phone: granted ? num : null });
      router.refresh();
    });
  return (
    <Card className="mb-6">
      <h2 className="mb-1 display text-lg">{s.whatsappTitle}</h2>
      <p className="mb-3 text-sm text-sage-600">{optedIn ? s.whatsappOn : s.whatsappOff}</p>
      {error && <Alert tone="error">{error}</Alert>}
      {optedIn ? (
        <Button variant="secondary" busy={busy} onClick={() => set(false)}>
          {s.whatsappOptOut}
        </Button>
      ) : (
        <>
          <Input name="wa" type="tel" inputMode="tel" label={t.auth.onboarding.whatsappPhone} value={num} onChange={(e) => setNum(e.target.value)} />
          <Button busy={busy} onClick={() => set(true)}>
            {s.whatsappOptIn}
          </Button>
          {!phoneVerified && (
            <p className="mt-2 text-sm text-sage-500">
              {s.phoneFirst} <a href="/me/settings/security">{t.member.security.phoneTitle}</a>
            </p>
          )}
        </>
      )}
    </Card>
  );
}

export function LowDataSetting({ on }: { on: boolean }) {
  const s = t.member.settings;
  const router = useRouter();
  return (
    <Card>
      <Check
        name="lowdata"
        label={s.lowData}
        hint={s.lowDataHint}
        checked={on}
        onChange={(e) => {
          setCookie('agi_lowdata', e.target.checked ? '1' : '0');
          router.refresh();
        }}
      />
    </Card>
  );
}

