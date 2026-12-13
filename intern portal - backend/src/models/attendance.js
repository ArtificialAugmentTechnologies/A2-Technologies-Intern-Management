const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
  {
    internId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    attendanceDate: {
      type: String,
      required: true,
    },

    status: {
      type: String,
      enum: ["Present", "Absent"],
      default: "Absent",
    },

    markedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// One intern - one attendance record per day
attendanceSchema.index(
  {
    internId: 1,
    attendanceDate: 1,
  },
  {
    unique: true,
  },
);

module.exports = mongoose.model("Attendance", attendanceSchema);
