const express = require("express");
const path = require("path");
const fs = require("fs");

const User = require("../models/user");

const userAuth = require("../middleware/auth.js");
const adminAuth = require("../middleware/adminAuth.js");

const upload = require("../middleware/upload.js");

const {
  uploadProfilePhoto,
  deleteCloudinaryImage,
} = require("../config/cloudinary.js");

const admin = express.Router();

// ==========================================
// HELPERS
// ==========================================

const parseDate = (value) => {
  if (!value) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      return null;
    }

    return date;
  }

  if (/^\d{2}-\d{2}-\d{4}$/.test(value)) {
    const [day, month, year] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    if (
      date.getUTCDate() !== day ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCFullYear() !== year
    ) {
      return null;
    }

    return date;
  }

  return null;
};

const allowedStatuses = [
  "Active",
  "Pending",
  "Completed",
  "On Hold",
  "Terminated",
];

const allowedRoles = ["intern", "hr"];

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateProfilePhoto = (file) => {
  if (!file) return null;

  const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp"];

  if (!allowedMimeTypes.includes(file.mimetype)) {
    return "Only JPG, PNG and WEBP images are allowed.";
  }

  if (file.size > 2 * 1024 * 1024) {
    return "Profile photo must be less than 2 MB.";
  }

  return null;
};

