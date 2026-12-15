const { legacyFields, refId } = require("./serialize");

// Mongoose Attendance document shape.
// internId stays the raw id (or populated user when `intern` is provided).
const attendanceToJSON = (record) => ({
  ...legacyFields(record.legacy),
  _id: record.id,
  internId: refId(record.internId, record.legacy, "internId"),
  attendanceDate: record.attendanceDate,
  status: record.status,
  markedAt: record.markedAt ?? null,
  createdAt: record.createdAt,
  updatedAt: record.updatedAt,
});

module.exports = { attendanceToJSON };
