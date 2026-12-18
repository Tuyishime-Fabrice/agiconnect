-- DropIndex

-- AlterTable
ALTER TABLE "certificate" ADD COLUMN     "courseId" UUID;

-- CreateTable
CREATE TABLE "course" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v7(),
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "pillarIds" UUID[],
    "level" TEXT NOT NULL DEFAULT 'beginner',
    "accessLevel" TEXT NOT NULL DEFAULT 'explorer',
    "estimatedMinutes" INTEGER NOT NULL DEFAULT 30,
    "cpdMinutes" INTEGER NOT NULL DEFAULT 0,
    "passMark" INTEGER NOT NULL DEFAULT 70,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "publishedAt" TIMESTAMP(3),
    "createdBy" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "course_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "course_lesson" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v7(),
    "courseId" UUID NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL DEFAULT '',
    "minutes" INTEGER NOT NULL DEFAULT 5,
    "videoUrl" TEXT,
    "videoMb" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "course_lesson_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "course_question" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v7(),
    "courseId" UUID NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "prompt" TEXT NOT NULL,
    "options" TEXT[],
    "correctIndex" INTEGER NOT NULL,
    "explanation" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "course_question_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "course_enrolment" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v7(),
    "courseId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "completedLessonIds" UUID[],
    "lastLessonId" UUID,
    "bestScore" INTEGER,
    "passedAt" TIMESTAMP(3),
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "course_enrolment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "course_attempt" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v7(),
    "courseId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "answers" INTEGER[],
    "score" INTEGER NOT NULL,
    "passed" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "course_attempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "course_slug_key" ON "course"("slug");

-- CreateIndex
CREATE INDEX "course_status_publishedAt_idx" ON "course"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "course_lesson_courseId_order_idx" ON "course_lesson"("courseId", "order");

-- CreateIndex
CREATE INDEX "course_question_courseId_order_idx" ON "course_question"("courseId", "order");

-- CreateIndex
CREATE INDEX "course_enrolment_userId_idx" ON "course_enrolment"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "course_enrolment_courseId_userId_key" ON "course_enrolment"("courseId", "userId");

-- CreateIndex
CREATE INDEX "course_attempt_courseId_userId_idx" ON "course_attempt"("courseId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "certificate_userId_courseId_key" ON "certificate"("userId", "courseId");

-- AddForeignKey
ALTER TABLE "course_lesson" ADD CONSTRAINT "course_lesson_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "course"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_question" ADD CONSTRAINT "course_question_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "course"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_enrolment" ADD CONSTRAINT "course_enrolment_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "course"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_enrolment" ADD CONSTRAINT "course_enrolment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_attempt" ADD CONSTRAINT "course_attempt_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "course"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_attempt" ADD CONSTRAINT "course_attempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

