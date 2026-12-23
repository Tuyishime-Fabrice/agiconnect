import { t } from '@/i18n';
import { learnAdmin } from '@/i18n/en/learn-admin';
import type { FieldSpec } from './kit';

// Course, module, lesson and question forms (AGI Learn). Apart from specs.ts so other admin pages do not load them.
const f = t.admin.f;
const opts = (o: Record<string, string>) => Object.entries(o).map(([value, label]) => ({ value, label }));
const statusOpts = (keys: string[]) => keys.map((k) => ({ value: k, label: t.labels.contentStatus[k] ?? k }));
type P = { id: string; name: string }[];
const n = learnAdmin.f;
const c = t.learn.admin.f;

export const courseFields = (pillars: P): FieldSpec[] => [
  { name: 'title', label: f.title, required: true },
  { name: 'status', label: f.status, type: 'select', options: opts(c.statuses) },
  { name: 'level', label: c.level, type: 'select', options: opts(t.learn.courses.levels) },
  { name: 'accessLevel', label: c.access, type: 'select', options: opts(c.accessOpts) },
  { name: 'estimatedMinutes', label: c.estimatedMinutes, type: 'number' },
  { name: 'cpdMinutes', label: c.cpdMinutes, type: 'number' },
  { name: 'passMark', label: c.passMark, type: 'number', hint: c.passMarkHint },
  { name: 'pillarIds', label: f.pillars, type: 'multi', options: pillars.map((p) => ({ value: p.id, label: p.name })) },
  { name: 'summary', label: c.summary, type: 'textarea' },
  { name: 'description', label: c.description, type: 'textarea', hint: c.descriptionHint },
  { name: 'outcomes', label: c.outcomes, type: 'lines', hint: c.outcomesHint },
  { name: 'audience', label: c.audience, type: 'textarea' },
  { name: 'certificateEnabled', label: c.certificateEnabled, type: 'checkbox' },
];

export const moduleFields: FieldSpec[] = [
  { name: 'title', label: f.title, required: true },
  { name: 'order', label: c.order, type: 'number', hint: c.orderHint },
];

export const lessonFields = (modules: { id: string; title: string }[]): FieldSpec[] => [
  { name: 'title', label: f.title, required: true },
  { name: 'moduleId', label: c.module, type: 'select', options: modules.map((m) => ({ value: m.id, label: m.title })) },
  { name: 'kind', label: c.kind, type: 'select', options: opts(c.kinds) },
  { name: 'order', label: c.order, type: 'number', hint: c.orderHint },
  { name: 'minutes', label: c.minutes, type: 'number' },
  { name: 'required', label: c.required, type: 'checkbox', hint: c.requiredHint },
  { name: 'youtubeUrl', label: c.youtubeUrl, nullable: true, hint: c.youtubeUrlHint },
  { name: 'videoSummary', label: c.videoSummary, type: 'textarea', hint: c.videoSummaryHint },
  { name: 'keyPoints', label: c.keyPoints, type: 'lines', hint: c.keyPointsHint },
  { name: 'videoUrl', label: c.videoUrl, type: 'url', nullable: true, hint: c.videoUrlHint },
  { name: 'videoMb', label: c.videoMb, type: 'number', nullable: true },
  { name: 'body', label: c.body, type: 'textarea', hint: c.bodyHint },
  // Quiz lessons
  { name: 'passMark', label: n.lessonPassMark, type: 'number', nullable: true, hint: n.lessonPassMarkHint },
  { name: 'maxAttempts', label: n.maxAttempts, type: 'number', nullable: true, hint: n.maxAttemptsHint },
  { name: 'timeLimitMinutes', label: n.timeLimit, type: 'number', nullable: true, hint: n.timeLimitHint },
  // Assignment lessons
  { name: 'submissionTypes', label: n.submissionTypes, type: 'multi', options: opts(n.submissionTypeOpts), hint: n.submissionTypesHint },
  { name: 'dueAt', label: n.dueAt, type: 'datetime', nullable: true, hint: n.dueAtHint },
];

export const questionFields = (quizLessons: { id: string; title: string }[]): FieldSpec[] => [
  { name: 'lessonId', label: n.questionLesson, type: 'select', nullable: true, hint: n.questionLessonHint, options: [{ value: '', label: n.finalQuiz }, ...quizLessons.map((l) => ({ value: l.id, label: l.title }))] },
  { name: 'prompt', label: c.prompt, required: true },
  { name: 'order', label: c.order, type: 'number', hint: c.orderHint },
  { name: 'options', label: c.options, type: 'lines', hint: c.optionsHint },
  { name: 'correctAnswer', label: c.correctAnswer, type: 'number', required: true, hint: c.correctAnswerHint },
  { name: 'explanation', label: c.explanation, type: 'textarea', hint: c.explanationHint },
];
