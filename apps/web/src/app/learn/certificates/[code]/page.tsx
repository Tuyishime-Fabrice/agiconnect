import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ApiError, api, getMe } from '@/lib/server-api';
import { date, hours } from '@/lib/format';
import { Icon, Mark } from '@/components/icons';
import { LearnPage, lbtn } from '@/components/learn/learn-ui';
import { CopyLink } from '@/components/learn/copy-link';
import { learnSignIn, lp } from '@/lib/learn-urls';
import { lms } from '@/i18n/en/lms';

const C = lms.cert;
export const metadata: Metadata = { title: C.title, robots: { index: false } };

type View = {
  code: string;
  kind: string;
  title: string;
  recipientName: string;
  issuedAt: string;
  cpdMinutes: number;
  courseSlug: string | null;
  revoked: boolean;
  verifyUrl: string;
  qr: string;
  linkedinUrl: string | null;
};

/** The learner's certificate: what it says, a QR code that opens Verify, the PDF and LinkedIn "Add to profile". */
export default async function Certificate({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const me = await getMe();
  if (!me) redirect(learnSignIn(`/certificates/${code}`));
  let c: View;
  try {
    c = await api<View>(`/me/certificates/${encodeURIComponent(code)}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  return (
    <LearnPage narrow>
      <Link
        href={lp('/my')}
        className="inline-flex min-h-10 items-center gap-1 text-sm font-bold no-underline"
      >
        <Icon name="chevron" size={16} className="rotate-180" />
        {C.back}
      </Link>
      <h1 className="mt-2 font-display text-[1.75rem] font-extrabold tracking-tight sm:text-4xl">
        {C.title}
      </h1>
      {c.revoked && (
        <p
          role="alert"
          className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 font-semibold text-red-800"
        >
          {C.revoked}
        </p>
      )}

      <article
        aria-label={C.title}
        className={`relative mt-6 overflow-hidden rounded-card border-[6px] bg-white p-6 shadow-[inset_0_0_0_4px_var(--color-cream),inset_0_0_0_6px_var(--color-terracotta-500)] sm:p-10 ${c.revoked ? 'border-red-600 opacity-80' : 'border-forest-500'}`}
      >
        <div className="flex items-center gap-3">
          <Mark size={36} tone="light" />
          <p className="font-display text-lg font-extrabold text-forest-500">AGI Community</p>
        </div>
        <p className="mt-8 text-sm font-semibold uppercase tracking-[0.12em] text-sage-600">{C.awarded}</p>
        <p className="mt-2 font-display text-3xl font-extrabold leading-tight text-forest-900 sm:text-4xl">
          {c.recipientName}
        </p>
        <p className="mt-4 text-sage-700">{C.completed}</p>
        <p className="mt-1 text-xl font-bold leading-snug text-forest-900 sm:text-2xl">{c.title}</p>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-6 border-t border-dashed border-forest-200 pt-6">
          <div>
            <dl className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm">
              <div>
                <dt className="text-sage-600">{C.issued}</dt>
                <dd className="font-bold text-forest-900">{date(c.issuedAt)}</dd>
              </div>
              {c.cpdMinutes > 0 && (
                <div>
                  <dt className="text-sage-600">{C.cpd}</dt>
                  <dd className="font-bold text-forest-900">{hours(c.cpdMinutes)}</dd>
                </div>
              )}
              <div className="col-span-2">
                <dt className="text-sage-600">{C.id}</dt>
                <dd className="font-mono font-bold tracking-wider text-forest-900">{c.code}</dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-sage-600">{C.issuer}</p>
          </div>
          <figure className="text-center">
            <div
              className="size-28 [&_svg]:size-full"
              role="img"
              aria-label={`${C.scan}: ${c.verifyUrl}`}
              dangerouslySetInnerHTML={{ __html: c.qr }}
            />
            <figcaption className="mt-1 text-xs text-sage-600">{C.scan}</figcaption>
          </figure>
        </div>
      </article>

      <div className="mt-6 flex flex-wrap gap-2">
        <a href={`/api/certificates/${c.code}/pdf`} download className={lbtn('primary')}>
          <Icon name="download" size={18} />
          {C.pdf}
        </a>
        {c.linkedinUrl && (
          <a href={c.linkedinUrl} target="_blank" rel="noopener noreferrer" className={lbtn('secondary')}>
            <Icon name="external" size={18} />
            {C.linkedin}
            <span className="sr-only"> {lms.player.newTab}</span>
          </a>
        )}
        <CopyLink url={c.verifyUrl} label={C.copy} done={C.copied} />
      </div>
      {c.linkedinUrl && <p className="mt-2 text-sm text-sage-700">{C.linkedinHint}</p>}
      <p className="mt-6 text-sm text-sage-700">
        {C.share}{' '}
        <a href={c.verifyUrl} className="font-bold">
          {C.verify}
        </a>
        {c.courseSlug && (
          <>
            {' · '}
            <Link href={lp(`/courses/${c.courseSlug}`)} className="font-bold">
              {C.course}
            </Link>
          </>
        )}
      </p>
    </LearnPage>
  );
}
