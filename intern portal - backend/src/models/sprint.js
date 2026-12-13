const mongoose = require("mongoose");

const sprintSchema = new mongoose.Schema(
  {
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },

    sprintNumber: {
      type: Number,
      required: true,
    },

    title: {
      type: String,
      required: true,
    },

    description: String,

    startDate: Date,
    endDate: Date,
  },
  { timestamps: true },
);

module.exports = mongoose.model("Sprint", sprintSchema);
