-- AGI Learn: question types, marking of written answers, assignment points and rubrics, resubmission setting.
ALTER TABLE "course_question" ADD COLUMN "type" TEXT NOT NULL DEFAULT 'choice';
ALTER TABLE "course_question" ADD COLUMN "acceptedAnswers" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "course_attempt" ADD COLUMN "written" JSONB NOT NULL DEFAULT '{}';
ALTER TABLE "quiz_attempt" ADD COLUMN "needsMarking" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "quiz_attempt" ADD COLUMN "marks" JSONB NOT NULL DEFAULT '{}';
ALTER TABLE "quiz_attempt" ADD COLUMN "markedAt" TIMESTAMP(3);
ALTER TABLE "quiz_attempt" ADD COLUMN "markedBy" UUID;
ALTER TABLE "quiz_attempt" ADD COLUMN "feedback" TEXT NOT NULL DEFAULT '';
CREATE INDEX "quiz_attempt_needsMarking_idx" ON "quiz_attempt"("needsMarking");
ALTER TABLE "assignment_submission" ADD COLUMN "rubricScores" INTEGER[] DEFAULT ARRAY[]::INTEGER[];
ALTER TABLE "course_lesson" ADD COLUMN "maxPoints" INTEGER;
ALTER TABLE "course_lesson" ADD COLUMN "rubric" JSONB NOT NULL DEFAULT '[]';
ALTER TABLE "course_lesson" ADD COLUMN "allowResubmit" BOOLEAN NOT NULL DEFAULT true;
