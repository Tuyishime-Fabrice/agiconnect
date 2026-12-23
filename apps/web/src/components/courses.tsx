import Link from 'next/link';
import { t } from '@/i18n';
import { Badge, Card, PillarChips } from '@/components/ui';
import { Icon } from '@/components/icons';
import type { CourseCard, Pillar } from '@/lib/types';
import { learnUrl } from '@/lib/learn-urls';

/** A thin progress bar with its value as text for screen readers. */
export function ProgressBar({ percent, label }: { percent: number; label: string }) {
  return (
    <div>
      <div className="h-2 overflow-hidden rounded-full bg-forest-100" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={label}>
        <div className="h-full rounded-full bg-green-500" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-1.5 text-xs font-semibold text-sage-700">{label}</p>
    </div>
  );
}

/** Course card for lists: level, length, certificate and, for signed-in members, their progress. */
export function CourseItem({ c, pillars }: { c: CourseCard; pillars: Pillar[] }) {
  const l = t.learn.courses;
  const p = c.progress;
  return (
    <Card as="li" className="lift relative flex flex-col gap-3 border-l-[6px] border-l-green-500">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="green" icon="graduation">{l.levels[c.level] ?? c.level}</Badge>
        {c.accessLevel === 'member' ? <Badge tone="forest" icon={c.access === 'upgrade' ? 'lock' : undefined}>{l.membersOnly}</Badge> : <Badge tone="neutral">{l.freeForMembers}</Badge>}
        {p?.passedAt && <Badge tone="terracotta" icon="award">{l.passed}</Badge>}
      </div>
      <h3 className="text-lg font-bold leading-snug">
        <Link href={learnUrl(`/courses/${c.slug}`)} aria-label={l.openLabel(c.title)} className="text-forest-500 after:absolute after:inset-0 after:rounded-3xl after:content-['']">
          {c.title}
        </Link>
      </h3>
      {c.summary && <p className="text-sm text-sage-700">{c.summary}</p>}
      <ul className="grid gap-1.5 text-sm text-sage-700">
        <li className="flex items-center gap-2">
          <Icon name="book" size={16} className="shrink-0 text-green-600" />
          {l.lessons(c.lessonCount)}, {l.minutes(c.estimatedMinutes).toLowerCase()}
        </li>
        {c.questionCount > 0 && (
          <li className="flex items-center gap-2">
            <Icon name="check" size={16} className="shrink-0 text-green-600" />
            {l.quiz}
          </li>
        )}
        <li className="flex items-center gap-2">
          <Icon name="award" size={16} className="shrink-0 text-green-600" />
          {c.cpdMinutes > 0 ? `${l.certificate}, ${l.cpd(c.cpdMinutes)}` : l.certificate}
        </li>
      </ul>
      <PillarChips ids={c.pillarIds} pillars={pillars} />
      {p && !p.passedAt && (
        <div className="mt-auto pt-2">
          <ProgressBar percent={p.percent} label={l.progress(p.done, p.total)} />
        </div>
      )}
    </Card>
  );
}
