const { compact, legacyFields } = require("./serialize");

const sprintToJSON = (sprint) => ({
  ...legacyFields(sprint.legacy),
  ...compact({
    _id: sprint.id,
    courseId: sprint.courseId,
    sprintNumber: sprint.sprintNumber,
    title: sprint.title,
    description: sprint.description,
    startDate: sprint.startDate,
    endDate: sprint.endDate,
    createdAt: sprint.createdAt,
    updatedAt: sprint.updatedAt,
  }),
});

module.exports = { sprintToJSON };
