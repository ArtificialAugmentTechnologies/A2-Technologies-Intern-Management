const { legacyFields, refId, byPosition } = require("./serialize");

// Full include tree: assignment -> interns, tasks -> resources,
// submissions -> attempts (all ordered by their original array position).
const learningAssignmentInclude = {
  interns: { orderBy: { position: "asc" } },
  tasks: {
    orderBy: { position: "asc" },
    include: {
      resources: { orderBy: { position: "asc" } },
      submissions: {
        orderBy: { position: "asc" },
        include: { attempts: { orderBy: { position: "asc" } } },
      },
    },
  },
};

const attemptToJSON = (attempt) => ({
  ...legacyFields(attempt.legacy),
  repositoryUrl: attempt.repositoryUrl,
  submittedAt: attempt.submittedAt,
  _id: attempt.id,
});

const submissionToJSON = (submission) => ({
  ...legacyFields(submission.legacy),
  internId: refId(submission.internId, submission.legacy, "internId"),
  repositoryUrl: submission.repositoryUrl,
  status: submission.status,
  progress: submission.progress,
  adminFeedback: submission.adminFeedback,
  score: submission.score ?? null,
  submittedAt: submission.submittedAt ?? null,
  reviewedAt: submission.reviewedAt ?? null,
  reviewedBy: refId(submission.reviewedById, submission.legacy, "reviewedBy"),
  attempts: (submission.attempts ?? []).slice().sort(byPosition).map(attemptToJSON),
  _id: submission.id,
});

const resourceToJSON = (resource) => ({
  ...legacyFields(resource.legacy),
  title: resource.title,
  originalName: resource.originalName,
  fileName: resource.fileName,
  fileUrl: resource.fileUrl,
  publicId: resource.publicId,
  fileType: resource.fileType,
  fileSize: resource.fileSize,
  _id: resource.id,
});

const learningTaskToJSON = (task) => ({
  ...legacyFields(task.legacy),
  dayNumber: task.dayNumber,
  title: task.title,
  description: task.description,
  learningObjectives: task.learningObjectives ?? [],
  topics: task.topics ?? [],
  resources: (task.resources ?? []).slice().sort(byPosition).map(resourceToJSON),
  duration: task.duration,
  submissions: (task.submissions ?? []).slice().sort(byPosition).map(submissionToJSON),
  _id: task.id,
});

const learningAssignmentToJSON = (assignment) => ({
  ...legacyFields(assignment.legacy),
  _id: assignment.id,
  courseName: assignment.courseName,
  description: assignment.description,
  startDate: assignment.startDate,
  endDate: assignment.endDate,
  totalDays: assignment.totalDays,
  assignmentType: assignment.assignmentType,
  internIds: (assignment.interns ?? []).slice().sort(byPosition).map((row) => row.internId),
  assignedBy: refId(assignment.assignedById, assignment.legacy, "assignedBy"),
  tasks: (assignment.tasks ?? []).slice().sort(byPosition).map(learningTaskToJSON),
  createdAt: assignment.createdAt,
  updatedAt: assignment.updatedAt,
});

module.exports = {
  learningAssignmentInclude,
  learningAssignmentToJSON,
  learningTaskToJSON,
  submissionToJSON,
  attemptToJSON,
};
