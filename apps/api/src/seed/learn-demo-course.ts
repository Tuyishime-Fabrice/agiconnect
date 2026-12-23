import type { PrismaClient } from '@prisma/client';

/**
 * The AGI Learn Demo course (A-30). It exists so staff can test every lesson type and the learner journey end to end.
 * It is always labelled "Demo" and gives no CPD. Hide it from admin, Courses (set it to Retired) when testing is done.
 * The slug does not start with "demo-", so the launch clean-up (tools/remove-demo.ts) leaves it alone.
 */
export const DEMO_COURSE_SLUG = 'agi-learn-demo';

export const DEMO_COURSE = {
  title: 'Demo: Getting around AGI Learn',
  summary: 'A short test course that shows every kind of lesson in AGI Learn. It is for trying things out.',
  description:
    '<p>This course is a demo. It shows how lessons, videos, progress and certificates work in AGI Learn, so the team can test the platform before real courses go live.</p>',
  outcomes: ['Move through a course with the outline, Previous and Next', 'Watch a video lesson that saves where you stopped', 'Take a short quiz and send an assignment', 'See your progress on My learning'],
  audience: 'AGI Community staff and testers. Members will see it only while the team is testing.',
  level: 'beginner',
  accessLevel: 'explorer',
  estimatedMinutes: 20,
  cpdMinutes: 0,
  passMark: 70,
  certificateEnabled: true,
  modules: [
    {
      title: 'Module 1: The basics',
      lessons: [
        {
          title: 'How a lesson page works',
          kind: 'text',
          minutes: 4,
          body: `<p>Every lesson in AGI Learn opens on the same page. The outline of the course sits on the left (on a phone, it opens from the <strong>Course outline</strong> button). The lesson is in the middle, and the bar at the top shows how much of the course you have finished.</p>
<h2>Finishing a lesson</h2>
<p>When you have read a lesson, press <strong>Mark as complete</strong> at the bottom. A tick appears next to it in the outline. Press <strong>Next</strong> to go on.</p>
<h2>What a text lesson can hold</h2>
<table><thead><tr><th>Element</th><th>Used for</th></tr></thead><tbody><tr><td>Headings and lists</td><td>Breaking a lesson into short parts</td></tr><tr><td>Tables</td><td>Comparing options side by side</td></tr><tr><td>Code blocks</td><td>Formulas and short programs</td></tr><tr><td>Images</td><td>Diagrams and examples</td></tr></tbody></table>
<p>A code block looks like this:</p>
<pre><code>=SUM(B2:B13) / 12
# Average monthly amount from a year of figures</code></pre>
<blockquote><p>Tip: if your data bundle is low, turn on Lite mode. Images and videos then wait until you ask for them.</p></blockquote>`,
        },
        {
          title: 'A video lesson',
          kind: 'video',
          minutes: 3,
          // The sample video from YouTube's own IFrame API documentation, used here only to test the player.
          youtubeId: 'M7lc1UVf-VE',
          videoSummary:
            '<p>This is the sample video from YouTube\u2019s developer documentation. It is here to test the video player, not to teach a topic.</p><p>The video only loads when you press play, so opening the lesson uses very little data. AGI Learn remembers where you stopped, and the lesson counts as watched once you have seen most of it.</p>',
          keyPoints: ['Nothing loads from YouTube until you press play', 'Your place in the video is saved', 'The lesson is marked complete when you have watched 80 percent', 'In Lite mode you get a link and this written summary instead'],
          body: '',
        },
      ],
    },
    {
      title: 'Module 2: Going further',
      lessons: [
        {
          title: 'Optional reading: learning on a phone',
          kind: 'text',
          minutes: 3,
          required: false,
          body: `<p>This lesson is optional. You can finish the course without it, and it does not change your progress bar.</p>
<h2>Saving data</h2>
<ul><li>Download the notes when you are on Wi-Fi, then read them offline.</li><li>Use Lite mode on a data bundle.</li><li>Your progress is saved on the server, so you can switch between phone and computer.</li></ul>`,
        },
        {
          title: 'Wrapping up',
          kind: 'text',
          minutes: 2,
          body: `<p>That is the end of the demo. Mark this lesson as complete to finish the course.</p><p>When all the required lessons are done, the certificate for this course appears on <strong>My learning</strong>. Anyone can check it on the Verify page with its code.</p>`,
        },
      ],
    },
  ],
};

