'use client';
import { useState } from 'react';
import { t } from '@/i18n';
import { Alert, Button, Check, Input, Select, cx } from '@/components/ui';
import { Icon } from '@/components/icons';
import { call, useSubmit } from '@/lib/client-api';

type P = { id: string; name: string; description: string; icon: string; colour: string };
const list = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

/** Three short steps, under three minutes (NFR-10). */
export function Wizard({ pillars, next }: { pillars: P[]; next: string }) {
  const o = t.auth.onboarding;
  const [step, setStep] = useState(0);
  const [chosen, setChosen] = useState<string[]>([]);
  const [goals, setGoals] = useState<string[]>([]);
  const [stage, setStage] = useState('student');
  const [skills, setSkills] = useState('');
  const [country, setCountry] = useState('Rwanda');
  const [city, setCity] = useState('Kigali');
  const [intros, setIntros] = useState(false);
  const [directory, setDirectory] = useState(true);
  const [wa, setWa] = useState(false);
  const [waPhone, setWaPhone] = useState('');
  const { busy, error, fields, run } = useSubmit();

  const toggle = (arr: string[], v: string, max: number) => (arr.includes(v) ? arr.filter((x) => x !== v) : arr.length >= max ? arr : [...arr, v]);

  const finish = () =>
    run(async () => {
      await call('POST', '/me/onboarding', {
        pillarIds: chosen,
        goals,
        careerStage: stage,
        skills: list(skills),
        country: country || undefined,
        city: city || undefined,
        openToIntros: intros,
        introTopics: [],
        directoryVisible: directory,
        whatsappOptIn: wa,
        whatsappPhone: wa ? waPhone : undefined,
      });
      window.location.href = next;
    });

  return (
    <div className="max-w-xl rounded-[2rem] border border-forest-100/70 bg-white p-6 sm:p-10">
      <p className="eyebrow text-green-700">{o.step(step + 1, 3)}</p>
      <h1 className="display mt-2 text-2xl sm:text-3xl">{o.title}</h1>
      <ol className="my-4 grid grid-cols-3 gap-2" aria-label={o.step(step + 1, 3)}>
        {o.steps.map((s, i) => (
          <li key={s} className={cx('h-2 rounded-full transition-colors', i <= step ? 'bg-terracotta-500' : 'bg-forest-100')}>
            <span className="sr-only">{s}</span>
          </li>
        ))}
      </ol>
      {error && (
        <div className="mb-4">
          <Alert tone="error">{error === '__offline' ? t.common.errorOffline : error}</Alert>
        </div>
      )}

      {step === 0 && (
        <fieldset>
          <legend className="text-lg font-bold">{o.pillarsTitle}</legend>
          <p className="mb-3 text-sm text-sage-600">{o.pillarsHint}</p>
          <div className="grid gap-2">
            {pillars.map((p) => {
              const on = chosen.includes(p.id);
              return (
                <label key={p.id} className={cx('flex cursor-pointer items-center gap-3 rounded-2xl border-2 bg-white p-3 transition-colors', on ? 'border-terracotta-500 bg-terracotta-50' : 'border-forest-100 hover:border-forest-300')}>
                  <input type="checkbox" className="sr-only" checked={on} onChange={() => setChosen(toggle(chosen, p.id, 2))} />
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: `${p.colour}1A`, color: p.colour }}>
                    <Icon name={p.icon} />
                  </span>
                  <span className="flex-1">
                    <span className="block font-bold">{p.name}</span>
                    <span className="block text-sm text-sage-600">{p.description}</span>
                  </span>
                  {on && <span className="inline-flex size-7 items-center justify-center rounded-full bg-terracotta-500 text-forest-900"><Icon name="check" size={16} /></span>}
                </label>
              );
            })}
          </div>
          {fields.pillarIds && <p className="mt-2 text-sm font-semibold text-red-700">{fields.pillarIds}</p>}
          <Button className="mt-4 w-full" disabled={!chosen.length} onClick={() => setStep(1)}>
            {t.common.continue}
          </Button>
        </fieldset>
      )}

      {step === 1 && (
        <div>
          <fieldset className="mb-4">
            <legend className="mb-2 text-lg font-bold">{o.goalsTitle}</legend>
            <div className="flex flex-wrap gap-2">
              {o.goals.map((g) => {
                const on = goals.includes(g);
                return (
                  <button key={g} type="button" aria-pressed={on} onClick={() => setGoals(toggle(goals, g, 6))} className={cx('min-h-11 rounded-full border-2 px-4 text-sm font-bold transition-colors', on ? 'border-terracotta-500 bg-terracotta-500 text-forest-900' : 'border-forest-100 bg-white hover:border-forest-300')}>
                    {g}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <Select name="stage" label={o.stage} value={stage} onChange={(e) => setStage(e.target.value)} options={Object.entries(t.labels.careerStage).map(([value, label]) => ({ value, label }))} />
          <Input name="skills" label={o.skills} placeholder={o.skillsPlaceholder} value={skills} onChange={(e) => setSkills(e.target.value)} />
          <div className="grid gap-x-3 sm:grid-cols-2">
            <Input name="country" label={o.country} value={country} onChange={(e) => setCountry(e.target.value)} autoComplete="country-name" />
            <Input name="city" label={o.city} value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2" />
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setStep(0)}>
              {t.common.back}
            </Button>
            <Button className="flex-1" onClick={() => setStep(2)}>
              {t.common.continue}
            </Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div>
          <h2 className="mb-3 display text-lg">{o.introsTitle}</h2>
          <Check name="intros" label={o.openToIntros} hint={o.openToIntrosHint} checked={intros} onChange={(e) => setIntros(e.target.checked)} />
          <Check name="directory" label={o.directoryVisible} checked={directory} onChange={(e) => setDirectory(e.target.checked)} />
          <Check name="wa" label={o.whatsapp} hint={o.whatsappHint} checked={wa} onChange={(e) => setWa(e.target.checked)} />
          {wa && <Input name="whatsappPhone" type="tel" inputMode="tel" label={o.whatsappPhone} placeholder="078 123 4567" value={waPhone} onChange={(e) => setWaPhone(e.target.value)} error={fields.whatsappPhone} required />}
          <p className="mb-4 text-sm text-sage-600">
            {o.coc} <a href="/legal/code-of-conduct">{t.nav.footer.conduct}</a>
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setStep(1)}>
              {t.common.back}
            </Button>
            <Button className="flex-1" busy={busy} onClick={finish}>
              {busy ? o.finishing : o.finish}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
