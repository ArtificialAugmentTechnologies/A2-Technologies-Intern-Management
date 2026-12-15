-- Adds columns and one new table only; no existing row or column is changed.

-- How far an intern is with work that is not handed in yet.
ALTER TABLE "learning_submissions" ADD COLUMN "progress" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "learning_submissions" ADD CONSTRAINT "learning_submissions_progress_check" CHECK ("progress" BETWEEN 0 AND 100);
ALTER TABLE "project_tasks" ADD COLUMN "inProgress" BOOLEAN NOT NULL DEFAULT false;

-- What an interview was about, and its score per skill: [{"skill","score"}].
ALTER TABLE "mock_interviews" ADD COLUMN "focus" TEXT NOT NULL DEFAULT '';
ALTER TABLE "mock_interviews" ADD COLUMN "breakdown" JSONB;

-- One report per intern per week, exactly as it was sent to the college.
CREATE TABLE "progress_reports" (
    "id" VARCHAR(24) NOT NULL DEFAULT (lpad(to_hex((floor(extract(epoch from clock_timestamp())))::bigint), 8, '0') || substr(md5(gen_random_uuid()::text), 1, 16)),
    "internId" VARCHAR(24) NOT NULL,
    "weekEnd" TEXT NOT NULL,
    "reportDate" TEXT NOT NULL,
    "portal" JSONB NOT NULL,
    "details" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "progress_reports_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "progress_reports_internId_weekEnd_key" ON "progress_reports"("internId", "weekEnd");

ALTER TABLE "progress_reports" ADD CONSTRAINT "progress_reports_internId_fkey" FOREIGN KEY ("internId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
