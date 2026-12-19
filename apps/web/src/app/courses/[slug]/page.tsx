import type { Metadata } from 'next';
import Link from 'next/link';
import { t } from '@/i18n';
import { og } from '@/lib/og';
import { apiOrNull, apiPage, getPillars } from '@/lib/server-api';
import { Alert, Badge, Card, LinkButton, PillarChips, btn } from '@/components/ui';
import { Icon } from '@/components/icons';
import { Prose } from '@/components/prose';
import { ProgressBar } from '@/components/courses';
import type { CourseDetail } from '@/lib/types';

const c0 = t.learn.course;
const l0 = t.learn.courses;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = await apiOrNull<CourseDetail>(`/courses/${slug}`);
  if (!c) return { title: l0.metaTitle };
  return { title: c.title, description: c.summary, openGraph: og(c.title, c.summary, `/courses/${slug}`) };
}

export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [c, pillars] = await Promise.all([apiPage<CourseDetail>(`/courses/${slug}`), getPillars()]);
  const p = c.progress;
  const done = new Set(p?.completedLessonIds ?? []);
  const nextId = p?.nextLessonId ?? c.lessons[0]?.id;
  const open = c.access === 'ok';
  return (
    <div className="grid gap-8 pt-2 lg:grid-cols-[1fr_380px]">
      <div className="min-w-0">
        <Link href="/courses" className="mb-5 inline-flex items-center gap-1 text-sm font-bold no-underline">
          <Icon name="chevron" size={16} className="rotate-180" />
          {c0.back}
        </Link>
        {c.status === 'draft' && (
          <div className="mb-4">
            <Alert tone="warn">{c0.draft}</Alert>
          </div>
        )}
        {c.status === 'retired' && (
          <div className="mb-4">
            <Alert tone="info">{c0.retired}</Alert>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="green" icon="graduation">{l0.levels[c.level] ?? c.level}</Badge>
          {c.accessLevel === 'member' ? <Badge tone="forest">{l0.membersOnly}</Badge> : <Badge tone="neutral">{l0.freeForMembers}</Badge>}
          {p?.passedAt && <Badge tone="terracotta" icon="award">{l0.passed}</Badge>}
        </div>
        <h1 className="display mt-3 text-3xl sm:text-4xl">{c.title}</h1>
        {c.summary && <p className="mt-3 max-w-2xl text-lg text-sage-700">{c.summary}</p>}
        <div className="mt-3">
          <PillarChips ids={c.pillarIds} pillars={pillars} />
        </div>
        {/* On a phone the side card sits below the lessons, so the next step is repeated here. */}
        <div className="mt-5 lg:hidden">
          {open && !p?.passedAt && (p?.quizOpen || nextId) && (
            <>
              {p && p.started && <ProgressBar percent={p.percent} label={l0.progress(p.done, p.total)} />}
              <Link href={p?.quizOpen ? `/courses/${c.slug}/quiz` : `/courses/${c.slug}/lessons/${nextId}`} className={btn('primary', 'mt-3 w-full')}>
                {p?.quizOpen ? (p.bestScore != null ? c0.retakeQuiz : c0.takeQuiz) : p?.started ? c0.continue : c0.start}
              </Link>
            </>
          )}
          {(c.access === 'sign_in' || c.access === 'upgrade') && (
            <a href="#course-actions" className={btn('primary', 'w-full')}>
              {c.access === 'sign_in' ? c0.signIn : c0.upgrade}
            </a>
          )}
        </div>
        {c.description && (
          <div className="mt-6">
            <Prose html={c.description} />
          </div>
        )}

        <section aria-labelledby="course-outline" className="mt-10">
          <h2 id="course-outline" className="display mb-4 text-2xl">
            {c0.outline}
          </h2>
          <ol className="grid gap-2">
            {c.lessons.map((x, i) => {
              const isDone = done.has(x.id);
              const inner = (
                <>
                  <span className={`display inline-flex size-9 shrink-0 items-center justify-center rounded-full ${isDone ? 'bg-green-500 text-white' : 'bg-forest-50 text-forest-700'}`} aria-hidden="true">
                    {isDone ? <Icon name="check" size={18} /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-forest-900">{x.title}</span>
                    <span className="text-xs text-sage-600">
                      {t.learn.lesson.read(x.minutes)}
                      {x.hasVideo ? `, ${c0.video.toLowerCase()}` : ''}
                      {x.hasNotes ? `, ${c0.notes}` : ''}
                    </span>
                  </span>
                  {isDone && <span className="sr-only">{c0.done}</span>}
                </>
              );
              return (
                <li key={x.id}>
                  {open ? (
                    <Link href={`/courses/${c.slug}/lessons/${x.id}`} className="flex min-h-14 items-center gap-3 rounded-2xl border border-forest-100/70 bg-white p-3 no-underline hover:border-green-500 hover:no-underline">
                      {inner}
                    </Link>
                  ) : (
                    <div className="flex min-h-14 items-center gap-3 rounded-2xl border border-forest-100/70 bg-white p-3">{inner}</div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      <aside className="lg:pt-12">
        <Card className="lg:sticky lg:top-28">
          <h2 className="display text-xl">{c0.whatYouGet}</h2>
          <ul className="mt-4 grid gap-3 text-sm text-sage-700">
            <li className="flex items-start gap-2">
              <Icon name="book" size={18} className="mt-0.5 shrink-0 text-green-600" />
              {l0.lessons(c.lessons.length)}, {l0.minutes(c.estimatedMinutes).toLowerCase()}
            </li>
            {c.questionCount > 0 && (
              <li className="flex items-start gap-2">
                <Icon name="check" size={18} className="mt-0.5 shrink-0 text-green-600" />
                {c0.getQuiz(c.questionCount, c.passMark)}
              </li>
            )}
            <li className="flex items-start gap-2">
              <Icon name="award" size={18} className="mt-0.5 shrink-0 text-green-600" />
              {c0.getCertificate}
            </li>
            {c.cpdMinutes > 0 && (
              <li className="flex items-start gap-2">
                <Icon name="clock" size={18} className="mt-0.5 shrink-0 text-green-600" />
                {c0.getCpd(l0.cpd(c.cpdMinutes))}
              </li>
            )}
            <li className="flex items-start gap-2">
              <Icon name="phone" size={18} className="mt-0.5 shrink-0 text-green-600" />
              {c0.getLowData}
            </li>
            {c.lessons.some((x) => x.hasNotes) && (
              <li className="flex items-start gap-2">
                <Icon name="download" size={18} className="mt-0.5 shrink-0 text-green-600" />
                {c0.getNotes}
              </li>
            )}
          </ul>

          <div id="course-actions" className="mt-6 scroll-mt-24 border-t border-forest-100/70 pt-5">
            {c.access === 'sign_in' && (
              <>
                <h3 className="font-bold text-forest-900">{c0.signInTitle}</h3>
                <p className="mt-1 text-sm text-sage-700">{c0.signInBody}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <LinkButton href={`/login?next=/courses/${c.slug}`}>{c0.signIn}</LinkButton>
                  <LinkButton href="/join" variant="secondary">{c0.join}</LinkButton>
                </div>
              </>
            )}
            {c.access === 'upgrade' && (
              <>
                <h3 className="font-bold text-forest-900">{c0.upgradeTitle}</h3>
                <p className="mt-1 text-sm text-sage-700">{c0.upgradeBody}</p>
                <LinkButton href="/membership" className="mt-4">{c0.upgrade}</LinkButton>
              </>
            )}
            {open && p?.passedAt && (
              <>
                <h3 className="font-bold text-forest-900">{c0.passedTitle}</h3>
                <p className="mt-1 text-sm text-sage-700">{c0.passedBody}</p>
                {p.certificateCode && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <LinkButton href="/me/certificates">{c0.seeCertificate}</LinkButton>
                    <LinkButton href={`/verify/${p.certificateCode}`} variant="secondary">{c0.checkCertificate}</LinkButton>
                  </div>
                )}
                {nextId && (
                  <Link href={`/courses/${c.slug}/lessons/${c.lessons[0].id}`} className="mt-3 inline-flex min-h-11 items-center text-sm font-bold">
                    {c0.review}
                  </Link>
                )}
              </>
            )}
            {open && !p?.passedAt && (
              <>
                {p && p.started && <ProgressBar percent={p.percent} label={l0.progress(p.done, p.total)} />}
                {p?.quizOpen ? (
                  <>
                    <p className="mt-4 text-sm text-sage-700">{c0.quizReady}</p>
                    {p.bestScore != null && <p className="mt-1 text-sm font-semibold text-forest-900">{c0.bestScore(p.bestScore)}</p>}
                    <Link href={`/courses/${c.slug}/quiz`} className={btn('primary', 'mt-4 w-full')}>
                      {p.bestScore != null ? c0.retakeQuiz : c0.takeQuiz}
                    </Link>
                  </>
                ) : (
                  nextId && (
                    <Link href={`/courses/${c.slug}/lessons/${nextId}`} className={btn('primary', 'mt-4 w-full')}>
                      {p?.started ? c0.continue : c0.start}
                    </Link>
                  )
                )}
                {c.questionCount > 0 && !p?.quizOpen && <p className="mt-3 text-xs text-sage-600">{c0.quizLocked}</p>}
              </>
            )}
          </div>
        </Card>
      </aside>
    </div>
  );
}
