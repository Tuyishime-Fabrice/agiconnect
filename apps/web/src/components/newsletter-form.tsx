'use client';
import { useState } from 'react';
import Link from 'next/link';
import { t } from '@/i18n';
import { Alert, cx } from '@/components/ui';
import { Icon } from '@/components/icons';
import { call, useSubmit } from '@/lib/client-api';

/**
 * Newsletter sign-up: email, topics, explicit consent (unticked by default), then a confirmation email
 * (double opt-in). The reply is the same for new and known addresses. Tone "dark" sits on forest sections,
 * tone "terracotta" in the footer and "light" on white cards (forest text, never white).
 */
export type NewsletterTopic = keyof typeof t.site.newsletter.topics;
// Same list as NEWSLETTER_TOPICS in @agi/shared (the API rejects anything else); read from the strings to keep zod out of this bundle.
const TOPICS = Object.keys(t.site.newsletter.topics) as NewsletterTopic[];

export function NewsletterForm({ tone, source, initialTopics = ['jobs'] }: { tone: 'dark' | 'terracotta' | 'light'; source: 'home' | 'footer' | 'listing'; initialTopics?: NewsletterTopic[] }) {
  const n = t.site.newsletter;
  const id = `nl-${source}`;
  const { busy, error, fields, run } = useSubmit();
  const [topics, setTopics] = useState<NewsletterTopic[]>(initialTopics);
  const [consent, setConsent] = useState(false);
  const [local, setLocal] = useState<{ topics?: string; consent?: string }>({});
  const [done, setDone] = useState(false);
  const dark = tone === 'dark';
  const text = dark ? 'text-white' : 'text-forest-900';
  const soft = dark ? 'text-white/75' : 'text-forest-900';

  if (done)
    return (
      <Alert tone="success" title={n.sentTitle}>
        {n.sent}
      </Alert>
    );

  const toggle = (x: NewsletterTopic) => setTopics((cur) => (cur.includes(x) ? cur.filter((y) => y !== x) : [...cur, x]));
  const err = (msg?: string, key?: string) =>
    msg ? (
      // Red text cannot reach 4.5:1 on terracotta, so in the footer the message sits on a white chip.
      <p id={key} className={cx('mt-1 flex w-fit items-start gap-1.5 text-sm font-semibold', dark ? 'text-red-200' : 'rounded-lg bg-white px-2 py-1 text-red-700')}>
        <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
        {msg}
      </p>
    ) : null;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const problems = { topics: topics.length ? undefined : n.topicsError, consent: consent ? undefined : n.consentError };
        setLocal(problems);
        if (problems.topics || problems.consent) return;
        void run(async () => {
          await call('POST', '/newsletter', { email: String(f.get('email') ?? ''), topics, consent: true, source, website: String(f.get('website') ?? '') });
          setDone(true);
        });
      }}
    >
      {error && (
        <div className="mb-4">
          <Alert tone="error">{error === '__offline' ? t.common.errorOffline : error}</Alert>
        </div>
      )}
      <label htmlFor={`${id}-email`} className={cx('mb-1 block text-sm font-semibold', text)}>
        {n.email}
      </label>
      <input
        id={`${id}-email`}
        name="email"
        type="email"
        required
        autoComplete="email"
        inputMode="email"
        maxLength={254}
        aria-invalid={!!fields.email || undefined}
        aria-describedby={fields.email ? `${id}-email-error` : undefined}
        className="block min-h-12 w-full rounded-2xl border border-forest-200 bg-white px-4 py-2.5 text-base text-forest-500 placeholder:text-sage-500 focus:border-green-500 aria-[invalid=true]:border-red-600"
      />
      {err(fields.email, `${id}-email-error`)}

      <fieldset className="mt-4" aria-describedby={local.topics ? `${id}-topics-error` : undefined}>
        <legend className={cx('mb-2 text-sm font-semibold', text)}>{n.topicsLabel}</legend>
        <div className="flex flex-wrap gap-2">
          {TOPICS.map((x) => {
            const on = topics.includes(x);
            return (
              <label
                key={x}
                className={cx(
                  'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2',
                  dark
                    ? on
                      ? 'border-terracotta-500 bg-terracotta-500 text-forest-900 has-[:focus-visible]:outline-white'
                      : 'border-white/25 text-white hover:border-white/50 has-[:focus-visible]:outline-white'
                    : on
                      ? 'border-forest-500 bg-forest-500 text-white has-[:focus-visible]:outline-forest-500'
                      : 'border-forest-500/40 text-forest-900 hover:border-forest-500 has-[:focus-visible]:outline-forest-500',
                )}
              >
                <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(x)} />
                {on ? <Icon name="check" size={16} /> : <Icon name="plus" size={16} />}
                {n.topics[x]}
              </label>
            );
          })}
        </div>
        {err(local.topics, `${id}-topics-error`)}
      </fieldset>

      <div className="mt-4 flex gap-3">
        <input
          id={`${id}-consent`}
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          aria-invalid={!!local.consent || undefined}
          aria-describedby={local.consent ? `${id}-consent-error` : undefined}
          className={cx('mt-1 size-5 shrink-0', dark ? 'accent-terracotta-500' : 'accent-forest-500')}
        />
        <label htmlFor={`${id}-consent`} className={cx('text-sm', soft)}>
          {n.consent(topics)}{' '}
          <Link href="/legal/privacy" className={cx('font-semibold underline underline-offset-4', text)}>
            {n.privacy}
          </Link>
        </label>
      </div>
      {err(local.consent, `${id}-consent-error`)}

      {/* Honeypot: hidden from people, filled in by bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {/* btn-primary is terracotta with forest text inside dark sections; the footer uses the forest button. */}
      <button type="submit" disabled={busy} aria-busy={busy || undefined} className={cx('btn-pill mt-5 disabled:opacity-60', dark ? 'btn-primary on-dark' : 'btn-forest')}>
        {busy && <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />}
        {n.submit}
      </button>
    </form>
  );
}
