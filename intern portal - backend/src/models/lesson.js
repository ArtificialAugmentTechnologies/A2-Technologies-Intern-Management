const mongoose = require("mongoose");

const lessonSchema = new mongoose.Schema(
  {
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },

    sprintId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Sprint",
      required: true,
    },

    day: {
      type: Number,
      required: true,
    },

    title: {
      type: String,
      required: true,
    },

    duration: {
      type: String,
      required: true,
    },

    topics: [
      {
        type: String,
      },
    ],

    videoUrl: String,
    documentationUrl: String,
  },
  { timestamps: true },
);

module.exports = mongoose.model("Lesson", lessonSchema);
