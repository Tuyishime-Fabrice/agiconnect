export interface Me {
  id: string;
  email: string;
  emailVerified: boolean;
  phone: string | null;
  phoneVerified: boolean;
  firstName: string;
  lastName: string;
  photoUrl: string | null;
  onboarded: boolean;
  roles: string[];
  permissions: string[];
  entitlements: string[];
  tierKey: string;
  isPaid: boolean;
  totpEnabled: boolean;
  mfaVerified: boolean;
  isStaff: boolean;
  lowDataMode: boolean | null;
  status: string;
}

export interface Pillar {
  id: string;
  slug: string;
  name: string;
  description: string;
  colour: string;
  icon: string;
  kind: string;
}

export interface Problem {
  status: number;
  title: string;
  detail?: string;
  code?: string;
  errors?: { field: string; message: string }[];
}

export interface Paged<T> {
  items: T[];
  total?: number;
  page?: number;
  pageSize?: number;
}

export interface OpportunityCard {
  id: string;
  slug: string;
  title: string;
  organisationName: string;
  type: string;
  pillarIds: string[];
  level: string;
  locationText: string | null;
  remote: boolean;
  hybrid?: boolean;
  pay?: 'paid' | 'unpaid' | 'unknown';
  salaryText?: string | null;
  officialUrl?: string;
  eligibleCountries?: string[];
  country: string | null;
  deadline: string | null;
  rolling: boolean;
  verifiedAt: string | null;
  sourceTrustLevel: number;
  saved?: boolean;
  reason?: string;
}

export interface Speaker {
  id: string;
  name: string;
  title: string | null;
  bio: string | null;
  role: string;
  photoUrl: string | null;
}

export interface EventCard {
  id: string;
  slug: string;
  title: string;
  summary?: string;
  type: string;
  pillarIds?: string[];
  startsAt: string;
  endsAt?: string;
  venue: string | null;
  audience?: string;
  priceRwf: number;
  cpdMinutes?: number;
  seatsLeft?: number | null;
  myStatus?: string | null;
  reason?: string;
  language?: string;
  speakers?: Speaker[];
  hasRecording?: boolean;
  hasSlides?: boolean;
  hasRecap?: boolean;
  materialsOpen?: boolean;
  hackathon?: { hasPrizes: boolean; teamSizeMax: number | null; submissionClosesAt: string | null; hasResults: boolean } | null;
}

export interface PaymentView {
  id: string;
  status: 'pending' | 'successful' | 'failed' | 'expired' | 'refunded' | 'partially_refunded';
  purpose: string;
  amountRwf: number;
  listPriceRwf: number;
  discountRwf: number;
  creditRwf: number;
  method: string;
  checkoutUrl: string | null;
  failureCode: string | null;
  failureReason: string | null;
  expiresAt: string;
  paidAt: string | null;
  receiptNumber: string | null;
  eventId: string | null;
  tierId: string | null;
  instructions?: string;
}

export interface Person {
  id: string;
  name: string;
  headline: string | null;
  jobTitle: string | null;
  organisation: string | null;
  country: string | null;
  city: string | null;
  pillarIds: string[];
  skills: string[];
  openToIntros: boolean;
  introTopics: string[];
  mentor: boolean;
  photoUrl: string | null;
}

export interface EventDetail {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  type: string;
  pillarIds: string[];
  startsAt: string;
  endsAt: string;
  venue: string | null;
  audience: string;
  priceRwf: number;
  cpdMinutes: number;
  status: string;
  coverUrl: string | null;
  capacity: number | null;
  seatsLeft: number | null;
  canRegister: boolean;
  registerBlockedReason: string | null;
  myRegistration: { id: string; status: string; checkedInAt: string | null; feedbackAt: string | null } | null;
  joinUrl: string | null;
  joinLinkFrom: string | null;
  recordingUrl: string | null;
  slidesUrl: string | null;
  materialsLocked: boolean;
  recap: string | null;
  language: string;
  speakers: Speaker[];
  hackathon: HackathonDetail | null;
}

