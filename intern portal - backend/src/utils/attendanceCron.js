const cron = require("node-cron");
const User = require("../models/user");
const Attendance = require("../models/attendance");

const getTodayDate = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

const createDailyAttendance = async () => {
  try {
    const today = getTodayDate();

    const interns = await User.find({
      role: "intern",
    }).select("_id");

    const operations = interns.map((intern) => ({
      updateOne: {
        filter: {
          internId: intern._id,
          attendanceDate: today,
        },
        update: {
          $setOnInsert: {
            internId: intern._id,
            attendanceDate: today,
            status: "Absent",
            markedAt: null,
          },
        },
        upsert: true,
      },
    }));

    if (operations.length > 0) {
      await Attendance.bulkWrite(operations, {
        ordered: false,
      });
    }

    console.log(`Daily attendance initialized for ${today}`);
  } catch (error) {
    console.error("Daily Attendance Error:", error);
  }
};

const startAttendanceCron = () => {
  // Every day morning 9 AM
  cron.schedule("0 9 * * *", createDailyAttendance, {
    timezone: "Asia/Kolkata",
  });

  createDailyAttendance();
};

module.exports = {
  startAttendanceCron,
  createDailyAttendance,
  getTodayDate,
};
