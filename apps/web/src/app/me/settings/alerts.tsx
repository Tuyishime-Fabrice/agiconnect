'use client';
import { useState } from 'react';
import { t } from '@/i18n';
import { Alert, Button, Card, Check } from '@/components/ui';
import { call, useSubmit } from '@/lib/client-api';

export interface AlertsData {
  alertsEnabled: boolean;
  alertPillarIds: string[];
  alertTypes: string[];
  early: boolean;
}

/** Email alerts for chosen fields and kinds of listing: as soon as published for members, weekly for everyone else. */
export function AlertsForm({ initial, pillars }: { initial: AlertsData; pillars: { id: string; name: string }[] }) {
  const a = t.benefits.alerts;
  const [on, setOn] = useState(initial.alertsEnabled);
  const [fields, setFields] = useState(initial.alertPillarIds);
  const [types, setTypes] = useState(initial.alertTypes);
  const [ok, setOk] = useState(false);
  const { busy, error, run } = useSubmit();
  const flip = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  return (
    <Card className="mb-6">
      <section id="alerts" className="scroll-mt-28" aria-labelledby="alerts-title">
        <h2 id="alerts-title" className="display text-lg">
          {a.title}
        </h2>
        <p className="mb-4 mt-1 text-sm text-sage-700">{a.intro}</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setOk(false);
            void run(async () => {
              await call('PUT', '/me/alerts', { alertsEnabled: on, alertPillarIds: fields, alertTypes: types });
              setOk(true);
            });
          }}
        >
          {ok && (
            <div className="mb-3">
              <Alert tone="success">{a.saved}</Alert>
            </div>
          )}
          {error && (
            <div className="mb-3">
              <Alert tone="error">{error === '__offline' ? t.common.errorOffline : error}</Alert>
            </div>
          )}
          <Check name="alertsEnabled" label={a.enable} hint={initial.early ? a.early : a.weekly} checked={on} onChange={(e) => setOn(e.target.checked)} />
          <fieldset className="mb-4" disabled={!on}>
            <legend className="mb-1 text-sm font-semibold">{a.fields}</legend>
            <p className="mb-2 text-xs text-sage-600">{a.fieldsHint}</p>
            <div className="grid gap-1 sm:grid-cols-2">
              {pillars.map((p) => (
                <Check key={p.id} id={`alert-field-${p.id}`} name="alertPillarIds" label={p.name} checked={fields.includes(p.id)} onChange={() => setFields((x) => flip(x, p.id))} />
              ))}
            </div>
          </fieldset>
          <fieldset className="mb-4" disabled={!on}>
            <legend className="mb-1 text-sm font-semibold">{a.types}</legend>
            <p className="mb-2 text-xs text-sage-600">{a.typesHint}</p>
            <div className="grid gap-1 sm:grid-cols-2">
              {Object.entries(t.labels.opportunityType).map(([value, label]) => (
                <Check key={value} id={`alert-type-${value}`} name="alertTypes" label={label} checked={types.includes(value)} onChange={() => setTypes((x) => flip(x, value))} />
              ))}
            </div>
          </fieldset>
          <Button type="submit" busy={busy}>
            {a.save}
          </Button>
        </form>
      </section>
    </Card>
  );
}
