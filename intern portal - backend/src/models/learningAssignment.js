const mongoose = require("mongoose");


const submissionAttemptSchema = new mongoose.Schema(
  {
    repositoryUrl: {
      type: String,
      required: true,
      trim: true,
    },

    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true },
);

// ==========================================
// 2. INTERN SUBMISSION SCHEMA
// ==========================================
const submissionSchema = new mongoose.Schema(
  {
    // Which intern submitted this task
    internId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    repositoryUrl: {
      type: String,
      default: "",
      trim: true,
    },

    // Submission workflow
    status: {
      type: String,
      enum: ["Not Submitted", "Submitted", "Changes Requested", "Verified"],
      default: "Not Submitted",
    },

    adminFeedback: {
      type: String,
      default: "",
      trim: true,
    },

    score: {
      type: Number,
      default: null,
      min: 0,
    },

    submittedAt: {
      type: Date,
      default: null,
    },

    reviewedAt: {
      type: Date,
      default: null,
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // Previous submissions and resubmissions
    attempts: {
      type: [submissionAttemptSchema],
      default: [],
    },
  },
  { _id: true },
);

// ==========================================
// 3. ASSIGNMENT TASK SCHEMA
// ==========================================
const assignmentTaskSchema = new mongoose.Schema(
  {
    dayNumber: {
      type: Number,
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
    },

    learningObjectives: {
      type: [String],
      default: [],
    },

    topics: {
      type: [String],
      default: [],
    },

    resources: [
      {
        title: {
          type: String,
          default: "",
        },

        originalName: {
          type: String,
          default: "",
        },

        fileName: {
          type: String,
          default: "",
        },

        fileUrl: {
          type: String,
          default: "",
        },

        publicId: {
          type: String,
          default: "",
        },

        fileType: {
          type: String,
          default: "",
        },

        fileSize: {
          type: Number,
          default: 0,
        },
      },
    ],

    duration: {
      type: String,
      default: "",
    },

    // Individual submission for each intern
    submissions: {
      type: [submissionSchema],
      default: [],
    },
  },
  { _id: true },
);

// ==========================================
// 4. LEARNING ASSIGNMENT SCHEMA
// ==========================================
const learningAssignmentSchema = new mongoose.Schema(
  {
    courseName: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
    },

    startDate: {
      type: Date,
      required: true,
    },

    endDate: {
      type: Date,
      required: true,
    },

    totalDays: {
      type: Number,
      required: true,
      min: 1,
    },

    assignmentType: {
      type: String,
      enum: ["Daily", "Module"],
      required: true,
    },

    internIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],

    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    tasks: {
      type: [assignmentTaskSchema],
      default: [],
    },
  },
  { timestamps: true },
);

// ==========================================
// 5. INDEXES
// ==========================================
learningAssignmentSchema.index({ internIds: 1 });
learningAssignmentSchema.index({ createdAt: -1 });

// ==========================================
// 6. EXPORT MODEL
// ==========================================
module.exports = mongoose.model("LearningAssignment", learningAssignmentSchema);
