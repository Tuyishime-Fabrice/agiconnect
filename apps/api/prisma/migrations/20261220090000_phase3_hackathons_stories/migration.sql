
-- AlterTable
ALTER TABLE "event" ADD COLUMN     "prizes" TEXT,
ADD COLUMN     "results" TEXT,
ADD COLUMN     "rules" TEXT,
ADD COLUMN     "submissionClosesAt" TIMESTAMP(3),
ADD COLUMN     "teamSizeMax" INTEGER;

-- AlterTable
ALTER TABLE "event_registration" ADD COLUMN     "projectNote" TEXT,
ADD COLUMN     "projectUrl" TEXT,
ADD COLUMN     "submittedAt" TIMESTAMP(3),
ADD COLUMN     "teamName" TEXT;

-- CreateTable
CREATE TABLE "story" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v7(),
    "slug" TEXT NOT NULL,
    "userId" UUID,
    "name" TEXT NOT NULL,
    "role" TEXT,
    "photoKey" TEXT,
    "pillarIds" UUID[] DEFAULT ARRAY[]::UUID[],
    "outcome" TEXT NOT NULL,
    "quote" TEXT NOT NULL,
    "body" TEXT NOT NULL DEFAULT '',
    "consentSource" TEXT NOT NULL,
    "consentAt" TIMESTAMP(3) NOT NULL,
    "consentNote" TEXT,
    "consentWithdrawnAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'submitted',
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "reviewedBy" UUID,
    "reviewNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "story_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "story_slug_key" ON "story"("slug");

-- CreateIndex
CREATE INDEX "story_status_publishedAt_idx" ON "story"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "story_userId_idx" ON "story"("userId");

