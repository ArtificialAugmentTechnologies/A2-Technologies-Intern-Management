-- New table only; no existing table or row is changed.
-- One weekly mock interview per intern (weekStart = the Monday, YYYY-MM-DD).
CREATE TABLE "mock_interviews" (
    "id" VARCHAR(24) NOT NULL DEFAULT (lpad(to_hex((floor(extract(epoch from clock_timestamp())))::bigint), 8, '0') || substr(md5(gen_random_uuid()::text), 1, 16)),
    "internId" VARCHAR(24) NOT NULL,
    "weekStart" TEXT NOT NULL,
    "attendance" TEXT NOT NULL,
    "score" DOUBLE PRECISION,
    "feedback" TEXT NOT NULL DEFAULT '',
    "reviewedById" VARCHAR(24),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mock_interviews_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "mock_interviews_internId_weekStart_key" ON "mock_interviews"("internId", "weekStart");
CREATE INDEX "mock_interviews_weekStart_idx" ON "mock_interviews"("weekStart");

ALTER TABLE "mock_interviews" ADD CONSTRAINT "mock_interviews_internId_fkey" FOREIGN KEY ("internId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "mock_interviews" ADD CONSTRAINT "mock_interviews_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- A completed (Present) interview always has a score from 0 to 10.
ALTER TABLE "mock_interviews" ADD CONSTRAINT "mock_interviews_result_check" CHECK (
    ("attendance" = 'Absent' AND "score" IS NULL)
    OR ("attendance" = 'Present' AND "score" IS NOT NULL AND "score" >= 0 AND "score" <= 10)
);
