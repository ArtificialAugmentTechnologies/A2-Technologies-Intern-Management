const cron = require("node-cron");
const prisma = require("../config/prisma");

const getTodayDate = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

const createDailyAttendance = async () => {
  const today = getTodayDate();

  const interns = await prisma.user.findMany({
    where: { role: "intern" },
    select: { id: true },
  });

  if (interns.length > 0) {
    // Equivalent of bulk upsert with $setOnInsert: existing rows for today
    // (Present or Absent) are left untouched thanks to the
    // (internId, attendanceDate) unique constraint + ON CONFLICT DO NOTHING.
    await prisma.attendance.createMany({
      data: interns.map((intern) => ({
        internId: intern.id,
        attendanceDate: today,
        status: "Absent",
        markedAt: null,
      })),
      skipDuplicates: true,
    });
  }

  console.log(`Daily attendance initialized for ${today}`);
};

const runDailyAttendance = () =>
  createDailyAttendance().catch((error) =>
    console.error("Daily Attendance Error:", error),
  );

const startAttendanceCron = () => {
  // Every day morning 9 AM
  cron.schedule("0 9 * * *", runDailyAttendance, {
    timezone: "Asia/Kolkata",
  });

  runDailyAttendance();
};

module.exports = {
  startAttendanceCron,
  createDailyAttendance,
  getTodayDate,
};