export interface HackathonSubmission {
  teamName: string | null;
  projectUrl: string | null;
  projectNote: string | null;
  submittedAt: string;
}

export interface HackathonDetail {
  prizes: string | null;
  rules: string | null;
  teamSizeMax: number | null;
  submissionClosesAt: string;
  results: string | null;
  submissionOpen: boolean;
  mySubmission: HackathonSubmission | null;
}

export interface ResourceCard {
  id: string;
  slug: string;
  title: string;
  type: string;
  summary: string;
  authors: string[];
  pillarIds: string[];
  tags: string[];
  accessLevel: string;
  licence: string | null;
  publishedOn: string | null;
  hasFile: boolean;
  hasAudio: boolean;
  isLink: boolean;
  access: 'ok' | 'sign_in' | 'upgrade';
}

// Phase 4: courses.
export type CourseProgress = {
  started: boolean;
  completedLessonIds: string[];
  done: number;
  total: number;
  percent: number;
  nextLessonId: string | null;
  lastLessonId: string | null;
  quizOpen: boolean;
  bestScore: number | null;
  passedAt: string | null;
  certificateCode: string | null;
};
export type CourseCard = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  level: string;
  pillarIds: string[];
  accessLevel: 'explorer' | 'member';
  estimatedMinutes: number;
  cpdMinutes: number;
  lessonCount: number;
  questionCount: number;
  status: string;
  access?: 'ok' | 'sign_in' | 'upgrade';
  progress: CourseProgress | null;
};
export type CourseDetail = CourseCard & {
  description: string;
  passMark: number;
  access: 'ok' | 'sign_in' | 'upgrade';
  lessons: { id: string; title: string; minutes: number; hasVideo: boolean; hasNotes: boolean }[];
};
export type LessonView = {
  course: { id: string; slug: string; title: string };
  lesson: { id: string; title: string; body: string; minutes: number; videoUrl: string | null; videoMb: number | null };
  notes: { url: string; bytes: number } | null;
  index: number;
  total: number;
  prevId: string | null;
  nextId: string | null;
  done: boolean;
  hasQuiz: boolean;
};
export type QuizView = {
  course: { id: string; slug: string; title: string; passMark: number };
  progress: CourseProgress;
  questions: { id: string; type: string; prompt: string; options: string[]; correctIndex?: number; acceptedAnswers?: string[]; explanation?: string }[];
};

// AGI Learn (LMS Phase 1)
export type LearnProgress = CourseProgress & { resumeLessonId: string | null; completedAt: string | null };
export type LearnCard = CourseCard & { isFree: boolean; isDemo: boolean; coverUrl: string | null; moduleCount: number; access: 'ok' | 'sign_in' | 'upgrade'; progress: LearnProgress | null };
export type LearnOutlineLesson = { id: string; moduleId: string | null; title: string; kind: string; minutes: number; required: boolean; done: boolean; locked: boolean };
export type LearnModule = { id: string; title: string; minutes: number; lessons: LearnOutlineLesson[] };
export type LearnFinalQuiz = { questions: number; passMark: number; open: boolean; bestScore: number | null } | null;
export type LearnCourse = LearnCard & {
  description: string;
  outcomes: string[];
  audience: string;
  certificateEnabled: boolean;
  passMark: number;
  cta: 'sign_in' | 'enrol' | 'continue' | 'review' | 'upgrade';
  instructors: { name: string; headline: string; photoUrl: string | null }[];
  modules: LearnModule[];
  finalQuiz: LearnFinalQuiz;
};
export type LearnLesson = {
  course: { id: string; slug: string; title: string; isDemo: boolean; accessLevel: string; certificateEnabled: boolean };
  access: 'ok' | 'sign_in' | 'upgrade';
  locked: boolean;
  modules: LearnModule[];
  progress: LearnProgress;
  finalQuiz: LearnFinalQuiz;
  index: number;
  total: number;
  prevId: string | null;
  nextId: string | null;
  lesson: {
    id: string;
    title: string;
    kind: string;
    minutes: number;
    required: boolean;
    done: boolean;
    body?: string;
    video?: { youtubeId: string; summary: string; keyPoints: string[]; position: number; percent: number; unavailable: boolean } | null;
    file?: { url: string; mb: number | null } | null;
    notes?: { url: string; bytes: number } | null;
    quiz?: LessonQuiz | null;
    assignment?: LessonAssignment | null;
  };
};

