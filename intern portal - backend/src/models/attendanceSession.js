const mongoose = require("mongoose");

const attendanceSessionSchema = new mongoose.Schema(
  {
    otpHash: {
      type: String,
      required: true,
    },

    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },

    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: ["Active", "Expired", "Closed"],
      default: "Active",
    },

    generatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

attendanceSessionSchema.index({
  generatedBy: 1,
  status: 1,
});

module.exports = mongoose.model("AttendanceSession", attendanceSessionSchema);
