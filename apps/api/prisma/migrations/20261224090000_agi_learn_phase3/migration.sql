-- AGI Learn Phase 3: certificate issue rules and preview enrolments.
ALTER TABLE "course" ADD COLUMN "certificateRule" TEXT NOT NULL DEFAULT 'completion';
ALTER TABLE "course_enrolment" ADD COLUMN "isPreview" BOOLEAN NOT NULL DEFAULT false;
