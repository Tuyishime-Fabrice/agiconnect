// Shapes the course builder reads from GET /admin/courses/:id.
export type BLesson = {
  id: string;
  order: number;
  title: string;
  body: string;
  minutes: number;
  videoUrl: string | null;
  videoMb: number | null;
  notesBytes: number | null;
  moduleId: string | null;
  kind: string;
  required: boolean;
  youtubeId: string | null;
  youtubeUrl: string;
  videoStatus: string | null;
  videoSummary: string;
  keyPoints: string[];
  passMark: number | null;
  maxAttempts: number | null;
  timeLimitMinutes: number | null;
  submissionTypes: string[];
  dueAt: string | null;
  maxPoints: number | null;
  rubric: BRubric[];
  allowResubmit: boolean;
};
export type BRubric = { title: string; description: string; points: number };
export type BModule = { id: string; order: number; title: string };
export type BQuestion = { id: string; order: number; type: string; prompt: string; options: string[]; correctAnswer: number; acceptedAnswers: string[]; explanation: string; lessonId: string | null };
export type BCourse = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  pillarIds: string[];
  level: string;
  accessLevel: string;
  estimatedMinutes: number;
  cpdMinutes: number;
  passMark: number;
  status: string;
  outcomes: string[];
  audience: string;
  certificateEnabled: boolean;
  certificateRule: string;
  isDemo: boolean;
  updatedAt: string;
  lessons: BLesson[];
  modules: BModule[];
  questions: BQuestion[];
  canPublish: boolean;
};

const COURSE_KEYS = ['title', 'summary', 'description', 'pillarIds', 'level', 'accessLevel', 'estimatedMinutes', 'cpdMinutes', 'passMark', 'status', 'outcomes', 'audience', 'certificateEnabled', 'certificateRule'] as const;

/** The full body PUT /admin/courses/:id expects, from the course as loaded plus the changes. */
export function courseBody(c: BCourse, patch: Record<string, unknown> = {}) {
  return { ...Object.fromEntries(COURSE_KEYS.map((k) => [k, c[k]])), ...patch };
}

/** The full body PUT /admin/course-lessons/:id expects. */
export function lessonBody(l: BLesson, patch: Partial<BLesson> = {}) {
  const x = { ...l, ...patch };
  return {
    title: x.title,
    order: x.order,
    body: x.body,
    minutes: x.minutes,
    videoUrl: x.videoUrl || '',
    videoMb: x.videoMb,
    moduleId: x.moduleId,
    kind: x.kind,
    required: x.required,
    youtubeUrl: x.youtubeUrl || null,
    videoSummary: x.videoSummary,
    keyPoints: x.keyPoints.map((k) => k.trim()).filter(Boolean),
    passMark: x.passMark,
    maxAttempts: x.maxAttempts,
    timeLimitMinutes: x.timeLimitMinutes,
    submissionTypes: x.submissionTypes,
    dueAt: x.dueAt || null,
    maxPoints: x.maxPoints,
    rubric: x.rubric,
    allowResubmit: x.allowResubmit,
  };
}

/** What is still missing before a course can go live. Only "lessons" blocks publishing; the rest are warnings. */
export function readiness(c: BCourse) {
  const quizLessons = c.lessons.filter((l) => l.kind === 'quiz');
  return [
    { key: 'lessons', ok: c.lessons.length > 0, blocking: true },
    { key: 'summary', ok: c.summary.trim().length > 0, blocking: false },
    { key: 'quizzes', ok: quizLessons.every((l) => c.questions.some((q) => q.lessonId === l.id)), blocking: false, skip: !quizLessons.length },
    { key: 'videos', ok: c.lessons.filter((l) => l.kind === 'video').every((l) => !!l.youtubeId || !!l.videoUrl), blocking: false, skip: !c.lessons.some((l) => l.kind === 'video') },
    { key: 'assignments', ok: c.lessons.filter((l) => l.kind === 'assignment').every((l) => l.submissionTypes.length > 0), blocking: false, skip: !c.lessons.some((l) => l.kind === 'assignment') },
    { key: 'outcomes', ok: c.outcomes.length > 0, blocking: false },
  ].filter((x) => !x.skip);
}