const cleanupLocalFile = (filePath) => {
  if (filePath && fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
};

// ==========================================
// 1. ADD INTERN / HR
// ==========================================

admin.post(
  "/add-intern",
  userAuth,
  adminAuth,
  upload.single("profilePhoto"),
  async (req, res) => {
    let uploadedPublicId = null;

    try {
      const {
        fullName,
        email,
        phone,
        role,

        collegeName,
        degree,
        department,
        currentYear,
        currentSemester,
        yearSemester,

        internId,

        joiningDate,

        internshipRole, // NEW FIELD
        duration,
        status,
        endDate,

        reportingManager,
        mentorName,
      } = req.body;

      // 1. Required fields

      const requiredFields = {
        fullName,
        email,
        phone,
        role,
        collegeName,
        degree,
        department,
        joiningDate,
        internshipRole, // NEW FIELD
        duration,
        status,
      };

      const missingFields = Object.entries(requiredFields)
        .filter(([key, value]) => !value || !String(value).trim())
        .map(([key]) => key);

      if (missingFields.length > 0) {
        return res.status(400).json({
          success: false,
          message: "Please fill all required fields.",
          missingFields,
        });
      }

      // 2. Normalize

      const normalizedEmail = email.trim().toLowerCase();

      const normalizedInternId = internId ? internId.trim().toUpperCase() : "";

      // 3. Role validation

      const normalizedRole = role.trim().toLowerCase();

      if (!allowedRoles.includes(normalizedRole)) {
        return res.status(400).json({
          success: false,
          message: "Role must be intern or hr.",
        });
      }

      // 4. Email validation

      if (!emailRegex.test(normalizedEmail)) {
        return res.status(400).json({
          success: false,
          message: "Invalid email address.",
        });
      }

      // 5. Phone validation

      const normalizedPhone = phone.trim();

      if (!/^[0-9+\-\s()]{10,15}$/.test(normalizedPhone)) {
        return res.status(400).json({
          success: false,
          message: "Invalid phone number.",
        });
      }

      // 6. Graduation year

      let finalCurrentYear = currentYear || "";
      let finalCurrentSemester = currentSemester || "";

      if (yearSemester) {
        const academicParts = yearSemester.split("/");

        finalCurrentYear = academicParts[0] || "";
        finalCurrentSemester = academicParts[1] || "";
      }

      // 9. Status

      if (!allowedStatuses.includes(status.trim())) {
        return res.status(400).json({
          success: false,
          message: "Invalid internship status.",
        });
      }

      // 10. Date validation

      const joiningDateValue = parseDate(joiningDate);

      if (!joiningDateValue) {
        return res.status(400).json({
          success: false,
          message: "Invalid joining date.",
        });
      }

      let endDateValue = null;

      if (endDate) {
        endDateValue = parseDate(endDate);

        if (!endDateValue) {
          return res.status(400).json({
            success: false,
            message: "Invalid end date.",
          });
        }

        if (endDateValue < joiningDateValue) {
          return res.status(400).json({
            success: false,
            message: "End date cannot be earlier than joining date.",
          });
        }
      }

      // 11. Profile photo validation

      const photoError = validateProfilePhoto(req.file);

      if (photoError) {
        return res.status(400).json({
          success: false,
          message: photoError,
        });
      }

      // 12. Duplicate email

      const existingEmail = await User.findOne({
        email: normalizedEmail,
      });

      if (existingEmail) {
        return res.status(409).json({
          success: false,
          message: "An account with this email already exists.",
        });
      }

      // 13. Duplicate Intern ID

      if (normalizedInternId) {
        const existingInternId = await User.findOne({
          "personalDetails.internId": normalizedInternId,
        });

        if (existingInternId) {
          return res.status(409).json({
            success: false,
            message: "This Intern ID is already assigned.",
          });
        }
      }

      // 14. Upload profile photo

      let profilePhoto = "";

      if (req.file) {
        const uploadResult = await uploadProfilePhoto(req.file.buffer);

        profilePhoto = uploadResult?.secure_url || uploadResult?.url || "";

        uploadedPublicId = uploadResult?.public_id || null;

        if (!profilePhoto) {
          throw new Error("Profile photo upload failed.");
        }
      }

      // 15. Create user

      const newUser = new User({
        fullName: fullName.trim(),
        email: normalizedEmail,
        role: normalizedRole,

        personalDetails: {
          profilePhoto,
          internId: normalizedInternId,
          phone: normalizedPhone,
        },

        educationDetails: {
          collegeName: collegeName.trim(),
          degree: degree.trim(),
          department: department.trim(),

          currentYear: finalCurrentYear,
          currentSemester: finalCurrentSemester,
        },

        internshipDetails: {
          // NEW FIELD
          internshipRole: internshipRole.trim(),

          joiningDate: joiningDateValue,
          endDate: endDateValue,

          duration: duration.trim(),
          status: status.trim(),

          reportingManager: reportingManager?.trim() || "",
          mentorName: mentorName?.trim() || "",
        },
      });

      await newUser.save();

      return res.status(201).json({
        success: true,
        message: `${normalizedRole.toUpperCase()} added successfully.`,

        user: {
          _id: newUser._id,
          fullName: newUser.fullName,
          email: newUser.email,
          role: newUser.role,

          internId: newUser.personalDetails?.internId,
          profilePhoto: newUser.personalDetails?.profilePhoto,

          department: newUser.internshipDetails?.department,

          // NEW FIELD IN RESPONSE
          internshipRole: newUser.internshipDetails?.internshipRole,

          joiningDate: newUser.internshipDetails?.joiningDate,
          status: newUser.internshipDetails?.status,
        },
      });
    } catch (error) {
      console.error("ADD INTERN ERROR:", error);

      if (uploadedPublicId) {
        try {
          await deleteCloudinaryImage(uploadedPublicId);
        } catch (cleanupError) {
          console.error("CLOUDINARY CLEANUP ERROR:", cleanupError);
        }
      }

      return res.status(500).json({
        success: false,
        message: "Unable to add intern.",
        error: error.message,
      });
    }
  },
);

// ==========================================
// 2. GET ALL INTERNS
// ==========================================

admin.get("/getAllInterns", userAuth, adminAuth, async (req, res) => {
  try {
    const interns = await User.find({
      role: "intern",
    })
      .select(
        "fullName email personalDetails internshipDetails educationDetails createdAt",
      )
      .sort({ createdAt: -1 })
      .lean();

    const formattedInterns = interns.map((intern) => ({
      _id: intern._id,

      fullName: intern.fullName,
      email: intern.email,

      internId: intern.personalDetails?.internId || "N/A",

      profilePhoto: intern.personalDetails?.profilePhoto || "",

      department:
        intern.internshipDetails?.department ||
        intern.educationDetails?.department ||
        "N/A",

      joiningDate: intern.internshipDetails?.joiningDate || null,

      status: intern.internshipDetails?.status || "Pending",
    }));

    return res.status(200).json({
      success: true,
      totalInterns: formattedInterns.length,
      interns: formattedInterns,
    });
  } catch (error) {
    console.error("GET INTERNS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// ==========================================
// 3. GET SINGLE INTERN
// ==========================================

admin.get("/getIntern/:id", userAuth, adminAuth, async (req, res) => {
  try {
    if (!require("mongoose").Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid intern ID.",
      });
    }

    const intern = await User.findOne({
      _id: req.params.id,
      role: "intern",
    }).select("-password");

    if (!intern) {
      return res.status(404).json({
        success: false,
        message: "Intern not found.",
      });
    }

    return res.status(200).json({
      success: true,
      intern,
    });
  } catch (error) {
    console.error("GET SINGLE INTERN ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// ==========================================
// 4. EDIT INTERN
// ==========================================

admin.put(
  "/editIntern/:id",
  userAuth,
  adminAuth,
  upload.single("profilePhoto"),
  async (req, res) => {
    let uploadedPublicId = null;

    try {
      if (!require("mongoose").Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid intern ID.",
        });
      }

      const intern = await User.findOne({
        _id: req.params.id,
        role: "intern",
      });

      if (!intern) {
        return res.status(404).json({
          success: false,
          message: "Intern not found.",
        });
      }

      const {
        fullName,
        email,
        phone,
        collegeName,
        degree,
        department,
        currentYear,
        currentSemester,
        yearSemester,
        graduationYear,
        cgpa,
        collegeEmail,
        internId,
        joiningDate,

        duration,
        status,
        endDate,
        reportingManager,
        mentorName,
      } = req.body;

      // Email

      if (email !== undefined) {
        const normalizedEmail = email.trim().toLowerCase();

        if (!emailRegex.test(normalizedEmail)) {
          return res.status(400).json({
            success: false,
            message: "Invalid email address.",
          });
        }

        const duplicateEmail = await User.findOne({
          email: normalizedEmail,
          _id: { $ne: intern._id },
        });

        if (duplicateEmail) {
          return res.status(409).json({
            success: false,
            message: "Email already exists.",
          });
        }

        intern.email = normalizedEmail;
      }

      // Full name

      if (fullName !== undefined) {
        intern.fullName = fullName.trim();
      }

      // Phone

      if (phone !== undefined) {
        intern.set("personalDetails.phone", phone.trim());
      }

      // Intern ID

      if (internId !== undefined) {
        const normalizedInternId = internId.trim().toUpperCase();

        if (normalizedInternId) {
          const duplicateId = await User.findOne({
            "personalDetails.internId": normalizedInternId,
            _id: { $ne: intern._id },
          });

          if (duplicateId) {
            return res.status(409).json({
              success: false,
              message: "Intern ID already exists.",
            });
          }
        }

        intern.set("personalDetails.internId", normalizedInternId);
      }

      // Profile photo

      const photoError = validateProfilePhoto(req.file);

      if (photoError) {
        return res.status(400).json({
          success: false,
          message: photoError,
        });
      }

      if (req.file) {
        const uploadResult = await uploadProfilePhoto(req.file.buffer);

        const newPhoto = uploadResult?.secure_url || uploadResult?.url || "";

        uploadedPublicId = uploadResult?.public_id || null;

        if (!newPhoto) {
          throw new Error("Profile photo upload failed.");
        }

        const oldPhoto = intern.personalDetails?.profilePhoto;

        intern.set("personalDetails.profilePhoto", newPhoto);

        // Save first, then delete old Cloudinary image if possible.
        await intern.save();

        if (oldPhoto && oldPhoto.includes("res.cloudinary.com")) {
          // Old photo cleanup is handled after successful save.
          // If your utility supports deletion by public ID,
          // use the stored public ID field from your schema.
        }

        uploadedPublicId = null;
      }

      // Education

      if (collegeName !== undefined) {
        intern.set("educationDetails.collegeName", collegeName.trim());
      }

      if (degree !== undefined) {
        intern.set("educationDetails.degree", degree.trim());
      }

      if (department !== undefined) {
        intern.set("educationDetails.department", department.trim());
      }

      if (currentYear !== undefined) {
        intern.set("educationDetails.currentYear", currentYear);
      }

      if (currentSemester !== undefined) {
        intern.set("educationDetails.currentSemester", currentSemester);
      }

      if (yearSemester !== undefined) {
        const parts = yearSemester.split("/");

        intern.set("educationDetails.currentYear", parts[0] || "");
        intern.set("educationDetails.currentSemester", parts[1] || "");
      }

      if (graduationYear !== undefined) {
        const value = Number(graduationYear);

        if (!Number.isInteger(value)) {
          return res.status(400).json({
            success: false,
            message: "Invalid graduation year.",
          });
        }

        intern.set("educationDetails.graduationYear", value);
      }

      if (cgpa !== undefined) {
        const value = Number(cgpa);

        if (!Number.isFinite(value) || value < 0 || value > 10) {
          return res.status(400).json({
            success: false,
            message: "CGPA must be between 0 and 10.",
          });
        }

        intern.set("educationDetails.cgpa", value);
      }

      if (collegeEmail !== undefined) {
        const value = collegeEmail.trim().toLowerCase();

        if (value && !emailRegex.test(value)) {
          return res.status(400).json({
            success: false,
            message: "Invalid college email address.",
          });
        }

        intern.set("educationDetails.collegeEmail", value);
      }

      // Internship details

      if (joiningDate !== undefined) {
        const date = parseDate(joiningDate);

        if (!date) {
          return res.status(400).json({
            success: false,
            message: "Invalid joining date.",
          });
        }

        intern.set("internshipDetails.joiningDate", date);
      }

      if (endDate !== undefined) {
        const date = endDate ? parseDate(endDate) : null;

        if (endDate && !date) {
          return res.status(400).json({
            success: false,
            message: "Invalid end date.",
          });
        }

        const joining = intern.internshipDetails?.joiningDate;

        if (date && joining && date < joining) {
          return res.status(400).json({
            success: false,
            message: "End date cannot be earlier than joining date.",
          });
        }

        intern.set("internshipDetails.endDate", date);
      }

      if (duration !== undefined) {
        intern.set("internshipDetails.duration", duration.trim());
      }

      if (status !== undefined) {
        if (!allowedStatuses.includes(status)) {
          return res.status(400).json({
            success: false,
            message: "Invalid internship status.",
          });
        }

        intern.set("internshipDetails.status", status);
      }

      if (reportingManager !== undefined) {
        intern.set(
          "internshipDetails.reportingManager",
          reportingManager.trim(),
        );
      }

      if (mentorName !== undefined) {
        intern.set("internshipDetails.mentorName", mentorName.trim());
      }

      await intern.save();

      return res.status(200).json({
        success: true,
        message: "Intern updated successfully.",
        intern,
      });
    } catch (error) {
      console.error("EDIT INTERN ERROR:", error);

      if (uploadedPublicId) {
        try {
          await deleteCloudinaryImage(uploadedPublicId);
        } catch (cleanupError) {
          console.error("EDIT PHOTO CLEANUP ERROR:", cleanupError);
        }
      }

      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  },
);

// ==========================================
// 5. DELETE INTERN
// ==========================================

admin.delete("/deleteIntern/:id", userAuth, adminAuth, async (req, res) => {
  try {
    if (!require("mongoose").Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid intern ID.",
      });
    }

    const intern = await User.findOneAndDelete({
      _id: req.params.id,
      role: "intern",
    });

    if (!intern) {
      return res.status(404).json({
        success: false,
        message: "Intern not found.",
      });
    }

    const photo = intern.personalDetails?.profilePhoto;

    // Delete local uploads only.
    if (photo && photo.startsWith("/uploads/")) {
      const photoPath = path.join(__dirname, "..", photo);
      cleanupLocalFile(photoPath);
    }

    return res.status(200).json({
      success: true,
      message: "Intern deleted successfully.",
    });
  } catch (error) {
    console.error("DELETE INTERN ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// ==========================================
// EXPORT ROUTER
// ==========================================

module.exports = admin;
