const prisma = require("../config/prisma");
const { getInternCategory } = require("./internCategory");
const { getTodayDate } = require("./attendanceCron");

// The daily job writes an "Absent" row for every intern on every calendar day.
// Only some of those days may count towards a percentage:
//   1. Days when attendance was really taken (an OTP was generated, or somebody
//      was marked: markedAt is only empty on the rows of the daily job and on
//      imported Present rows). Nobody can attend on any other day.
//   2. From the joining date (or the first Present day, if that is earlier).
//   3. Until the end date. Without an end date, a 4 / 15 / 45 Days intern is
//      counted for their first 4 / 15 / 45 attendance days.
const CATEGORY_DAYS = { "4days": 4, "15days": 15, "45days": 45 };

const indiaDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const toDate = (value) => (value ? indiaDate.format(value) : null);

const percent = (part, total) => (total ? Math.round((part / total) * 100) : 0);

const countForIntern = (user, rows, attendanceDays) => {
  const firstPresent = rows.find((row) => row.status === "Present")?.attendanceDate;
  const joined = toDate(user.joiningDate);
  const start = [joined, firstPresent].filter(Boolean).sort()[0] || "";
  const end = toDate(user.internshipEndDate);

  let records = rows.filter(
    (row) =>
      attendanceDays.has(row.attendanceDate) &&
      row.attendanceDate >= start &&
      (!end || row.attendanceDate <= end),
  );

  const maxDays = CATEGORY_DAYS[getInternCategory(user.internshipDuration)];
  if (!end && maxDays) records = records.slice(0, maxDays);

  const present = records.filter((row) => row.status === "Present").length;

  return {
    present,
    absent: records.length - present,
    total: records.length,
    percentage: percent(present, records.length),
    records, // oldest first
  };
};

// users: rows with id, joiningDate, internshipEndDate and internshipDuration.
// Returns Map(userId -> { present, absent, total, percentage, records }).
const getAttendanceStats = async (users) => {
  const today = getTodayDate();

  const [sessions, markedDays, rows] = await Promise.all([
    prisma.attendanceSession.findMany({ select: { createdAt: true } }),
    prisma.attendance.findMany({
      where: { OR: [{ status: "Present" }, { markedAt: { not: null } }] },
      distinct: ["attendanceDate"],
      select: { attendanceDate: true },
    }),
    prisma.attendance.findMany({
      where: {
        internId: { in: users.map((user) => user.id) },
        attendanceDate: { lte: today },
      },
      orderBy: { attendanceDate: "asc" },
    }),
  ]);

  const attendanceDays = new Set([
    ...sessions.map((session) => toDate(session.createdAt)),
    ...markedDays.map((row) => row.attendanceDate),
  ]);

  const rowsByIntern = new Map(users.map((user) => [user.id, []]));
  for (const row of rows) rowsByIntern.get(row.internId).push(row);

  return new Map(
    users.map((user) => [
      user.id,
      countForIntern(user, rowsByIntern.get(user.id), attendanceDays),
    ]),
  );
};

module.exports = { getAttendanceStats, countForIntern };
