-- AlterTable
ALTER TABLE "event" ADD COLUMN     "language" TEXT NOT NULL DEFAULT 'English',
ADD COLUMN     "recap" TEXT;

-- AlterTable
ALTER TABLE "event_speaker" ADD COLUMN     "bio" TEXT,
ADD COLUMN     "name" TEXT,
ADD COLUMN     "photoKey" TEXT,
ADD COLUMN     "title" TEXT;

-- AlterTable
ALTER TABLE "member_profile" ADD COLUMN     "alertPillarIds" UUID[] DEFAULT ARRAY[]::UUID[],
ADD COLUMN     "alertTypes" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "alertsEnabled" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "membership_tier" ADD COLUMN     "sessionsPerMonth" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "opportunity" ADD COLUMN     "eligibleCountries" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "hybrid" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "pay" TEXT NOT NULL DEFAULT 'unknown',
ADD COLUMN     "salaryText" TEXT;

-- CreateTable
CREATE TABLE "member_session" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v7(),
    "userId" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "preferredTimes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'requested',
    "monthKey" TEXT NOT NULL,
    "scheduledAt" TIMESTAMP(3),
    "meetingUrl" TEXT,
    "staffNote" TEXT,
    "handledBy" UUID,
    "handledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "member_session_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "member_session_userId_monthKey_idx" ON "member_session"("userId", "monthKey");

-- CreateIndex
CREATE INDEX "member_session_status_idx" ON "member_session"("status");


-- Member and Professional include up to 4 one-to-one sessions a month (session user, 2026-12-18),
-- and early alerts. Only rows still at the defaults are touched, so admin edits are kept.
UPDATE "membership_tier" SET "sessionsPerMonth" = 4 WHERE "key" IN ('member', 'professional') AND "sessionsPerMonth" = 0;
UPDATE "membership_tier" SET "entitlements" = array_append("entitlements", 'alerts.early') WHERE "key" IN ('member', 'professional', 'organisation') AND NOT ('alerts.early' = ANY("entitlements"));
UPDATE "membership_tier" SET "entitlements" = array_append("entitlements", 'sessions.book') WHERE "key" IN ('member', 'professional') AND NOT ('sessions.book' = ANY("entitlements"));
