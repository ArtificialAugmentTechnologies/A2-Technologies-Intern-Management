const { legacyFields, refId, byPosition } = require("./serialize");
const { pickUser } = require("./user");

// Builds the Prisma include tree. Each `populate*` option names the user
// fields to return, mirroring Mongoose .populate(path, "fields").
const projectInclude = ({ populateInterns, populateCreatedBy, populateAssignedTo } = {}) => ({
  interns: {
    orderBy: { position: "asc" },
    ...(populateInterns ? { include: { intern: true } } : {}),
  },
  ...(populateCreatedBy ? { createdBy: true } : {}),
  tasks: {
    orderBy: { position: "asc" },
    include: {
      submissionHistory: { orderBy: { position: "asc" } },
      ...(populateAssignedTo ? { assignedTo: true } : {}),
    },
  },
});

const historyToJSON = (entry) => ({
  ...legacyFields(entry.legacy),
  attempt: entry.attempt,
  repositoryUrl: entry.repositoryUrl,
  submittedAt: entry.submittedAt,
  reviewedAt: entry.reviewedAt ?? null,
  feedback: entry.feedback,
  status: entry.status,
  score: entry.score ?? null,
  _id: entry.id,
});

const projectTaskToJSON = (task, { populateAssignedTo } = {}) => ({
  ...legacyFields(task.legacy),
  title: task.title,
  description: task.description,
  status: task.status,
  inProgress: task.inProgress,
  repositoryUrl: task.repositoryUrl,
  submittedAt: task.submittedAt ?? null,
  reviewedAt: task.reviewedAt ?? null,
  assignedTo: populateAssignedTo
    ? pickUser(task.assignedTo, populateAssignedTo)
    : refId(task.assignedToId, task.legacy, "assignedTo"),
  reviewedBy: refId(task.reviewedById, task.legacy, "reviewedBy"),
  adminFeedback: task.adminFeedback,
  score: task.score ?? null,
  submissionHistory: (task.submissionHistory ?? []).slice().sort(byPosition).map(historyToJSON),
  _id: task.id,
  createdAt: task.createdAt,
  updatedAt: task.updatedAt,
});

// options: { populateInterns: [fields], populateCreatedBy: [fields], populateAssignedTo: [fields] }
const projectToJSON = (project, options = {}) => {
  const interns = (project.interns ?? []).slice().sort(byPosition);

  return {
    ...legacyFields(project.legacy),
    _id: project.id,
    projectName: project.projectName,
    description: project.description,
    internIds: options.populateInterns
      ? interns.map((row) => pickUser(row.intern, options.populateInterns)).filter(Boolean)
      : interns.map((row) => row.internId),
    startDate: project.startDate,
    endDate: project.endDate,
    technologies: project.technologies ?? [],
    projectType: project.projectType,
    tasks: (project.tasks ?? []).slice().sort(byPosition).map((task) => projectTaskToJSON(task, options)),
    status: project.status,
    createdBy: options.populateCreatedBy
      ? pickUser(project.createdBy, options.populateCreatedBy)
      : refId(project.createdById, project.legacy, "createdBy"),
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
};

module.exports = { projectInclude, projectToJSON, projectTaskToJSON, historyToJSON };
