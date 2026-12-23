-- AlterTable
ALTER TABLE "course" ADD COLUMN     "audience" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "certificateEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "coverKey" TEXT,
ADD COLUMN     "isDemo" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "outcomes" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "course_lesson" ADD COLUMN     "keyPoints" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "kind" TEXT NOT NULL DEFAULT 'text',
ADD COLUMN     "moduleId" UUID,
ADD COLUMN     "required" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "videoCheckedAt" TIMESTAMP(3),
ADD COLUMN     "videoStatus" TEXT,
ADD COLUMN     "videoSummary" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "youtubeId" TEXT;

-- CreateTable
CREATE TABLE "course_module" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v7(),
    "courseId" UUID NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "title" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "course_module_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lesson_progress" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v7(),
    "lessonId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "completedAt" TIMESTAMP(3),
    "videoSeconds" INTEGER NOT NULL DEFAULT 0,
    "videoPercent" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lesson_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "course_instructor" (
    "courseId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "course_instructor_pkey" PRIMARY KEY ("courseId","userId")
);

-- CreateIndex
CREATE INDEX "course_module_courseId_order_idx" ON "course_module"("courseId", "order");

-- CreateIndex
CREATE INDEX "lesson_progress_userId_idx" ON "lesson_progress"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "lesson_progress_lessonId_userId_key" ON "lesson_progress"("lessonId", "userId");

-- CreateIndex
CREATE INDEX "course_instructor_userId_idx" ON "course_instructor"("userId");

-- CreateIndex
CREATE INDEX "course_lesson_moduleId_order_idx" ON "course_lesson"("moduleId", "order");

-- AddForeignKey
ALTER TABLE "course_lesson" ADD CONSTRAINT "course_lesson_moduleId_fkey" FOREIGN KEY ("moduleId") REFERENCES "course_module"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_module" ADD CONSTRAINT "course_module_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "course"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "course_lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_instructor" ADD CONSTRAINT "course_instructor_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "course"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_instructor" ADD CONSTRAINT "course_instructor_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Data: AGI Learn Phase 1 (additive). Every existing course gets one module holding its lessons in their current order,
-- and the completed lessons kept on each enrolment become lesson_progress rows. Nothing is deleted.
INSERT INTO "course_module" ("courseId", "order", "title", "updatedAt")
SELECT c."id", 0, 'Lessons', CURRENT_TIMESTAMP FROM "course" c
WHERE EXISTS (SELECT 1 FROM "course_lesson" l WHERE l."courseId" = c."id");

UPDATE "course_lesson" l SET "moduleId" = m."id"
FROM "course_module" m WHERE m."courseId" = l."courseId" AND l."moduleId" IS NULL;

INSERT INTO "lesson_progress" ("lessonId", "userId", "completedAt", "updatedAt")
SELECT l."id", e."userId", e."updatedAt", CURRENT_TIMESTAMP
FROM "course_enrolment" e
CROSS JOIN LATERAL unnest(e."completedLessonIds") AS done("lessonId")
JOIN "course_lesson" l ON l."id" = done."lessonId" AND l."courseId" = e."courseId"
ON CONFLICT ("lessonId", "userId") DO NOTHING;