export type LessonQuizQuestion = { id: string; type: string; prompt: string; options: string[] };
/** A chosen option (counted from 0) or the text of a short answer. */
export type QuizAnswer = number | string;
export type LessonQuizResult = {
  attemptId: string;
  /** Empty while written answers wait for an instructor. */
  score: number | null;
  pending: boolean;
  feedback: string;
  passed: boolean;
  passMark: number;
  autoSubmitted: boolean;
  attemptsLeft: number | null;
  revealed: boolean;
  questions: (LessonQuizQuestion & { chosen: QuizAnswer | null; correct: boolean | null; correctIndex?: number | null; acceptedAnswers?: string[]; explanation?: string })[];
};
export type LessonQuiz = {
  questionCount: number;
  passMark: number;
  maxAttempts: number | null;
  timeLimitMinutes: number | null;
  attemptsUsed: number;
  attemptsLeft: number | null;
  passed: boolean;
  awaitingMarking: boolean;
  bestScore: number | null;
  attempts: { number: number; score: number | null; pending: boolean; passed: boolean; submittedAt: string; autoSubmitted: boolean }[];
  open: { id: string; deadlineAt: string | null; answers: Record<string, QuizAnswer>; questions: LessonQuizQuestion[] } | null;
  lastResult: LessonQuizResult | null;
};
export type AssignmentFileView = { id: string; name: string; bytes: number; contentType: string; url: string };
export type AssignmentVersion = {
  id: string;
  version: number;
  status: 'submitted' | 'needs_changes' | 'approved' | 'replaced';
  text: string;
  link: string | null;
  files: AssignmentFileView[];
  submittedAt: string;
  late: boolean;
  reviewedAt: string | null;
  feedback: string;
  grade: number | null;
  rubricScores: number[];
};
export type RubricCriterion = { title: string; description: string; points: number };
/** How an assignment is marked: points, an optional rubric, the points needed to pass, and resubmission. */
export type AssignmentMarking = { maxPoints: number; passPoints: number; rubric: RubricCriterion[]; allowResubmit: boolean };
export type LessonAssignment = AssignmentMarking & {
  submissionTypes: ('file' | 'link' | 'text')[];
  dueAt: string | null;
  overdue: boolean;
  maxFiles: number;
  maxBytes: number;
  fileTypes: string[];
  status: 'not_started' | 'draft' | 'submitted' | 'needs_changes' | 'approved' | 'replaced';
  canEdit: boolean;
  /** Why a new version cannot be sent now (resubmission off, the due date passed, or approved). */
  blockedReason: string | null;
  draft: { text: string; link: string; files: AssignmentFileView[]; updatedAt: string } | null;
  versions: AssignmentVersion[];
};
export type StaffSubmission = AssignmentVersion & AssignmentMarking & { learner: { id: string; name: string; email: string | null }; lesson: { id: string; title: string }; course: { id: string; title: string; slug: string } };
export type LearnDashboard = {
  continue: (LearnCard & { resumeLessonTitle: string | null; progress: LearnProgress }) | null;
  courses: (LearnCard & { resumeLessonTitle: string | null; progress: LearnProgress; lastActiveAt: string })[];
  deadlines: { courseSlug: string; courseTitle: string; lessonId: string; title: string; dueAt: string; overdue: boolean }[];
  feedback: { courseSlug: string; courseTitle: string; lessonId: string; title: string; status: string; version: number; at: string }[];
  certificates: { code: string; title: string; issuedAt: string; cpdMinutes: number }[];
};
