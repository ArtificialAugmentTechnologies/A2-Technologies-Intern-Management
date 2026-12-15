const { legacyFields, refId } = require("./serialize");

const attendanceSessionToJSON = (session) => ({
  ...legacyFields(session.legacy),
  _id: session.id,
  otpHash: session.otpHash,
  expiresAt: session.expiresAt,
  generatedBy: refId(session.generatedById, session.legacy, "generatedBy"),
  status: session.status,
  generatedAt: session.generatedAt,
  createdAt: session.createdAt,
  updatedAt: session.updatedAt,
});

module.exports = { attendanceSessionToJSON };
