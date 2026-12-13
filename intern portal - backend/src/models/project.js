const mongoose = require("mongoose");

const projectTaskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    status: {
      type: String,
      enum: ["Pending", "Submitted", "Changes Requested", "Completed"],
      default: "Pending",
    },

    repositoryUrl: {
      type: String,
      default: "",
      trim: true,
    },

    submittedAt: {
      type: Date,
      default: null,
    },

    reviewedAt: {
      type: Date,
      default: null,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    adminFeedback: {
      type: String,
      default: "",
      trim: true,
    },

    score: {
      type: Number,
      min: 0,
      default: null,
    },

    submissionHistory: [
      {
        attempt: {
          type: Number,
          required: true,
        },

        repositoryUrl: {
          type: String,
          required: true,
          trim: true,
        },

        submittedAt: {
          type: Date,
          default: Date.now,
        },

        reviewedAt: {
          type: Date,
          default: null,
        },

        feedback: {
          type: String,
          default: "",
          trim: true,
        },

        status: {
          type: String,
          enum: ["Submitted", "Changes Requested", "Completed"],
          default: "Submitted",
        },

        score: {
          type: Number,
          min: 0,
          default: null,
        },
      },
    ],
  },
  { timestamps: true },
);

const projectSchema = new mongoose.Schema(
  {
    projectName: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    internIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],

    startDate: {
      type: Date,
      required: true,
    },

    endDate: {
      type: Date,
      required: true,
    },

    technologies: {
      type: [String],
      default: [],
    },

    projectType: {
      type: String,
      enum: ["Individual", "Team"],
      default: "Individual",
    },

    tasks: {
      type: [projectTaskSchema],
      default: [],
    },

    status: {
      type: String,
      enum: ["Active", "Completed", "Inactive"],
      default: "Active",
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Project", projectSchema);
