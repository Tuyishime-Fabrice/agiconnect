-- AGI Learn Phase 2: quizzes inside lessons, quiz attempts with autosave and time limits, assignment submissions with versions and private files.
-- AlterTable
ALTER TABLE "course_lesson" ADD COLUMN     "dueAt" TIMESTAMP(3),
ADD COLUMN     "maxAttempts" INTEGER,
ADD COLUMN     "passMark" INTEGER,
ADD COLUMN     "submissionTypes" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "timeLimitMinutes" INTEGER;

-- AlterTable
ALTER TABLE "course_question" ADD COLUMN     "lessonId" UUID;

-- CreateTable
CREATE TABLE "quiz_attempt" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v7(),
    "lessonId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "answers" JSONB NOT NULL DEFAULT '{}',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deadlineAt" TIMESTAMP(3),
    "submittedAt" TIMESTAMP(3),
    "autoSubmitted" BOOLEAN NOT NULL DEFAULT false,
    "score" INTEGER,
    "passed" BOOLEAN,

    CONSTRAINT "quiz_attempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assignment_submission" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v7(),
    "lessonId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "text" TEXT NOT NULL DEFAULT '',
    "link" TEXT,
    "submittedAt" TIMESTAMP(3),
    "reviewedAt" TIMESTAMP(3),
    "reviewedBy" UUID,
    "feedback" TEXT NOT NULL DEFAULT '',
    "grade" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assignment_submission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assignment_file" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v7(),
    "submissionId" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "bytes" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "assignment_file_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "quiz_attempt_lessonId_userId_idx" ON "quiz_attempt"("lessonId", "userId");

-- CreateIndex
CREATE INDEX "assignment_submission_status_submittedAt_idx" ON "assignment_submission"("status", "submittedAt");

-- CreateIndex
CREATE UNIQUE INDEX "assignment_submission_lessonId_userId_version_key" ON "assignment_submission"("lessonId", "userId", "version");

-- CreateIndex
CREATE INDEX "assignment_file_key_idx" ON "assignment_file"("key");

-- CreateIndex
CREATE INDEX "assignment_file_submissionId_idx" ON "assignment_file"("submissionId");

-- CreateIndex
CREATE INDEX "course_question_lessonId_order_idx" ON "course_question"("lessonId", "order");

-- AddForeignKey
ALTER TABLE "course_question" ADD CONSTRAINT "course_question_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "course_lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_attempt" ADD CONSTRAINT "quiz_attempt_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "course_lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_attempt" ADD CONSTRAINT "quiz_attempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignment_submission" ADD CONSTRAINT "assignment_submission_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "course_lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignment_submission" ADD CONSTRAINT "assignment_submission_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignment_file" ADD CONSTRAINT "assignment_file_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "assignment_submission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

