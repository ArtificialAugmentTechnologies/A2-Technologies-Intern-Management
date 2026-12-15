const { compact, legacyFields } = require("./serialize");

// `sprint` (optional) mimics .populate("sprintId", "sprintNumber title").
const lessonToJSON = (lesson) => ({
  ...legacyFields(lesson.legacy),
  ...compact({
    _id: lesson.id,
    courseId: lesson.courseId,
    sprintId: lesson.sprint
      ? {
          _id: lesson.sprint.id,
          sprintNumber: lesson.sprint.sprintNumber,
          title: lesson.sprint.title,
        }
      : lesson.sprintId,
    day: lesson.day,
    title: lesson.title,
    duration: lesson.duration,
    topics: lesson.topics ?? [],
    videoUrl: lesson.videoUrl,
    documentationUrl: lesson.documentationUrl,
    createdAt: lesson.createdAt,
    updatedAt: lesson.updatedAt,
  }),
});

module.exports = { lessonToJSON };