/**
 * AGI Learn Phase 2: a quiz lesson and an assignment lesson. Both are optional, so the demo can still be finished
 * without waiting for a reviewer. Added to a Demo course made before Phase 2 the next time staff press Create.
 */
export const DEMO_PRACTICE = {
  title: 'Module 3: Practice',
  quiz: {
    title: 'A short quiz',
    kind: 'quiz',
    minutes: 3,
    required: false,
    passMark: 50,
    maxAttempts: 3,
    timeLimitMinutes: 5,
    body: '<p>Two questions about this demo. There is a 5 minute timer, and your answers are saved as you choose them. You have 3 attempts; the right answers and explanations show once you pass or use them all.</p>',
    questions: [
      { prompt: 'Where do you find the list of every lesson in a course?', options: ['In the Course outline', 'On the AGI Connect home page', 'In your email'], correctIndex: 0, explanation: 'The Course outline is on the left on a computer, and behind the Course outline button on a phone.' },
      { prompt: 'When does a video lesson count as watched?', options: ['As soon as you open it', 'When you have seen most of the video', 'Only when you watch it twice'], correctIndex: 1, explanation: 'AGI Learn saves where you stopped and counts the lesson once you have seen 80 percent of the video.' },
    ],
  },
  assignment: {
    title: 'Send a practice assignment',
    kind: 'assignment',
    minutes: 5,
    required: false,
    submissionTypes: ['text', 'link', 'file'],
    body: '<p>Write two or three sentences about what you would like to learn next. You can also add a link, or attach a small file (a PDF or a photo is fine).</p><p>Your answer saves as you type. When you send it, the course team can approve it or ask for changes, and you get an email either way.</p>',
  },
};

type DemoDb = Pick<PrismaClient, 'course' | 'courseModule' | 'courseLesson' | 'courseQuestion'>;

async function addPractice(prisma: DemoDb, courseId: string, order: number) {
  const { quiz, assignment } = DEMO_PRACTICE;
  const mod = await prisma.courseModule.create({ data: { courseId, title: DEMO_PRACTICE.title, order } });
  const { questions, ...q } = quiz;
  const ql = await prisma.courseLesson.create({ data: { ...q, courseId, moduleId: mod.id, order: 0 } });
  for (const [i, x] of questions.entries()) await prisma.courseQuestion.create({ data: { ...x, courseId, lessonId: ql.id, order: i } });
  await prisma.courseLesson.create({ data: { ...assignment, courseId, moduleId: mod.id, order: 1 } });
}

/**
 * Creates the Demo course once. An existing one (even if staff retired it) keeps its content; it only gets the Phase 2
 * practice module if it has no quiz or assignment lesson yet.
 */
export async function createDemoCourse(prisma: DemoDb, createdBy: string | null) {
  const existing = await prisma.course.findUnique({ where: { slug: DEMO_COURSE_SLUG } });
  if (existing) {
    const practice = await prisma.courseLesson.count({ where: { courseId: existing.id, kind: { in: ['quiz', 'assignment'] } } });
    if (practice) return { id: existing.id, slug: existing.slug, created: false, toppedUp: false };
    await addPractice(prisma, existing.id, await prisma.courseModule.count({ where: { courseId: existing.id } }));
    return { id: existing.id, slug: existing.slug, created: false, toppedUp: true };
  }
  const { modules, ...course } = DEMO_COURSE;
  const c = await prisma.course.create({ data: { ...course, slug: DEMO_COURSE_SLUG, isDemo: true, status: 'published', publishedAt: new Date(), createdBy } });
  for (const [mi, m] of modules.entries()) {
    const mod = await prisma.courseModule.create({ data: { courseId: c.id, title: m.title, order: mi } });
    for (const [li, l] of m.lessons.entries()) await prisma.courseLesson.create({ data: { ...l, courseId: c.id, moduleId: mod.id, order: li } });
  }
  await addPractice(prisma, c.id, modules.length);
  return { id: c.id, slug: c.slug, created: true, toppedUp: false };
}
