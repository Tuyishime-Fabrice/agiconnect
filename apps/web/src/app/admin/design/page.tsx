import tokens from '@/design/tokens.json';
import { t } from '@/i18n';
import { Alert, Badge, Button, Card, Input, Stat } from '@/components/ui';

const s = t.admin.design;
const colours = tokens.colour as Record<string, Record<string, string>>;
const contrast = tokens.contrastOnWhite as Record<string, number>;

export default function StyleGuide() {
  return (
    <>
      <h1 className="text-2xl font-bold">{s.title}</h1>
      <p className="mb-6 mt-1 text-sm text-slate-600">{s.intro}</p>
      <section className="mb-8">
        <h2 className="mb-3 text-lg font-bold">{s.colours}</h2>
        <div className="grid gap-4">
          {Object.entries(colours).map(([name, ramp]) => (
            <div key={name}>
              <p className="mb-1 text-sm font-semibold capitalize">{name}</p>
              <ul className="grid grid-cols-5 gap-1 sm:grid-cols-10">
                {Object.entries(ramp).map(([step, hex]) => (
                  <li key={step} className="text-[11px]">
                    <span className="block h-10 rounded" style={{ background: hex }} />
                    <span className="block font-semibold">{step}</span>
                    <span className="block text-slate-500">{hex}</span>
                    {contrast[`${name}-${step}`] != null && <span className="block">{`${contrast[`${name}-${step}`]}:1`}</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
      <section className="mb-8">
        <h2 className="mb-3 text-lg font-bold">{s.type}</h2>
        {tokens.typeScalePx.map((px) => (
          <p key={px} style={{ fontSize: px }} className="leading-snug">{`${px}px ${t.common.tagline}`}</p>
        ))}
      </section>
      <section className="grid gap-4 md:grid-cols-2">
        <Card className="grid gap-3">
          <h2 className="text-lg font-bold">{s.components}</h2>
          <div className="flex flex-wrap gap-2">
            {(['primary', 'secondary', 'navy', 'danger', 'ghost'] as const).map((v) => (
              <Button key={v} variant={v}>{v}</Button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {(['neutral', 'blue', 'green', 'teal', 'warn', 'bad', 'gold', 'navy'] as const).map((tone) => (
              <Badge key={tone} tone={tone}>{tone}</Badge>
            ))}
          </div>
          <Input name="demo" label={t.admin.f.name} hint={s.touch(tokens.touchTargetPx)} />
        </Card>
        <div className="grid content-start gap-3">
          {(['info', 'success', 'warn', 'error'] as const).map((tone) => (
            <Alert key={tone} tone={tone}>{tone}</Alert>
          ))}
          <div className="grid grid-cols-2 gap-3">
            <Stat label="good" value="42" tone="good" />
            <Stat label="bad" value="7" tone="bad" />
          </div>
        </div>
      </section>
    </>
  );
}
