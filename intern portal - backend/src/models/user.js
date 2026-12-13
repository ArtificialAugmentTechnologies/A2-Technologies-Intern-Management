const mongoose = require("mongoose");
const validator = require("validator");
const jwt = require("jsonwebtoken");

const userSchema = new mongoose.Schema(
  {
    // Authentication Details
    fullName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    role: {
      type: String,
      enum: ["intern", "admin", "hr"],
      default: "intern",
    },

    // Personal Details
    personalDetails: {
      profilePhoto: {
        type: String,
        default: "",
      },

      internId: {
        type: String,
        unique: true,
        sparse: true,
      },

      dateOfBirth: Date,

      gender: {
        type: String,
        enum: ["Male", "Female", "Other"],
      },

      phone: {
        type: String,
        trim: true,
      },

      personalEmail: {
        type: String,
        lowercase: true,
        trim: true,
      },

      address: {
        type: String,
        trim: true,
      },
    },

    // Internship Details
    internshipDetails: {
      internshipId: {
        type: String,
        unique: true,
        sparse: true,
      },

      department: String,

      internshipRole: String,

      internshipType: {
        type: String,
        enum: ["Online", "Offline", "Hybrid"],
      },

      joiningDate: Date,

      endDate: Date,

      duration: String,

      reportingManager: String,

      mentorName: String,

      status: {
        type: String,
        enum: ["Active", "Pending", "Completed", "On Hold", "Terminated"],
        default: "Active",
      },
    },

    // Education Details
    educationDetails: {
      collegeName: String,

      degree: {
        type: String,
        enum: ["B.E", "B.Tech", "B.Sc", "BCA", "M.E", "M.Tech", "MCA", ""],
        default: "",
      },

      department: String,

      currentYear: String,

      currentSemester: String,

      graduationYear: Number,

      cgpa: {
        type: Number,
        min: 0,
        max: 10,
      },

      collegeEmail: {
        type: String,
        lowercase: true,
        trim: true,
      },
    },

    // Skills
    skills: {
      programmingLanguages: {
        type: [String],
        default: [],
      },

      frameworks: {
        type: [String],
        default: [],
      },

      databases: {
        type: [String],
        default: [],
      },

      toolsAndTechnologies: {
        type: [String],
        default: [],
      },

      softSkills: {
        type: [String],
        default: [],
      },
    },

    // Documents
    documents: [
      {
        documentName: {
          type: String,
          required: true,
        },

        category: {
          type: String,
          enum: ["Personal", "Academic", "Internship"],
          required: true,
        },

        fileName: String,

        fileUrl: {
          type: String,
          required: true,
        },

        publicId: String,

        fileType: String,

        fileSize: Number,

        uploadedAt: {
          type: Date,
          default: Date.now,
        },

        verificationStatus: {
          type: String,
          enum: ["Uploaded", "Pending", "Verified", "Rejected"],
          default: "Uploaded",
        },

        verifiedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },

        remarks: String,
      },
    ],

    // Account Status
    isActive: {
      type: Boolean,
      default: true,
    },
  },

  {
    timestamps: true,
  },
);

module.exports = mongoose.models.User || mongoose.model("User", userSchema);
