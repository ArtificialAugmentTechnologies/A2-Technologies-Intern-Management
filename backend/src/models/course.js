const { compact, legacyFields } = require("./serialize");

const courseToJSON = (course) => ({
  ...legacyFields(course.legacy),
  ...compact({
    _id: course.id,
    title: course.title,
    description: course.description,
    category: course.category,
    duration: course.duration,
    level: course.level,
    type: course.type,
    totalSprints: course.totalSprints,
    status: course.status,
    icon: course.icon,
    gradient: course.gradient,
    accent: course.accent,
    createdAt: course.createdAt,
    updatedAt: course.updatedAt,
  }),
});

module.exports = { courseToJSON };
