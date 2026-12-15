const express = require("express");
const crypto = require("crypto");

const prisma = require("../config/prisma");
const { attendanceToJSON } = require("../models/attendance");
const { isUniqueViolation } = require("../utils/ids");
const { getInternCategory } = require("../utils/internCategory");
const { getAttendanceStats } = require("../utils/attendanceStats");

const userAuth = require("../middleware/auth");
const adminAuth = require("../middleware/adminAuth");

const attendance = express.Router();

// -----------------------------------------
// INDIA DATE HELPER
// -----------------------------------------
const getTodayDate = () => {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
};

// -----------------------------------------
// 1. GENERATE ATTENDANCE OTP - ADMIN
// -----------------------------------------

attendance.post(
  "/generateAttendanceOTP",
  userAuth,
  adminAuth,
  async (req, res) => {
    try {
      const otp = crypto.randomInt(100000, 1000000).toString();

      const otpHash = crypto.createHash("sha256").update(otp).digest("hex");

      // OTP validity: 60 seconds
      const expiresAt = new Date(Date.now() + 60 * 1000);

      // Close previous active sessions and open the new one atomically
      const session = await prisma.$transaction(async (tx) => {
        await tx.attendanceSession.updateMany({
          where: { status: "Active" },
          data: { status: "Closed" },
        });

        return tx.attendanceSession.create({
          data: {
            otpHash,
            expiresAt,
            generatedById: req.user._id,
            status: "Active",
          },
        });
      });

      return res.status(201).json({
        success: true,
        message: "Attendance OTP generated successfully",
        otp,
        sessionId: session.id,
        expiresAt,
        validity: 60,
      });
    } catch (error) {
      console.error("Generate OTP Error:", error);

      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  },
);

// Latest active, unexpired OTP session (or null)
const findActiveSession = () =>
  prisma.attendanceSession.findFirst({
    where: { status: "Active", expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });

// -----------------------------------------
// 2. GET ACTIVE OTP SESSION - INTERN
// -----------------------------------------

attendance.get("/activeSession", userAuth, async (req, res) => {
  try {
    if (req.user.role !== "intern") {
      return res.status(403).json({
        success: false,
        message: "Intern access only",
      });
    }

    const session = await findActiveSession();

    if (!session) {
      return res.status(200).json({
        success: true,
        isActive: false,
        expiresAt: null,
        remainingSeconds: 0,
      });
    }

    const remainingSeconds = Math.max(
      0,
      Math.ceil((session.expiresAt.getTime() - Date.now()) / 1000),
    );

    return res.status(200).json({
      success: true,
      isActive: remainingSeconds > 0,
      expiresAt: session.expiresAt,
      remainingSeconds,
    });
  } catch (error) {
    console.error("Active Session Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// -----------------------------------------
// 3. MARK ATTENDANCE - INTERN
// -----------------------------------------

attendance.post("/markAttendance", userAuth, async (req, res) => {
  try {
    if (req.user.role !== "intern") {
      return res.status(403).json({
        success: false,
        message: "Only interns can mark attendance",
      });
    }

    const { otp } = req.body;

    if (!otp || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 6-digit OTP",
      });
    }

    const attendanceDate = getTodayDate();

    // Find active OTP session
    const session = await findActiveSession();

    if (!session) {
      return res.status(400).json({
        success: false,
        message: "OTP expired or no active session found",
      });
    }

    // Verify OTP
    const enteredHash = crypto.createHash("sha256").update(otp).digest("hex");

    const isValid = crypto.timingSafeEqual(
      Buffer.from(enteredHash, "hex"),
      Buffer.from(session.otpHash, "hex"),
    );

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: "Incorrect OTP. Please try again.",
      });
    }

    // Update existing Absent record to Present.
    // If today's record doesn't exist, create a Present record.
    // If a Present record already exists, the insert hits the
    // (internId, attendanceDate) unique constraint -> 409 (same as MongoDB E11000).
    const markedAt = new Date();

    const attendanceRecord = await prisma.$transaction(async (tx) => {
      const updated = await tx.attendance.updateMany({
        where: { internId: req.user._id, attendanceDate, status: "Absent" },
        data: { status: "Present", markedAt },
      });

      if (updated.count > 0) {
        return tx.attendance.findFirst({
          where: { internId: req.user._id, attendanceDate },
        });
      }

      return tx.attendance.create({
        data: {
          internId: req.user._id,
          attendanceDate,
          status: "Present",
          markedAt,
        },
      });
    });

    return res.status(200).json({
      success: true,
      message: "Attendance marked successfully",
      attendance: attendanceToJSON(attendanceRecord),
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return res.status(409).json({
        success: false,
        message: "You have already marked attendance today",
      });
    }

    console.error("Mark Attendance Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// -----------------------------------------
// 4. GET MY ATTENDANCE - INTERN
// -----------------------------------------

attendance.get("/myAttendance", userAuth, async (req, res) => {
  try {
    if (req.user.role !== "intern") {
      return res.status(403).json({
        success: false,
        message: "Intern access only",
      });
    }

    const today = getTodayDate();

    const [user, todayRow] = await Promise.all([
      prisma.user.findUnique({ where: { id: req.user._id } }),
      prisma.attendance.findFirst({
        where: { internId: req.user._id, attendanceDate: today },
      }),
    ]);

    // The same counted days as the admin report and the college summary.
    const stats = (await getAttendanceStats([user])).get(user.id);

    return res.status(200).json({
      success: true,
      today,
      todayAttendance: todayRow ? attendanceToJSON(todayRow) : null,
      stats: {
        presentDays: stats.present,
        absentDays: stats.absent,
        totalWorkingDays: stats.total,
        attendancePercentage: stats.percentage,
      },
      history: stats.records.map(attendanceToJSON).reverse(),
    });
  } catch (error) {
    console.error("My Attendance Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// -----------------------------------------
// 5. GET TODAY ATTENDANCE - ADMIN
// -----------------------------------------

attendance.get("/getTodayAttendance", userAuth, adminAuth, async (req, res) => {
  try {
    const today = getTodayDate();

    const totalInterns = await prisma.user.count({
      where: { role: "intern" },
    });

    // MongoDB sorted markedAt descending with nulls last.
    const attendanceRecords = await prisma.attendance.findMany({
      where: { attendanceDate: today },
      include: {
        intern: {
          select: { fullName: true, email: true, internId: true },
        },
      },
      orderBy: { markedAt: { sort: "desc", nulls: "last" } },
    });

    const presentCount = attendanceRecords.filter(
      (record) => record.status === "Present",
    ).length;

    const absentCount = attendanceRecords.filter(
      (record) => record.status === "Absent",
    ).length;

    const percentage =
      totalInterns > 0 ? Math.round((presentCount / totalInterns) * 100) : 0;

    const formattedAttendance = attendanceRecords.map((record) => ({
      id: record.id,
      name: record.intern?.fullName || "Unknown",
      email: record.intern?.email || "",
      internId: record.intern?.internId || "",
      status: record.status,
      time: record.markedAt,
    }));

    return res.status(200).json({
      success: true,
      date: today,
      stats: {
        totalInterns,
        presentCount,
        absentCount,
        percentage,
      },
      attendance: formattedAttendance,
    });
  } catch (error) {
    console.error("Get Today Attendance Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// -----------------------------------------
// 6. ATTENDANCE REPORT - ADMIN
// Every intern of the four internship types with their counted days.
// -----------------------------------------

attendance.get("/getAttendanceReport", userAuth, adminAuth, async (req, res) => {
  try {
    const users = (
      await prisma.user.findMany({
        where: { role: "intern" },
        orderBy: { fullName: "asc" },
      })
    ).filter((user) => getInternCategory(user.internshipDuration));

    const stats = await getAttendanceStats(users);

    return res.status(200).json({
      success: true,
      interns: users.map((user) => {
        const { records, ...totals } = stats.get(user.id);

        return {
          _id: user.id,
          name: user.fullName,
          internId: user.internId || "",
          category: getInternCategory(user.internshipDuration),
          domain: user.internshipDomain || "",
          college: user.collegeName || "",
          degree: user.degree || "",
          department: user.educationDepartment || "",
          joiningDate: user.joiningDate,
          ...totals,
          records: records.map((record) => ({
            date: record.attendanceDate,
            status: record.status,
            markedAt: record.markedAt,
          })),
        };
      }),
    });
  } catch (error) {
    console.error("Attendance Report Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load the attendance report.",
    });
  }
});

module.exports = attendance;
