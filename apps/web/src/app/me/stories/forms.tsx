'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { t } from '@/i18n';
import { Alert, Badge, Button, Card, Check, Input, Select, TextArea } from '@/components/ui';
import { call, useSubmit } from '@/lib/client-api';
import { date } from '@/lib/format';

export interface MyStory {
  id: string;
  slug: string;
  name: string;
  quote: string;
  outcome: string;
  status: string;
  createdAt: string;
  reviewNote: string | null;
}

const tone = (s: string) => (s === 'published' ? 'green' : s === 'submitted' ? 'terracotta' : 'neutral') as 'green' | 'terracotta' | 'neutral';

/** Send a story. Nothing is published until staff review it, and only with the consent box ticked. */
export function StoryForm({ defaultName, consentText, pillars, hasPhoto }: { defaultName: string; consentText: string; pillars: { id: string; name: string }[]; hasPhoto: boolean }) {
  const m = t.community.stories.mine;
  const router = useRouter();
  const { busy, error, fields, run } = useSubmit();
  const [sent, setSent] = useState(false);
  return (
    <Card>
      {sent && (
        <div className="mb-4" role="status">
          <Alert tone="success">{m.sent}</Alert>
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const f = new FormData(form);
          void run(async () => {
            await call('POST', '/me/stories', {
              name: String(f.get('name') ?? ''),
              role: String(f.get('role') ?? '') || null,
              outcome: String(f.get('outcome')),
              quote: String(f.get('quote') ?? ''),
              body: String(f.get('body') ?? ''),
              pillarIds: f.getAll('pillarIds').map(String),
              useProfilePhoto: f.get('useProfilePhoto') === 'on',
              consent: f.get('consent') === 'on',
            });
            form.reset();
            setSent(true);
            router.refresh();
          });
        }}
      >
        {error && (
          <div className="mb-3">
            <Alert tone="error">{error === '__offline' ? t.common.errorOffline : error}</Alert>
          </div>
        )}
        <Input name="name" label={m.name} hint={m.nameHint} required minLength={2} maxLength={120} defaultValue={defaultName} error={fields.name} />
        <Input name="role" label={m.role} hint={m.roleHint} maxLength={160} error={fields.role} />
        <Select name="outcome" label={m.outcome} options={Object.entries(t.community.stories.outcomes).map(([value, label]) => ({ value, label }))} />
        <TextArea name="quote" label={m.quote} hint={m.quoteHint} required minLength={10} maxLength={240} rows={3} error={fields.quote} />
        <TextArea name="body" label={m.body} maxLength={3000} rows={6} error={fields.body} />
        {pillars.length > 0 && (
          <fieldset className="mb-4">
            <legend className="mb-2 text-sm font-semibold">{m.pillars}</legend>
            <div className="flex flex-wrap gap-x-4">
              {pillars.map((p) => (
                <Check key={p.id} name="pillarIds" value={p.id} label={p.name} />
              ))}
            </div>
          </fieldset>
        )}
        {hasPhoto && <Check name="useProfilePhoto" label={m.photo} />}
        <div className="my-4 rounded-2xl border border-forest-100 bg-paper p-4">
          <p className="mb-2 text-sm">{consentText}</p>
          <Check name="consent" label={m.consent} required />
          {fields.consent && <p className="mt-1 text-sm font-semibold text-red-700">{fields.consent}</p>}
        </div>
        <Button type="submit" busy={busy}>
          {m.send}
        </Button>
      </form>
    </Card>
  );
}

/** The member's own stories, with status and a way to take each one down. */
export function MyStories({ items }: { items: MyStory[] }) {
  const m = t.community.stories.mine;
  const router = useRouter();
  const { busy, error, run } = useSubmit();
  if (!items.length) return <p className="text-sm text-sage-600">{m.none}</p>;
  return (
    <>
      {error && (
        <div className="mb-3">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      <ul className="grid gap-3">
        {items.map((s) => (
          <Card as="li" key={s.id}>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={tone(s.status)}>{m.statuses[s.status] ?? s.status}</Badge>
              <span className="text-sm text-sage-600">{date(s.createdAt)}</span>
            </div>
            <p className="mt-2">{s.quote}</p>
            {s.reviewNote && <p className="mt-2 text-sm text-sage-700">{s.reviewNote}</p>}
            <div className="mt-3 flex flex-wrap gap-3">
              {s.status === 'published' && (
                <Link href={`/stories/${s.slug}`} className="inline-flex min-h-11 items-center font-bold">
                  {m.view}
                </Link>
              )}
              {s.status !== 'withdrawn' && (
                <Button
                  variant="ghost"
                  busy={busy}
                  onClick={() => {
                    if (!window.confirm(m.withdrawConfirm)) return;
                    void run(async () => {
                      await call('POST', `/me/stories/${s.id}/withdraw`);
                      router.refresh();
                    });
                  }}
                >
                  {m.withdraw}
                </Button>
              )}
            </div>
          </Card>
        ))}
      </ul>
    </>
  );
}
