const express = require("express");
const crypto = require("crypto");

const Attendance = require("../models/attendance");
const User = require("../models/user");

const userAuth = require("../middleware/auth");
const adminAuth = require("../middleware/adminAuth");
const AttendanceSession = require("../models/attendanceSession");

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

      // Close previous active sessions
      await AttendanceSession.updateMany(
        { status: "Active" },
        { $set: { status: "Closed" } },
      );

      // OTP validity: 20 seconds
      const expiresAt = new Date(Date.now() + 60 * 1000);

      const session = await AttendanceSession.create({
        otpHash,
        expiresAt,
        generatedBy: req.user._id,
        status: "Active",
      });

      return res.status(201).json({
        success: true,
        message: "Attendance OTP generated successfully",
        otp,
        sessionId: session._id,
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

    const session = await AttendanceSession.findOne({
      status: "Active",
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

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
    const session = await AttendanceSession.findOne({
      status: "Active",
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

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
    const attendanceRecord = await Attendance.findOneAndUpdate(
      {
        internId: req.user._id,
        attendanceDate,
        status: "Absent",
      },
      {
        $set: {
          status: "Present",
          markedAt: new Date(),
        },
        $setOnInsert: {
          internId: req.user._id,
          attendanceDate,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );

    return res.status(200).json({
      success: true,
      message: "Attendance marked successfully",
      attendance: attendanceRecord,
    });
  } catch (error) {
    if (error.code === 11000) {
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

    const records = await Attendance.find({
      internId: req.user._id,
      attendanceDate: { $lte: today },
    }).sort({ attendanceDate: -1 });

    const presentDays = records.filter(
      (record) => record.status === "Present",
    ).length;

    const absentDays = records.filter(
      (record) => record.status === "Absent",
    ).length;

    const totalWorkingDays = records.length;

    const attendancePercentage =
      totalWorkingDays > 0
        ? Math.round((presentDays / totalWorkingDays) * 100)
        : 0;

    const todayAttendance =
      records.find((record) => record.attendanceDate === today) || null;

    return res.status(200).json({
      success: true,
      today,
      todayAttendance,
      stats: {
        presentDays,
        absentDays,
        totalWorkingDays,
        attendancePercentage,
      },
      history: records,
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

    const totalInterns = await User.countDocuments({
      role: "intern",
    });

    const attendanceRecords = await Attendance.find({
      attendanceDate: today,
    })
      .populate("internId", "fullName email personalDetails.internId")
      .sort({ markedAt: -1 });

    const presentCount = attendanceRecords.filter(
      (record) => record.status === "Present",
    ).length;

    const absentCount = attendanceRecords.filter(
      (record) => record.status === "Absent",
    ).length;

    const percentage =
      totalInterns > 0 ? Math.round((presentCount / totalInterns) * 100) : 0;

    const formattedAttendance = attendanceRecords.map((record) => ({
      id: record._id,
      name: record.internId?.fullName || "Unknown",
      email: record.internId?.email || "",
      internId: record.internId?.personalDetails?.internId || "",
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

module.exports = attendance;
