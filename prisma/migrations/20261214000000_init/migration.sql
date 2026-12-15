-- Initial schema generated from prisma/schema.prisma (prisma migrate diff --from-empty).
-- Creates new tables only. Contains no DROP/TRUNCATE/DELETE statements.

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "users" (
    "id" VARCHAR(24) NOT NULL DEFAULT (lpad(to_hex((floor(extract(epoch from clock_timestamp())))::bigint), 8, '0') || substr(md5(gen_random_uuid()::text), 1, 16)),
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'intern',
    "password" TEXT,
    "profilePhoto" TEXT,
    "internId" TEXT,
    "dateOfBirth" TIMESTAMP(3),
    "gender" TEXT,
    "phone" TEXT,
    "personalEmail" TEXT,
    "address" TEXT,
    "internshipId" TEXT,
    "internshipDepartment" TEXT,
    "internshipRole" TEXT,
    "internshipType" TEXT,
    "joiningDate" TIMESTAMP(3),
    "internshipEndDate" TIMESTAMP(3),
    "internshipDuration" TEXT,
    "reportingManager" TEXT,
    "mentorName" TEXT,
    "internshipStatus" TEXT,
    "collegeName" TEXT,
    "degree" TEXT,
    "educationDepartment" TEXT,
    "currentYear" TEXT,
    "currentSemester" TEXT,
    "graduationYear" DOUBLE PRECISION,
    "cgpa" DOUBLE PRECISION,
    "collegeEmail" TEXT,
    "programmingLanguages" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "frameworks" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "databases" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "toolsAndTechnologies" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "softSkills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "legacy" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_documents" (
    "id" VARCHAR(24) NOT NULL DEFAULT (lpad(to_hex((floor(extract(epoch from clock_timestamp())))::bigint), 8, '0') || substr(md5(gen_random_uuid()::text), 1, 16)),
    "userId" VARCHAR(24) NOT NULL,
    "position" INTEGER NOT NULL,
    "documentName" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "fileName" TEXT,
    "fileUrl" TEXT NOT NULL,
    "publicId" TEXT,
    "fileType" TEXT,
    "fileSize" DOUBLE PRECISION,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verificationStatus" TEXT NOT NULL DEFAULT 'Uploaded',
    "verifiedById" VARCHAR(24),
    "remarks" TEXT,
    "legacy" JSONB,

    CONSTRAINT "user_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attendance" (
    "id" VARCHAR(24) NOT NULL DEFAULT (lpad(to_hex((floor(extract(epoch from clock_timestamp())))::bigint), 8, '0') || substr(md5(gen_random_uuid()::text), 1, 16)),
    "internId" VARCHAR(24),
    "attendanceDate" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Absent',
    "markedAt" TIMESTAMP(3),
    "legacy" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "attendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attendance_sessions" (
    "id" VARCHAR(24) NOT NULL DEFAULT (lpad(to_hex((floor(extract(epoch from clock_timestamp())))::bigint), 8, '0') || substr(md5(gen_random_uuid()::text), 1, 16)),
    "otpHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "generatedById" VARCHAR(24),
    "status" TEXT NOT NULL DEFAULT 'Active',
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "legacy" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "attendance_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "courses" (
    "id" VARCHAR(24) NOT NULL DEFAULT (lpad(to_hex((floor(extract(epoch from clock_timestamp())))::bigint), 8, '0') || substr(md5(gen_random_uuid()::text), 1, 16)),
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "duration" DOUBLE PRECISION NOT NULL,
    "level" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "totalSprints" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "icon" TEXT,
    "gradient" TEXT,
    "accent" TEXT,
    "legacy" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "courses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sprints" (
    "id" VARCHAR(24) NOT NULL DEFAULT (lpad(to_hex((floor(extract(epoch from clock_timestamp())))::bigint), 8, '0') || substr(md5(gen_random_uuid()::text), 1, 16)),
    "courseId" VARCHAR(24) NOT NULL,
    "sprintNumber" DOUBLE PRECISION NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "legacy" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sprints_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lessons" (
    "id" VARCHAR(24) NOT NULL DEFAULT (lpad(to_hex((floor(extract(epoch from clock_timestamp())))::bigint), 8, '0') || substr(md5(gen_random_uuid()::text), 1, 16)),
    "courseId" VARCHAR(24) NOT NULL,
    "sprintId" VARCHAR(24) NOT NULL,
    "day" DOUBLE PRECISION NOT NULL,
    "title" TEXT NOT NULL,
    "duration" TEXT NOT NULL,
    "topics" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "videoUrl" TEXT,
    "documentationUrl" TEXT,
    "legacy" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lessons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_assignments" (
    "id" VARCHAR(24) NOT NULL DEFAULT (lpad(to_hex((floor(extract(epoch from clock_timestamp())))::bigint), 8, '0') || substr(md5(gen_random_uuid()::text), 1, 16)),
    "courseName" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "totalDays" DOUBLE PRECISION NOT NULL,
    "assignmentType" TEXT NOT NULL,
    "assignedById" VARCHAR(24),
    "legacy" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "learning_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_assignment_interns" (
    "assignmentId" VARCHAR(24) NOT NULL,
    "internId" VARCHAR(24) NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "learning_assignment_interns_pkey" PRIMARY KEY ("assignmentId","internId")
);

-- CreateTable
CREATE TABLE "learning_tasks" (
    "id" VARCHAR(24) NOT NULL DEFAULT (lpad(to_hex((floor(extract(epoch from clock_timestamp())))::bigint), 8, '0') || substr(md5(gen_random_uuid()::text), 1, 16)),
    "assignmentId" VARCHAR(24) NOT NULL,
    "position" INTEGER NOT NULL,
    "dayNumber" DOUBLE PRECISION NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "learningObjectives" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "topics" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "duration" TEXT NOT NULL DEFAULT '',
    "legacy" JSONB,

    CONSTRAINT "learning_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_task_resources" (
    "id" VARCHAR(24) NOT NULL DEFAULT (lpad(to_hex((floor(extract(epoch from clock_timestamp())))::bigint), 8, '0') || substr(md5(gen_random_uuid()::text), 1, 16)),
    "taskId" VARCHAR(24) NOT NULL,
    "position" INTEGER NOT NULL,
    "title" TEXT NOT NULL DEFAULT '',
    "originalName" TEXT NOT NULL DEFAULT '',
    "fileName" TEXT NOT NULL DEFAULT '',
    "fileUrl" TEXT NOT NULL DEFAULT '',
    "publicId" TEXT NOT NULL DEFAULT '',
    "fileType" TEXT NOT NULL DEFAULT '',
    "fileSize" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "legacy" JSONB,

    CONSTRAINT "learning_task_resources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_submissions" (
    "id" VARCHAR(24) NOT NULL DEFAULT (lpad(to_hex((floor(extract(epoch from clock_timestamp())))::bigint), 8, '0') || substr(md5(gen_random_uuid()::text), 1, 16)),
    "taskId" VARCHAR(24) NOT NULL,
    "position" INTEGER NOT NULL,
    "internId" VARCHAR(24),
    "repositoryUrl" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'Not Submitted',
    "adminFeedback" TEXT NOT NULL DEFAULT '',
    "score" DOUBLE PRECISION,
    "submittedAt" TIMESTAMP(3),
    "reviewedAt" TIMESTAMP(3),
    "reviewedById" VARCHAR(24),
    "legacy" JSONB,

    CONSTRAINT "learning_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_submission_attempts" (
    "id" VARCHAR(24) NOT NULL DEFAULT (lpad(to_hex((floor(extract(epoch from clock_timestamp())))::bigint), 8, '0') || substr(md5(gen_random_uuid()::text), 1, 16)),
    "submissionId" VARCHAR(24) NOT NULL,
    "position" INTEGER NOT NULL,
    "repositoryUrl" TEXT NOT NULL,
    "submittedAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "legacy" JSONB,

    CONSTRAINT "learning_submission_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "projects" (
    "id" VARCHAR(24) NOT NULL DEFAULT (lpad(to_hex((floor(extract(epoch from clock_timestamp())))::bigint), 8, '0') || substr(md5(gen_random_uuid()::text), 1, 16)),
    "projectName" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "technologies" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "projectType" TEXT NOT NULL DEFAULT 'Individual',
    "status" TEXT NOT NULL DEFAULT 'Active',
    "createdById" VARCHAR(24),
    "legacy" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_interns" (
    "projectId" VARCHAR(24) NOT NULL,
    "internId" VARCHAR(24) NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "project_interns_pkey" PRIMARY KEY ("projectId","internId")
);

-- CreateTable
CREATE TABLE "project_tasks" (
    "id" VARCHAR(24) NOT NULL DEFAULT (lpad(to_hex((floor(extract(epoch from clock_timestamp())))::bigint), 8, '0') || substr(md5(gen_random_uuid()::text), 1, 16)),
    "projectId" VARCHAR(24) NOT NULL,
    "position" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "repositoryUrl" TEXT NOT NULL DEFAULT '',
    "submittedAt" TIMESTAMP(3),
    "reviewedAt" TIMESTAMP(3),
    "assignedToId" VARCHAR(24),
    "reviewedById" VARCHAR(24),
    "adminFeedback" TEXT NOT NULL DEFAULT '',
    "score" DOUBLE PRECISION,
    "legacy" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_task_submissions" (
    "id" VARCHAR(24) NOT NULL DEFAULT (lpad(to_hex((floor(extract(epoch from clock_timestamp())))::bigint), 8, '0') || substr(md5(gen_random_uuid()::text), 1, 16)),
    "taskId" VARCHAR(24) NOT NULL,
    "position" INTEGER NOT NULL,
    "attempt" DOUBLE PRECISION NOT NULL,
    "repositoryUrl" TEXT NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),
    "feedback" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'Submitted',
    "score" DOUBLE PRECISION,
    "legacy" JSONB,

    CONSTRAINT "project_task_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_internId_key" ON "users"("internId");

-- CreateIndex
CREATE UNIQUE INDEX "users_internshipId_key" ON "users"("internshipId");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE INDEX "users_createdAt_idx" ON "users"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "user_documents_userId_position_key" ON "user_documents"("userId", "position");

-- CreateIndex
CREATE INDEX "attendance_attendanceDate_idx" ON "attendance"("attendanceDate");

-- CreateIndex
CREATE UNIQUE INDEX "attendance_internId_attendanceDate_key" ON "attendance"("internId", "attendanceDate");

-- CreateIndex
CREATE INDEX "attendance_sessions_expiresAt_idx" ON "attendance_sessions"("expiresAt");

-- CreateIndex
CREATE INDEX "attendance_sessions_generatedById_status_idx" ON "attendance_sessions"("generatedById", "status");

-- CreateIndex
CREATE INDEX "attendance_sessions_status_expiresAt_idx" ON "attendance_sessions"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "courses_createdAt_idx" ON "courses"("createdAt");

-- CreateIndex
CREATE INDEX "sprints_courseId_sprintNumber_idx" ON "sprints"("courseId", "sprintNumber");

-- CreateIndex
CREATE INDEX "lessons_courseId_day_idx" ON "lessons"("courseId", "day");

-- CreateIndex
CREATE INDEX "learning_assignments_createdAt_idx" ON "learning_assignments"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "learning_assignment_interns_internId_idx" ON "learning_assignment_interns"("internId");

-- CreateIndex
CREATE INDEX "learning_tasks_assignmentId_dayNumber_idx" ON "learning_tasks"("assignmentId", "dayNumber");

-- CreateIndex
CREATE UNIQUE INDEX "learning_tasks_assignmentId_position_key" ON "learning_tasks"("assignmentId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "learning_task_resources_taskId_position_key" ON "learning_task_resources"("taskId", "position");

-- CreateIndex
CREATE INDEX "learning_submissions_internId_idx" ON "learning_submissions"("internId");

-- CreateIndex
CREATE INDEX "learning_submissions_status_idx" ON "learning_submissions"("status");

-- CreateIndex
CREATE UNIQUE INDEX "learning_submissions_taskId_position_key" ON "learning_submissions"("taskId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "learning_submission_attempts_submissionId_position_key" ON "learning_submission_attempts"("submissionId", "position");

-- CreateIndex
CREATE INDEX "projects_createdAt_idx" ON "projects"("createdAt");

-- CreateIndex
CREATE INDEX "projects_updatedAt_idx" ON "projects"("updatedAt");

-- CreateIndex
CREATE INDEX "project_interns_internId_idx" ON "project_interns"("internId");

-- CreateIndex
CREATE INDEX "project_tasks_assignedToId_idx" ON "project_tasks"("assignedToId");

-- CreateIndex
CREATE INDEX "project_tasks_status_idx" ON "project_tasks"("status");

-- CreateIndex
CREATE UNIQUE INDEX "project_tasks_projectId_position_key" ON "project_tasks"("projectId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "project_task_submissions_taskId_position_key" ON "project_task_submissions"("taskId", "position");

-- AddForeignKey
ALTER TABLE "user_documents" ADD CONSTRAINT "user_documents_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_documents" ADD CONSTRAINT "user_documents_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_internId_fkey" FOREIGN KEY ("internId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_sessions" ADD CONSTRAINT "attendance_sessions_generatedById_fkey" FOREIGN KEY ("generatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sprints" ADD CONSTRAINT "sprints_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_sprintId_fkey" FOREIGN KEY ("sprintId") REFERENCES "sprints"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_assignments" ADD CONSTRAINT "learning_assignments_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_assignment_interns" ADD CONSTRAINT "learning_assignment_interns_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "learning_assignments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_assignment_interns" ADD CONSTRAINT "learning_assignment_interns_internId_fkey" FOREIGN KEY ("internId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_tasks" ADD CONSTRAINT "learning_tasks_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "learning_assignments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_task_resources" ADD CONSTRAINT "learning_task_resources_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "learning_tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_submissions" ADD CONSTRAINT "learning_submissions_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "learning_tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_submissions" ADD CONSTRAINT "learning_submissions_internId_fkey" FOREIGN KEY ("internId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_submissions" ADD CONSTRAINT "learning_submissions_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_submission_attempts" ADD CONSTRAINT "learning_submission_attempts_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "learning_submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_interns" ADD CONSTRAINT "project_interns_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_interns" ADD CONSTRAINT "project_interns_internId_fkey" FOREIGN KEY ("internId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_tasks" ADD CONSTRAINT "project_tasks_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_tasks" ADD CONSTRAINT "project_tasks_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_tasks" ADD CONSTRAINT "project_tasks_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_task_submissions" ADD CONSTRAINT "project_task_submissions_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "project_tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- =====================================================================
-- CHECK constraints mirroring the Mongoose enum/min/max validators
-- (Mongoose enum validators also allowed null/undefined).
-- =====================================================================
ALTER TABLE "users" ADD CONSTRAINT "users_role_check" CHECK ("role" IN ('intern', 'admin', 'hr'));
ALTER TABLE "users" ADD CONSTRAINT "users_gender_check" CHECK ("gender" IS NULL OR "gender" IN ('Male', 'Female', 'Other'));
ALTER TABLE "users" ADD CONSTRAINT "users_internshipType_check" CHECK ("internshipType" IS NULL OR "internshipType" IN ('Online', 'Offline', 'Hybrid'));
ALTER TABLE "users" ADD CONSTRAINT "users_internshipStatus_check" CHECK ("internshipStatus" IS NULL OR "internshipStatus" IN ('Active', 'Pending', 'Completed', 'On Hold', 'Terminated'));
ALTER TABLE "users" ADD CONSTRAINT "users_degree_check" CHECK ("degree" IS NULL OR "degree" IN ('B.E', 'B.Tech', 'B.Sc', 'BCA', 'M.E', 'M.Tech', 'MCA', ''));
ALTER TABLE "users" ADD CONSTRAINT "users_cgpa_check" CHECK ("cgpa" IS NULL OR ("cgpa" >= 0 AND "cgpa" <= 10));

ALTER TABLE "user_documents" ADD CONSTRAINT "user_documents_category_check" CHECK ("category" IN ('Personal', 'Academic', 'Internship'));
ALTER TABLE "user_documents" ADD CONSTRAINT "user_documents_verificationStatus_check" CHECK ("verificationStatus" IN ('Uploaded', 'Pending', 'Verified', 'Rejected'));

ALTER TABLE "attendance" ADD CONSTRAINT "attendance_status_check" CHECK ("status" IN ('Present', 'Absent'));
ALTER TABLE "attendance_sessions" ADD CONSTRAINT "attendance_sessions_status_check" CHECK ("status" IN ('Active', 'Expired', 'Closed'));

ALTER TABLE "courses" ADD CONSTRAINT "courses_level_check" CHECK ("level" IN ('Beginner', 'Intermediate', 'Advanced'));
ALTER TABLE "courses" ADD CONSTRAINT "courses_type_check" CHECK ("type" IN ('Long', 'Short'));
ALTER TABLE "courses" ADD CONSTRAINT "courses_status_check" CHECK ("status" IN ('Active', 'Inactive'));

ALTER TABLE "learning_assignments" ADD CONSTRAINT "learning_assignments_assignmentType_check" CHECK ("assignmentType" IN ('Daily', 'Module'));
ALTER TABLE "learning_assignments" ADD CONSTRAINT "learning_assignments_totalDays_check" CHECK ("totalDays" >= 1);
ALTER TABLE "learning_submissions" ADD CONSTRAINT "learning_submissions_status_check" CHECK ("status" IN ('Not Submitted', 'Submitted', 'Changes Requested', 'Verified'));
ALTER TABLE "learning_submissions" ADD CONSTRAINT "learning_submissions_score_check" CHECK ("score" IS NULL OR "score" >= 0);

ALTER TABLE "projects" ADD CONSTRAINT "projects_projectType_check" CHECK ("projectType" IN ('Individual', 'Team'));
ALTER TABLE "projects" ADD CONSTRAINT "projects_status_check" CHECK ("status" IN ('Active', 'Completed', 'Inactive'));
ALTER TABLE "project_tasks" ADD CONSTRAINT "project_tasks_status_check" CHECK ("status" IN ('Pending', 'Submitted', 'Changes Requested', 'Completed'));
ALTER TABLE "project_tasks" ADD CONSTRAINT "project_tasks_score_check" CHECK ("score" IS NULL OR "score" >= 0);
ALTER TABLE "project_task_submissions" ADD CONSTRAINT "project_task_submissions_status_check" CHECK ("status" IN ('Submitted', 'Changes Requested', 'Completed'));
ALTER TABLE "project_task_submissions" ADD CONSTRAINT "project_task_submissions_score_check" CHECK ("score" IS NULL OR "score" >= 0);
